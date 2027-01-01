import {
  add,
  map3,
  clamp01,
  compose,
  dot,
  finite,
  IDENTITY,
  inverse,
  mixHash,
  mulMatrix,
  ORIGIN,
  projectedRadius,
} from "../geometry/math.ts"
import { primitives, type Primitive } from "./primitives.ts"
import type { Matrix, Point, Pose } from "../geometry/math.ts"
import type { Leaf, Part, Project, Sampling, SchematicGrid, Voxels } from "../scene/types.ts"

// 不构造整个场景的稠密网格。另限候选数量，避免很大的留空规则耗尽工作线程。
export const MAX_CELLS = 12_000_000,
  MAX_TESTS = 140_000_000,
  MAX_LEAF_TESTS = 40_000_000

// 用格层裁剪线段和三角形，避免斜线、斜面遍历整个三维包围盒。
function clip(poly: Point[], i: number, limit: number, sign: number): Point[] {
  const out: Point[] = []
  let a = poly.at(-1)!
  for (const b of poly) {
    const d = sign * (a[i] - limit),
      e = sign * (b[i] - limit)
    if (d < 0 !== e < 0)
      out.push(
        map3((k) => {
          if (k === i) return limit
          // 相邻层共享同一交点。消除格界处的浮点尾差，避免对角线偶发多出一格。
          const q = a[k] + ((b[k] - a[k]) * d) / (d - e)
          const eps = 4 * Number.EPSILON * Math.max(1, Math.abs(a[k]), Math.abs(b[k]))
          return Math.abs(q - Math.round(q)) <= eps ? Math.round(q) : q
        }),
      )
    if (e >= 0) out.push(b)
    a = b
  }
  return out
}

function span(poly: Point[], axis: number, pad: number): [number, number] {
  let lo = Infinity,
    hi = -Infinity
  for (const p of poly) {
    lo = Math.min(lo, p[axis] - pad)
    hi = Math.max(hi, p[axis] + pad)
  }
  if (!(lo >= -2147483648 && hi < 2147483648)) throw new Error("坐标超出 Int32 范围")
  // 恰在整数平面上的点和面，归属 floor 所在层；只触到实体边界不重复扩张一层。
  return [Math.floor(lo), Math.max(Math.floor(lo), Math.ceil(hi) - 1)]
}

interface Slice {
  shape: Primitive
  poly: Point[]
  pad: Point
  lo: number
  hi: number
}

// 在每层中只保留当前行相交的线段和三角形。无需缓存整张大网面的每一格，
// 仍能在折角和共享边上合并全部子采样后，只调用一次填充函数。
function sweep(slices: Slice[], visit: (at: number, active: Slice[]) => void) {
  if (!slices.length) return
  if (slices.length === 1) {
    for (let i = slices[0].lo; i <= slices[0].hi; i++) visit(i, slices)
    return
  }
  slices.sort((a, b) => a.lo - b.lo)
  const active: Slice[] = []
  let next = 0,
    at = slices[0].lo
  while (next < slices.length || active.length) {
    let remaining = 0
    for (const s of active) if (at <= s.hi) active[remaining++] = s
    active.length = remaining
    if (!remaining && next < slices.length) at = slices[next].lo
    while (next < slices.length && slices[next].lo <= at) active.push(slices[next++])
    if (active.length) visit(at, active)
    at++
  }
}

function slice(active: Slice[], i: number, at: number, axis: number): Slice[] {
  const out: Slice[] = []
  for (const { shape, poly, pad } of active) {
    const q = poly.length === 1 ? poly : clip(clip(poly, i, at - pad[i], 1), i, at + 1 + pad[i], -1)
    if (!q.length) continue
    const [lo, hi] = span(q, axis, pad[axis])
    out.push({ shape, poly: q, pad, lo, hi })
  }
  return out
}

function overBudget(): never {
  throw new Error(
    "候选采样超过预算（单个形体 " + MAX_LEAF_TESTS + "，整场 " + MAX_TESTS + "），请拆分形体或降低采样精度",
  )
}

function candidates(
  gs: Primitive[],
  pose: Pose,
  remaining: number,
  visit: (cell: Point, active: Slice[]) => void,
): void {
  const layers = gs.map((shape) => {
    const poly = shape.vertices.map((v) => add(pose.origin, mulMatrix(pose.basis, v)))
    const pad = map3((i) => projectedRadius(pose.basis[i], shape.pad))
    const [lo, hi] = span(poly, 1, pad[1])
    let count = hi - lo + 1
    for (const i of [0, 2]) {
      const [a, b] = span(poly, i, pad[i])
      count = poly.length === 1 ? count * (b - a + 1) : Math.max(count, b - a + 1)
    }
    if (count > remaining) overBudget()
    return { shape, poly, pad, lo, hi }
  })
  sweep(layers, (y, slab) => {
    sweep(slice(slab, 1, y, 2), (z, row) => {
      sweep(slice(row, 2, z, 0), (x, active) => visit([x, y, z], active))
    })
  })
}

const offsets: Point[] = []
for (let i = 0; i < 27; i++)
  offsets.push([((i % 3) - 1) / 3, ((Math.floor(i / 3) % 3) - 1) / 3, (Math.floor(i / 9) - 1) / 3])
const FULL = (1 << 27) - 1

function coverage(mask: number): number {
  if (mask === FULL) return 1
  let count = 0
  for (; mask; mask &= mask - 1) count++
  return count / 27
}

function sampler(inv: Matrix, mode: Sampling) {
  const aligned = inv.every((row) => row.filter((n) => n !== 0).length === 1)
  const half = map3((i) => projectedRadius(inv[i], [0.5, 0.5, 0.5]))
  const bias = mulMatrix(inv, [1.7e-9, 1.3e-9, 0.9e-9])
  const samples = offsets.map((v) => add(mulMatrix(inv, v), bias))
  const octants: Point[] = []
  for (const x of [-0.25, 0.25])
    for (const y of [-0.25, 0.25])
      for (const z of [-0.25, 0.25]) {
        octants.push(mulMatrix(inv, [x, y, z]))
      }

  // 轴对齐的体可直接判断相交。旋转、错切、胶囊及三棱柱用区间细分，
  // 在最细的 1/16 格仍不确定时保留该格，优先保证细杆不断裂。
  function touch(g: Primitive, p: Point, scale: number): boolean {
    if (g.hit(p, ORIGIN)) return true
    if (
      !g.hit(
        p,
        map3((i) => half[i] * scale),
      )
    )
      return false
    if ((aligned && g.exactBounds) || scale <= 1 / 16) return true
    return octants.some((v) => touch(g, add(p, v, scale), scale / 2))
  }

  return (g: Primitive, p: Point): number => {
    if (g.thin) return FULL // 薄几何已经在逐层裁剪时求出相交格
    if (mode === "center") return g.hit(add(p, bias), ORIGIN) ? FULL : 0
    if (mode === "touch" || mode === 0) return touch(g, p, 1) ? FULL : 0
    let mask = 0
    for (let i = 0; i < samples.length; i++) if (g.hit(add(p, samples[i]), ORIGIN)) mask |= 1 << i
    return mask
  }
}

type Key = number | string
function key([x, y, z]: Point): Key {
  // 常用坐标无冲突地装入 51 位整数。远处的小物体仍可独立建模。
  return x >= -65536 && x < 65536 && y >= -65536 && y < 65536 && z >= -65536 && z < 65536
    ? ((x + 65536) * 131072 + y + 65536) * 131072 + z + 65536
    : x + "," + y + "," + z
}

interface Style {
  fill?: string
  seed?: number
  params: Record<string, number>
  sampling: Sampling
}

export interface RasterPlan {
  part: Leaf
  pose: Pose
  fill: string
  sampling: Sampling
  params: Record<string, number>
  seed: number
  seeded: boolean
}

export interface Report {
  tests: number
  touched: boolean
}

type Write = (cell: Point, material: number) => void // -1 = erase
type Consume = (plan: RasterPlan, render: (put: Write) => Report) => Report

// 与 mulMatrix(inv, sub(world, origin)) 保持相同的浮点运算顺序，每个候选少建一个数组。
function localPoint(world: Point, origin: Point, inv: Matrix): Point {
  const x = world[0] - origin[0],
    y = world[1] - origin[1],
    z = world[2] - origin[2]
  const [u, v, w] = inv
  return [
    u[0] * x + u[1] * y + u[2] * z,
    v[0] * x + v[1] * y + v[2] * z,
    w[0] * x + w[1] * y + w[2] * z,
  ]
}

// 整格放置时跳过素材包围盒里的空气。任意旋转和缩放仍走常规逆变换采样。
function placeGrid(
  grid: SchematicGrid,
  { part, pose }: RasterPlan,
  remaining: number,
  put: (cell: Point, material: string) => void,
): Report | undefined {
  const { size, keys, positions, ids } = grid
  if (part.kind !== "box" || !part.size.every((s, i) => s === size[i])) return
  if (!pose.basis.every((row) => row.every(Number.isInteger) && Math.hypot(...row) === 1)) return
  const corner = add(pose.origin, mulMatrix(pose.basis, add(part.center, size, -0.5)))
  if (!corner.every(Number.isInteger)) return
  if (positions.length > remaining) overBudget()
  const [w, , l] = size
  for (let i = 0; i < positions.length; i++) {
    const p = positions[i]
    const local: Point = [(p % w) + 0.5, Math.floor(p / (w * l)) + 0.5, (Math.floor(p / w) % l) + 0.5]
    const cell = map3((k) => Math.floor(corner[k] + dot(pose.basis[k], local)))
    if (!cell.every((n) => n === (n | 0))) throw Error("坐标超出 Int32 范围")
    put(cell, keys[ids[i]])
  }
  return { tests: positions.length, touched: positions.length > 0 }
}

// 命令行和 Worker 共用同一采样器，输出单个叶节点的写入与擦除流。
function sampleLeaf(
  plan: RasterPlan,
  fn: Project["fills"][string] | undefined,
  remaining: number,
  put: (cell: Point, material: string) => void,
): Report {
  const { part, pose, sampling, fill, params, seed, seeded } = plan
  if (fn?.schematic) {
    const report = placeGrid(fn.schematic, plan, remaining, put)
    if (report) return report
  }
  let budget = remaining
  const gs = primitives(part),
    inv = inverse(pose.basis)
  const sample = sampler(inv, sampling)
  const low = [Infinity, Infinity, Infinity],
    high = [-Infinity, -Infinity, -Infinity]
  for (const g of gs)
    for (const p of g.vertices)
      for (let i = 0; i < 3; i++) {
        low[i] = Math.min(low[i], p[i] - g.pad[i])
        high[i] = Math.max(high[i], p[i] + g.pad[i])
      }
  let salt = mixHash(seed)
  const localId = seeded ? part.id.slice(part.id.lastIndexOf("/") + 1) : part.id
  for (let i = 0; i < localId.length; i++) salt = mixHash(salt ^ localId.charCodeAt(i))
  let touched = false
  const cost = typeof sampling === "number" && sampling > 0 && !gs[0].thin ? 27 : 1
  // 薄几何经逐层裁剪已经命中，纯色写入无需局部坐标，采样预算仍按相交图元数扣除。
  const plainThin = !fn && gs.every((g) => g.thin)
  candidates(gs, pose, budget / cost, (cell, active) => {
    budget -= cost * active.length
    if (budget < 0) overBudget()
    if (plainThin) {
      touched = true
      return put(cell, fill)
    }
    const world: Point = [cell[0] + 0.5, cell[1] + 0.5, cell[2] + 0.5]
    const local = localPoint(world, pose.origin, inv)
    let mask = 0,
      distance = Infinity,
      along = 0
    let closest: Primitive | undefined
    for (const { shape } of active) {
      const hit = sample(shape, local)
      if (!hit) continue
      mask |= hit
      if (fn) {
        const d = shape.distance(local)
        if (d < distance) {
          distance = d
          along = shape.along?.(local) ?? 0
          closest = shape
        }
      }
    }
    if (!mask) return
    const ratio = coverage(mask)
    if (typeof sampling === "number" && ratio < sampling) return
    touched = true
    if (!fn) return put(cell, fill)
    const uvw = map3((i) => (high[i] === low[i] ? 0.5 : clamp01((local[i] - low[i]) / (high[i] - low[i]))))
    // 显式指定种子的建筑按局部格坐标取值，平移或复制时保留纹样。
    const xyz = seeded ? map3((i) => Math.floor(local[i] + 1e-9)) : cell
    const base = mixHash(mixHash(mixHash(salt ^ xyz[0]) ^ xyz[1]) ^ xyz[2])
    const material = fn.apply({
      seed,
      part,
      params,
      cell,
      local,
      uvw,
      distance,
      along,
      road: closest?.road?.(local),
      terrain: closest?.terrain?.(local[0], local[2]),
      coverage: ratio,
      world,
      random: (s = 0) => mixHash(base ^ s) / 4294967296,
    })
    if (material !== undefined) put(cell, material)
  })
  return { tests: remaining - budget, touched }
}

// 缓存查询前先解析继承属性，命中缓存时仍扣除原采样预算。
export function visitRaster(
  { scene, palette, fills }: Project,
  consume: Consume,
  edit: Write,
  materials = Object.keys(palette),
) {
  const ids = new Map(materials.map((m, i) => [m, i]))
  const warnings: string[] = [],
    seen = new Set<string>()
  let budget = MAX_TESTS
  const globalSeed = finite(scene.seed, "seed")
  function id(material: string) {
    if (material === "air") return -1
    const id = ids.get(material)
    if (id === undefined) throw Error("未找到材质 " + material)
    return id
  }

  function visit(part: Part, parent: Pose, inherited: Style) {
    if (typeof part.id !== "string" || !part.id.trim() || seen.has(part.id))
      throw new Error("部件 ID 为空或重复 " + part.id)
    seen.add(part.id)
    if (part.hidden) return
    const pose = compose(parent, part.transform ?? {})
    const sampling = part.sampling ?? inherited.sampling
    if (!(
      sampling === "center" ||
      sampling === "touch" ||
      (typeof sampling === "number" && sampling >= 0 && sampling <= 1)
    ))
      throw new Error("采样比例应在 0 至 1 之间")
    const style = {
      seed: part.seed ?? inherited.seed,
      fill: part.fill ?? inherited.fill,
      sampling,
      params: { ...inherited.params, ...part.params },
    }
    if (part.kind === "group") {
      for (const child of part.children) visit(child, pose, style)
    } else {
      try {
        const { fill } = style
        if (!fill) throw Error("缺少填充规则")
        const fn = Object.hasOwn(fills, fill) ? fills[fill] : undefined
        if (!fn && !ids.has(fill) && fill !== "air") throw Error("未找到填充规则 " + fill)
        const params = { ...fn?.params, ...style.params }
        for (const k of Object.keys(params)) finite(params[k], k)
        const seed = finite(style.seed ?? globalSeed, "seed")
        const plan = { part, pose, sampling, fill, params, seed, seeded: style.seed !== undefined }
        const report = consume(plan, (write) =>
          sampleLeaf(plan, fn, Math.min(MAX_LEAF_TESTS, budget), (cell, material) =>
            write(cell, id(material)),
          ),
        )
        budget -= report.tests
        if (budget < 0) overBudget()
        if (!report.touched) warnings.push(part.id + " 未命中格子，可尝试接触采样或加厚")
      } catch (e) {
        throw new Error(part.id + " · " + (e instanceof Error ? e.message : String(e)))
      }
    }
  }
  for (const part of scene.parts) visit(part, IDENTITY, { params: {}, sampling: "center" })
  for (const [k, material] of Object.entries(scene.edits ?? {})) {
    const p = k.split(",").map(Number)
    if (p.length !== 3 || p.join(",") !== k || !p.every((n) => n === (n | 0)))
      throw new Error("无效精修坐标 " + k)
    edit([p[0], p[1], p[2]], id(material))
  }
  return { materials, warnings }
}

export function rasterize(project: Project): Voxels {
  const sources: string[] = []
  const offsets = new Map<Key, number>()
  let cells = new Int32Array(4096 * 5)
  function write(cell: Point, id: number, source: number) {
    const k = key(cell)
    let at = offsets.get(k)
    if (id < 0) {
      if (at !== undefined) cells[at + 3] = -1
      return
    }
    if (at === undefined) {
      if (offsets.size >= MAX_CELLS) throw new Error("写入格数超过 " + MAX_CELLS)
      at = offsets.size * 5
      offsets.set(k, at)
      if (at === cells.length) {
        const next = new Int32Array(Math.min(cells.length * 2, MAX_CELLS * 5))
        next.set(cells)
        cells = next
      }
      cells[at] = cell[0]
      cells[at + 1] = cell[1]
      cells[at + 2] = cell[2]
    }
    cells[at + 3] = id
    cells[at + 4] = source
  }

  const { materials, warnings } = visitRaster(
    project,
    ({ part }, render) => {
      const source = sources.push(part.id) - 1
      return render((cell, id) => write(cell, id, source))
    },
    (cell, id) => write(cell, id, sources.length),
  )
  if (project.scene.edits) sources.push("")
  let used = 0
  for (let i = 0; i < offsets.size * 5; i += 5) {
    if (cells[i + 3] < 0) continue
    if (i !== used) cells.copyWithin(used, i, i + 5)
    used += 5
  }
  return { cells: cells.slice(0, used), materials, sources, warnings }
}
