import { defineBuilding, type Part, type Sample } from "astra-canvas"
import { range, Detail, assembly } from "../works.ts"
import { W, X, Z, index, lines, route, dist, hash, type Chain } from "../survey.ts"
import { land } from "../basin/land.ts"
import { marsh, marshFills } from "./marsh.ts"

// 将格点投影到桥轴，记录里程、桥面标高与横向偏移。同一个截面连续扫过所有弯道。
interface Section {
  offset: number
  along: number
  h: number
  pier: number
}
interface Model {
  chain: Chain
  cells: Map<number, Section>
  span: number
  length: number
}
const cache = new Map<string, Model>()
const routes = Object.keys(lines)
function model(id: string) {
  const existing = cache.get(id)
  if (existing) return existing
  const chain = lines[id]
  const { get, length } = route(chain)
  const cells = new Map<number, Section>()
  const count = Math.max(1, Math.round(length / (chain.pipe ? 32 : 18))),
    span = length / count
  for (let along = 0; along <= length + 0.5; along += 0.5) {
    const { x, z, y, tx, tz, s } = get(along)
    const pad = Math.ceil(chain.width / 2) + 2
    for (let a = Math.floor(x) - pad; a <= x + pad; a++)
      for (let b = Math.floor(z) - pad; b <= z + pad; b++) {
        const dx = a + 0.5 - x,
          dz = b + 0.5 - z
        const abscissa = dx * tx + dz * tz
        if (Math.abs(abscissa) > 0.78) continue
        const d = s + abscissa
        if (d < -0.38 || d > length + 0.38) continue
        const key = index(a, b),
          previous = cells.get(key),
          offset = dz * tx - dx * tz
        if (Math.abs(offset) > chain.width / 2 + 1.6 || (previous && Math.abs(previous.offset) < Math.abs(offset)))
          continue
        cells.set(key, {
          offset,
          along: d,
          h: Math.round(y),
          pier: Math.abs(((d + span * 0.5) % span) - span * 0.5),
        })
      }
  }
  const result = { chain, cells, span, length }
  cache.set(id, result)
  return result
}

function built(x: number, y: number, z: number, id: string) {
  const {
    chain: { pipe, width },
    cells,
    span,
    length,
  } = model(id)
  const pos = cells.get(index(x, z))
  if (!pos) return
  const { along, offset, h, pier } = pos
  const j = y - h,
    n = Math.abs(offset),
    margin = width / 2 - n
  const { level, water, heat } = land(),
    i = index(x, z)
  const dry = water[i] > 0,
    ground = level[i],
    over = y - ground
  const bridge = ground < h - 1 || !dry
  const pierSide = width / 2 - 2.4
  const column = Math.abs(n - pierSide)
  const close = along < 4 || along > length - 4
  if (j < -1) {
    if (over < -1) return
    if (!pipe) {
      if (pier < 1.13 && column < 1.05) return over === 0 || j === -3 ? "brass" : "trim"
      if (j === -2 && margin >= 0.9 && bridge) return pier < 1.5 ? "carbon" : "wood"
      if (j === -3 && margin > 1 && (pier < 2.4 || column < 0.8) && bridge) return "trim"
      if (bridge && j === -4 && column < 0.78 && pier < 3.4) return "wood"
      return
    }
    // 双排分岔桥墩，纵向和横向均留拱洞。
    if (margin < -1.2) return
    if (pier < 2.8 && n < width / 2 + 0.3 && over <= 1) return over === 1 ? "gilt" : "dark"
    if (pier < 2.45 && n < width / 2 + 0.12 && over === 2) return "bone"
    if (pier < 1.95 && column < 1.86 && margin > 0.24) {
      if (j === -6 || j === -12 || over === 3) return "gilt"
      if (n > pierSide + 0.56 && pier < 0.49) return j < -7 ? "cream" : "brass"
      return n > pierSide + 0.51 ? "silk" : "bone"
    }
    const a = Math.min(1, (span * 0.5 - pier) / (span * 0.5 - 2))
    const curve = Math.sqrt(Math.max(0, 1 - a * a))
    const soffit = -3.8 - 9.3 * (1 - curve)
    if (pier < 3 && j > -9 && margin > -0.3) {
      if (j === -8 || j === -5) return "gilt"
      return j === -7 ? "dark" : "silk"
    }
    if (j >= soffit - 0.8 && column < 1.8 && margin > 0.38)
      return j < soffit + 0.2 ? "blueSteel" : j < soffit + 1.8 ? "silk" : "bone"
    if (j === -3 && margin > 1) return "carbon"
    if (j === -2 && margin > 0) return margin < 1 || pier < 2.1 ? "silk" : "dark"
    if (j === -4 && n < 1 && pier > 4) return Math.floor(along) % 6 === 0 ? "noon" : "teal"
    return
  }
  if (j === -1 && margin >= -0.12) {
    if (margin < 0.96) return pipe ? "chalk" : "wood"
    if (pipe) {
      if (margin < 1.9) return "amber"
      if (n < 0.55 && along % 8 < 4) return "gilt"
      return pier < 0.55 ? "steel" : "silk"
    }
    if (margin < 1.81) return "birch"
    return Math.floor(along) % 7 === 0 ? "wood" : hash(x, z, 1) < 0.35 ? "birch" : "plank"
  }
  if (j < 0) return
  // 西桥设下穿式管沟，地面留出通往南线的四格步行净宽。东侧开栏。
  if (id === "west" && x >= -190 && x <= -187 && z >= -63) return
  if (id === "east" && x >= 140 && x <= 145 && z <= -68) return
  if (id === "south" && z < -59 && offset < 0) return
  if (id === "north" && z > -71 && offset < 0) return
  if (pipe) {
    const cuff = Math.abs(((along + 5) % 10) - 5) < 0.76
    const delta = offset - (width / 2 - 1.5)
    const radius = dist(delta, j - 2)
    if (radius < (cuff ? 2.14 : 1.56)) {
      if (cuff) return j === 2 ? "amber" : "brass"
      return j === 3 || (j === 2 && delta > 0) ? "lightPipe" : j <= 1 ? "fire" : "pipe"
    }
    if (j === 0 && Math.abs(delta) < 1.3) return pier < 2.7 || cuff ? "dark" : "steel"
    if (offset < 0 && margin >= -0.22 && margin < 1.02) {
      if (pier < 0.93 && !close) {
        if (j < 2) return "dark"
        if (j === 2) return "amber"
        if (j === 3 || j === 4) return "cream"
        if (j === 5) return "brass"
      }
      if (j === 0) return "goldRail"
    }
    if (j <= 1 && delta > 1 && delta < 2 && pier < 2.32) return "chalk"
    if (j <= 1 && delta > 1 && delta < 2 && !close && heat[i] > 0 && pier > 5 && pier < 11)
      return j === 0 ? "fern" : hash(x, z, 8) < 0.45 ? "rose" : "leaf"
  } else if (!close && margin < 1 && margin >= -0.2) {
    if (pier < 0.7) {
      if (j === 0) return "trim"
      if (j === 1) return "gilt"
      if (j === 2) return "cream"
      if (j === 3) return "wood"
    }
    if (heat[i] > 0 && j === 0 && pier > 4.6 && pier < 7.9 && width >= 7) return "sod"
    if (heat[i] > 0 && j === 1 && pier > 4.6 && pier < 7.9 && width >= 7)
      return hash(x, z, 62) < 0.57 ? "daisies" : "poppy"
    if (j === 0 && bridge) return "fence"
  }
}
function assemble(id: string, part: number) {
  const { cells, chain } = model(id)
  const tiles = new Map<string, { x: number; z: number; low: number; high: number }>()
  const { level } = land()
  for (const [key, position] of cells.entries()) {
    const x = Math.floor(((key % W) - X) / 16) * 16,
      z = Math.floor((Math.floor(key / W) - Z) / 16) * 16
    const k = x + "_" + z
    const tile = tiles.get(k) ?? { x, z, low: 999, high: 0 }
    tile.high = Math.max(tile.high, position.h + (chain.pipe ? 6 : 4))
    tile.low = Math.min(tile.low, position.h - 2, level[key] - 1)
    tiles.set(k, tile)
  }
  const children: Part[] = []
  for (const [k, { x, z, low, high }] of tiles.entries())
    children.push({
      kind: "box",
      id: id + "-" + k,
      fill: "bridge",
      size: [16, high - low, 16],
      center: [x + 8, (low + high) / 2, z + 8],
      params: { part },
    })
  return { name: chain.name, kind: "group" as const, id, children }
}

function switchyard(id: string, x: number, z: number, turn: number): Part {
  const s = new Detail()
  const outer = 8
  s.post("plinth", "dark", 0.5, 0.5, 0.5, 6, 2)
  s.post("line", "gilt", 0.5, 2.5, 0.5, 5.8, 1)
  s.post("column", "bone", 0.5, 3.5, 0.5, 5.4, 12, 4.4)
  s.post("fan", "chalk", 0.5, 14, 0.5, 4.3, 5, outer)
  s.post("band", "dark", 0.5, 17, 0.5, outer, 1)
  s.post("flare", "amber", 0.5, 18, 0.5, outer + 0.5, 1)
  s.post("top", "silk", 0.5, 19, 0.5, outer + 0.1, 1)
  for (let j = 0; j < 8; j++) {
    const a = (j * Math.PI) / 4
    const dx = Math.sin(a),
      dz = Math.cos(a)
    s.tube(
      "fin" + j,
      j % 2 ? "blueSteel" : "steel",
      [
        [0.5 + dx * 5, 3, 0.5 + dz * 5],
        [0.5 + dx * 4.8, 14, 0.5 + dz * 4.8],
        [0.5 + dx * 6.5, 17, 0.5 + dz * 6.5],
      ],
      0.85,
    )
    if (j % 2)
      s.tube(
        "vein" + j,
        "cream",
        [
          [0.5 + dx * 6, 5, 0.5 + dz * 6],
          [0.5 + dx * 5, 13, 0.5 + dz * 5],
        ],
        0.76,
      )
  }
  // 两条管线汇于有观察窗的竖向调压筒。
  const a = turn === 1 ? -4 : 3
  s.post("shell", "brass", a + 0.5, 20, 4.5, 2.6, 7)
  for (let y = 21; y <= 26; y += 4) s.post("flange" + y, "amber", a + 0.5, y, 4.5, 3, 1)
  s.post("cap", "chalk", a + 0.5, 27, 4.5, 2.4, 2, 1.25)
  s.post("flag", "cream", a + 0.5, 29, 4.5, 1, 2)
  s.post("tip", "red", a + 0.5, 31, 4.5, 0.66, 1)
  s.tube(
    "branch",
    "pipe",
    [
      [a + 0.5, 22.5, 4.5],
      [a + 0.5, 22.5, turn * 10 + 0.5],
    ],
    1.58,
  )
  if (turn === 1) {
    s.tube(
      "bypass",
      "pipe",
      [
        [-3, 22.5, 4.5],
        [-3, 17, 4.5],
        [5, 17, 4.5],
        [5, 22.5, 4.5],
      ],
      1.48,
    )
    s.rect("hatch", "goldRail", 4, 20, 6, 7, 21, 7)
    s.rect("crossing", "amber", -1, 19, -1, 3, 20, 8)
  }
  return assembly(id, s.list, { translate: [x, 0, z] })
}
export default defineBuilding({
  name: "归雁 · 热桥与花堤",
  namespace: "spring-bridge",
  palette: range(
    "brass",
    "trim",
    "wood",
    "carbon",
    "gilt",
    "dark",
    "bone",
    "cream",
    "silk",
    "blueSteel",
    "noon",
    "teal",
    "amber",
    "steel",
    "chalk",
    "birch",
    "plank",
    "lightPipe",
    "fire",
    "pipe",
    "goldRail",
    "rose",
    "leaf",
    "fern",
    "fence",
    "sod",
    "daisies",
    "poppy",
    "red",
    "water",
  ),
  fills: {
    ...marshFills,
    bridge: {
      name: "放样桥拱与路面",
      preview: "chalk",
      apply({ local: [x, y, z], params }: Sample) {
        return built(Math.floor(x), Math.floor(y), Math.floor(z), routes[params.part])
      },
    },
  },
  build(ctx) {
    return [
      ...routes.map((id, i) => id === "hide" ? marsh(ctx) : assemble(id, i)),
      switchyard("west-valve", -189, -65, 1),
      switchyard("east-valve", 144, -65, -1),
    ]
  },
  cameras: [
    { id: "route", name: "供热环线", eye: [108, 272, 497], target: [-37, 0, 20], fov: 47, rect: [0, 0, 1, 0.6] },
    { id: "pier", name: "桥墩", eye: [-139, 18, 201], target: [-202, 15, 178], fov: 54, rect: [0, 0.6, 0.6, 0.4] },
    {
      id: "junction",
      name: "分流",
      eye: [-140, 59, -40],
      target: [-187, 14, -58],
      fov: 50,
      rect: [0.6, 0.6, 0.4, 0.4],
    },
  ],
})
