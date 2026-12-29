import { pathPoints } from "./curves.ts"
import { clamp01, finite, point2, positive, type Point, type Point2 } from "./math.ts"
import type { MeshForm } from "./forms.ts"
import type { Common } from "../scene/types.ts"

type Outline = { points: Point2[]; y: number }
export type TerrainFeature = Outline &
  (
    | { kind: "plain" }
    | { kind: "mountain"; height: number }
    | { kind: "lake"; depth: number }
    | { kind: "river"; depth: number; width: number; smooth: boolean }
  )
export interface TerrainShape {
  kind: "terrain"
  base: number
  features: TerrainFeature[]
}
export interface TerrainColumn {
  readonly ground: number // 土地顶面，水下为河床或湖底
  readonly water?: number // 水面
}

export function plain(points: readonly Point2[], { y = 0 } = {}) {
  return { kind: "plain" as const, points: [...points], y }
}

export function mountain(points: readonly Point2[], { y = 0, height = 12 } = {}) {
  return { kind: "mountain" as const, points: [...points], y, height }
}

export function lake(points: readonly Point2[], { y = 0, depth = 3 } = {}) {
  return { kind: "lake" as const, points: [...points], y, depth }
}

export function river(points: readonly Point2[], { y = 0, depth = 3, width = 6, smooth = true } = {}) {
  return { kind: "river" as const, points: [...points], y, depth, width, smooth }
}

/** 一块地形只有一个底高。各轮廓共用局部 XZ 坐标，水域只开挖本地块。 */
export function terrain(
  id: string,
  features: readonly TerrainFeature[],
  options: Omit<Common, "id"> & { base?: number } = {},
): Common & TerrainShape {
  return { base: -6, fill: "landscape", ...options, kind: "terrain", id, features: [...features] }
}

function footprint(f: TerrainFeature) {
  const line = f.kind === "river"
  let points = f.points.map((p) => point2(p, "地形轮廓"))
  if (points.length < (line ? 2 : 3)) throw Error(line ? "河流至少需要两个点" : "地形轮廓至少需要三个点")
  const radius = line ? positive(f.width, "河宽") / 2 : 0
  if (line && f.smooth) {
    const curve = pathPoints({ kind: "line", points: points.map(([x, z]) => [x, 0, z]), smooth: true })
    points = curve.map(([x, , z]) => [x, z])
  }
  let x0 = Infinity,
    z0 = Infinity,
    x1 = -Infinity,
    z1 = -Infinity
  let area = 0
  const edges: { x: number; z: number; v: number; dx: number; dz: number; length2: number }[] = []
  for (let i = 0; i < points.length; i++) {
    const [x, z] = points[i]
    x0 = Math.min(x0, x - radius)
    z0 = Math.min(z0, z - radius)
    x1 = Math.max(x1, x + radius)
    z1 = Math.max(z1, z + radius)
    if (!i && line) continue
    const [u, v] = points.at(i - 1)!
    const dx = u - x,
      dz = v - z,
      length2 = dx * dx + dz * dz
    if (!length2) continue
    area += x * v - z * u
    edges.push({ x, z, v, dx, dz, length2 })
  }
  if (line && !edges.length) throw Error("河道不能缩成一个点")
  if (!line && !area) throw Error("地形轮廓面积不能为零，请检查轮廓是否自交")

  // 分段后的长河按 Z 带分桶，测距时只检查可能覆盖当前行的线段。
  const rows = line ? Math.max(1, Math.min(64, Math.ceil((z1 - z0) / (2 * radius)))) : 1
  const row = (z: number) => (rows === 1 ? 0 : Math.min(rows - 1, Math.floor(((z - z0) / (z1 - z0)) * rows)))
  const bands = Array.from({ length: rows }, () => [] as typeof edges)
  for (const edge of edges) {
    const first = row(Math.min(edge.z, edge.v) - radius),
      last = row(Math.max(edge.z, edge.v) + radius)
    for (let j = first; j <= last; j++) bands[j].push(edge)
  }

  // 平原、山脚和湖岸按奇偶规则支持凹轮廓。河道是到中心线的等距带，两端自然收圆。
  function inset(x: number, z: number) {
    if (x < x0 || z < z0 || x > x1 || z > z1) return -Infinity
    let inside = false,
      d2 = Infinity
    for (const edge of bands[row(z)]) {
      const { dx, dz } = edge
      const a = x - edge.x,
        b = z - edge.z
      if (!line && edge.z > z !== edge.v > z && a < (b * dx) / dz) inside = !inside
      const t = clamp01((a * dx + b * dz) / edge.length2)
      d2 = Math.min(d2, (a - dx * t) ** 2 + (b - dz * t) ** 2)
    }
    if (line) return radius - Math.sqrt(d2)
    return inside ? Math.sqrt(d2) : -Math.sqrt(d2)
  }

  // 用近似最大内切半径归一化山高，三角形和不规则山脚也能接近指定峰高。
  function inradius() {
    let cx = (x0 + x1) / 2,
      cz = (z0 + z1) / 2,
      best = inset(cx, cz)
    let sx = (x1 - x0) / 8,
      sz = (z1 - z0) / 8
    for (let step = 0; step < 8; step++) {
      const a = cx,
        b = cz,
        n = step ? 1 : 4
      for (let i = -n; i <= n; i++)
        for (let j = -n; j <= n; j++) {
          const x = a + i * sx,
            z = b + j * sz,
            d = inset(x, z)
          if (d > best) {
            best = d
            cx = x
            cz = z
          }
        }
      sx /= 2
      sz /= 2
    }
    return Math.max(best, 1e-9)
  }
  return { x0, x1, z0, z1, inset, inradius }
}

interface TerrainField {
  bounds: [Point, Point]
  column(x: number, z: number): TerrainColumn | undefined
}

/** 先合并所有山地和平原，再一次确定水面与床底，避免图层顺序改变汇流口。 */
export function terrainField(p: TerrainShape): TerrainField {
  const base = finite(p.base, "地形底面")
  let minX = Infinity,
    minZ = Infinity,
    maxX = -Infinity,
    maxZ = -Infinity,
    top = base
  type Zone = { y: number; inset: (x: number, z: number) => number }
  const land: (Zone & { height: number; radius: number })[] = []
  const cuts: (Zone & { depth: number; bank: number })[] = []
  for (const f of p.features) {
    const y = finite(f.y, "地形高度")
    if (y <= base) throw Error("地面、山脚和水面均应高于地形底面")
    const { x0, x1, z0, z1, inset, inradius } = footprint(f)
    if (f.kind === "lake" || f.kind === "river") {
      const depth = positive(f.depth, "水深")
      const bank = Math.min(depth, f.kind === "river" ? f.width / 2 : inradius())
      cuts.push({ y, inset, depth, bank })
    } else {
      if (f.kind !== "mountain" && f.kind !== "plain") throw Error("未知地形轮廓")
      const height = f.kind === "mountain" ? positive(f.height, "山高") : 0
      land.push({ y, inset, height, radius: height ? inradius() : 1 })
      minX = Math.min(minX, x0)
      minZ = Math.min(minZ, z0)
      maxX = Math.max(maxX, x1)
      maxZ = Math.max(maxZ, z1)
      top = Math.max(top, y + height)
    }
  }
  if (!land.length) throw Error("地形至少需要一片平原或山地")

  function sample(x: number, z: number): TerrainColumn | undefined {
    let surface = -Infinity
    for (const f of land) {
      const d = f.inset(x, z)
      if (d < 0) continue
      const t = Math.min(1, d / f.radius)
      surface = Math.max(surface, f.y + f.height * t * t * (3 - 2 * t))
    }
    if (surface === -Infinity) return
    let water = -Infinity,
      ground = surface
    for (const cut of cuts) {
      const d = cut.inset(x, z)
      if (d <= 0) continue
      const level = Math.min(cut.y, surface)
      const depth = cut.depth * (1 - Math.max(0, 1 - d / cut.bank) ** 2)
      // 默认保留至少一层床底，极薄的地块保留一半厚度。
      const bed = Math.max(base + Math.min(1, (level - base) / 2), level - depth)
      ground = Math.min(ground, bed)
      water = Math.max(water, level)
    }
    return water > ground ? { ground, water } : { ground }
  }

  // 同一格的距离和填充连续查询同一个地形列。
  let lastX: number, lastZ: number, last: TerrainColumn | undefined
  return {
    bounds: [
      [minX, base, minZ],
      [maxX, top, maxZ],
    ],
    column(x, z) {
      if (x === lastX && z === lastZ) return last
      lastX = x
      lastZ = z
      last = sample(x, z)
      return last
    },
  }
}

interface Vertex {
  id: number
  x: number
  z: number
  column?: TerrainColumn
  outer?: boolean
  soil?: number
  water?: number
}

/** 模型按同一高度场采样。在地块外沿和岸线切开三角形，相邻面共享切点。
 * 河床与水体的底面完全重合，外沿封到地基，河道出地块处也有水的侧壁。 */
export function terrainMeshes(p: TerrainShape): { soil: MeshForm; water?: MeshForm } {
  const {
    bounds: [[x0, base, z0], [x1, , z1]],
    column,
  } = terrainField(p)
  const soil: MeshForm = { kind: "face", points: [], triangles: [], solid: true }
  const water: MeshForm = { kind: "face", points: [], triangles: [], solid: true }
  // 常规网格每轴最多 180 格。大地块内狭窄的地带和河道容易落在两行之间，再补少量穿过它们的采样行。
  function grid(lo: number, hi: number, axis: 0 | 1) {
    const n = Math.max(12, Math.min(180, Math.ceil(2 * (hi - lo))))
    const step = (hi - lo) / n
    const values = new Set(Array.from({ length: n + 2 }, (_, i) => lo + (i - 0.5) * step))
    const limit = values.size + 64
    for (const f of p.features) {
      if (values.size >= limit) break
      let min = Infinity,
        max = -Infinity
      for (const point of f.points) {
        min = Math.min(min, point[axis])
        max = Math.max(max, point[axis])
      }
      const center = (min + max) / 2
      if (max - min < 2 * step && center > lo && center < hi) values.add(center)
    }
    return [...values].sort((a, b) => a - b)
  }
  const xs = grid(x0, x1, 0),
    zs = grid(z0, z1, 1)
  let id = 0
  function at(x: number, z: number): Vertex {
    return { id: id++, x, z, column: column(x, z) }
  }
  const cuts = new Map<string, Vertex>()
  const land = (v: Vertex) => !!v.column
  const wet = (v: Vertex) => v.column?.water !== undefined

  function split(a: Vertex, b: Vertex, contains: (v: Vertex) => boolean) {
    const key = Math.min(a.id, b.id) + "," + Math.max(a.id, b.id)
    const previous = cuts.get(key)
    if (previous) return previous
    let inside = contains(a) ? a : b
    let outside = inside === a ? b : a
    for (let k = 0; k < 10; k++) {
      const v = at((inside.x + outside.x) / 2, (inside.z + outside.z) / 2)
      if (contains(v)) inside = v
      else outside = v
    }
    const v: Vertex = {
      id: id++,
      x: (inside.x + outside.x) / 2,
      z: (inside.z + outside.z) / 2,
      column: inside.column,
      outer: contains === land || (a.outer && b.outer),
    }
    if (contains === wet) {
      const y = inside.column!.water!
      v.column = { ground: y, water: y }
    }
    cuts.set(key, v)
    return v
  }

  // 每个采样点保存顶、底两点。水深在岸线上收至零时，复用同一个索引。
  function prism(poly: Vertex[], layer: "soil" | "water") {
    const mesh = layer === "soil" ? soil : water
    const upper = [],
      lower = []
    for (const v of poly) {
      const { ground, water } = v.column!
      const top = layer === "soil" ? ground : water!
      const bottom = layer === "soil" ? base : ground
      if (v[layer] === undefined) {
        v[layer] = mesh.points.push([v.x, top, v.z]) - 1
        if (top !== bottom) mesh.points.push([v.x, bottom, v.z])
      }
      upper.push(v[layer])
      lower.push(v[layer] + (top === bottom ? 0 : 1))
    }
    const t = mesh.triangles
    for (let i = 2; i < poly.length; i++) {
      t.push([upper[0], upper[i - 1], upper[i]], [lower[0], lower[i], lower[i - 1]])
    }
    for (let i = 0; i < poly.length; i++) {
      const j = (i + 1) % poly.length
      if (!poly[i].outer || !poly[j].outer) continue
      if (upper[i] !== lower[i]) t.push([upper[j], upper[i], lower[i]])
      if (upper[j] !== lower[j]) t.push([upper[j], lower[i], lower[j]])
    }
  }

  function triangle(tri: Vertex[]) {
    const poly: Vertex[] = []
    let a = tri[2]
    for (const b of tri) {
      if (land(a) !== land(b)) poly.push(split(a, b, land))
      if (land(b)) poly.push(b)
      a = b
    }
    if (!poly.length) return
    if (!poly.some(wet)) return prism(poly, "soil")
    const dry: Vertex[] = [],
      bed: Vertex[] = []
    a = poly.at(-1)!
    for (const b of poly) {
      if (wet(a) !== wet(b)) {
        const edge = split(a, b, wet)
        dry.push(edge)
        bed.push(edge)
      }
      if (wet(b)) bed.push(b)
      else dry.push(b)
      a = b
    }
    if (dry.length) prism(dry, "soil")
    prism(bed, "soil")
    prism(bed, "water")
  }

  // 格心网格外多采一圈，保证即便是矩形地块也能找到全部四条外沿。
  let row: Vertex[] = []
  for (const z of zs) {
    const last = row
    row = []
    for (const x of xs) {
      const v = at(x, z)
      const i = row.push(v) - 1
      if (i && last.length) {
        triangle([last[i - 1], row[i - 1], v])
        triangle([last[i - 1], v, last[i]])
      }
    }
  }
  return { soil, ...(water.triangles.length && { water }) }
}
