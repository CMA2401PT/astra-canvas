import { defineBuilding, seedFor, type Sample, type Node } from "astra-canvas"

// 茜之地 B12。14、22、29、36、43、50、57 格是七道暗红挑檐。墙体错一格，
// 内柱、跃层梯共用一根竖轴，外围按层选择挑台朝向和垂藤的位置。
const defaults = { width: 17, depth: 15, floors: 6, tone: 0, ivy: 1 }
const limit = (v: number, l: number, h: number) => Math.min(h, Math.max(l, Math.round(v)))
export function loftPlan(seed: number, options: Partial<typeof defaults> = {}) {
  const p = { ...defaults, ...options }
  const a = limit((p.width - 1) / 2, 6, 13),
    b = limit((p.depth - 1) / 2, 6, 11),
    floors = limit(p.floors, 1, 9)
  const levels = Array.from({ length: floors }, (_, i) => ({
    i,
    a,
    b,
    y: i * 7,
    last: +(i === floors - 1),
    x: i > 0 ? (seedFor(seed, "lean" + Math.floor((i + 1) / 2)) % 3) - 1 : 0,
    balcony: i === 0 ? 0 : ((i + seedFor(seed, "gallery")) % 3) - 1,
    tone: +!!p.tone,
    trail: p.ivy ? seedFor(seed, "vine" + i) % 5 : -1,
  }))
  const crown = b + 3
  return { a, b, floors, levels, crown, front: b + 4 }
}

function timber({ local, params: p }: Sample) {
  const [X, y, z] = local.map(Math.floor)
  const x = X - p.x,
    u = Math.abs(x),
    v = Math.abs(z),
    a = p.a,
    b = p.b
  if (X === 2 && z === -3) return "log"
  if (X === 2 && z === -2 && (y || p.i) && (y < 6 || !p.last)) return "ladder"
  const edge = Math.min(a - u, b - v),
    front = b - v <= a - u
  const t = front ? u : v,
    post = (u === a && v === b) || t % 4 === 2
  // 挑台与门共轴，首层的两盏落灯把门框留在中间。
  const south = !p.balcony,
    axis = south ? x : z
  const reach = south ? z - b : p.balcony * x - a
  if (reach >= 0 && reach <= 4 && Math.abs(axis) <= 4) {
    if (!y) return reach === 4 || Math.abs(axis) === 4 ? "log" : "deck"
    if (Math.abs(axis) <= 1 && y < 5 && (reach < 4 || !p.i)) return
    if (reach === 4 && Math.abs(axis) === 4) return y === 1 ? "stone" : "log"
    if (reach === 4 || (reach > 0 && Math.abs(axis) === 4)) {
      if (y === 1) return "fence"
      if (y === 2) return "rail"
    }
    if (y === 5 && Math.abs(axis) === 3 && reach === 3) return "lamp"
    if (y === 6) return "log"
  }
  if (edge >= 0 && !y) return !p.i && !edge ? "stone" : x % 5 === 0 || z % 5 === 0 ? "log" : "deck"
  if (!edge) {
    if (post || y === 6 || y === 1) return "log"
    if (y === 2 || y === 5) return "wood"
    return t % 4 === 0 && t > 0 ? "lattice" : "paper"
  }
  if (edge > 0) {
    if (y === 6 && (x % 4 === 2 || !z || x % 4 === -2)) return "log"
    if (y === 5 && !z && x === -3) return "lamp"
    if (z === 1 - b && u <= a - 2) return y === 1 ? "deck" : y === 2 || y === 3 ? "books" : undefined
    if (z === 2 && x <= -2 && x >= 2 - a && y === 1) return "bench"
  }
  if (edge === -1 && post) return y === 5 || y === 2 ? "wood" : y === 6 || !y ? "log" : "fence"
  if (edge === -2 && post && y === 5) return "log"
  if (edge === -1 && (y === 5 || y === 2)) return "lattice"
}

function eave({ local, params: p }: Sample) {
  const [X, y, Z] = local.map(Math.floor),
    x = Math.abs(X - p.x),
    z = Math.abs(Z)
  const i = p.a + 3 - x,
    j = p.b + 3 - z,
    d = Math.min(i, j),
    corner = Math.max(i, j)
  if (d < 0 || (!p.last && d > 2)) return
  // 上层墙线和挑台方向可能变动。按上层门洞裁瓦，避免在门外垒出一格台阶。
  if (!p.last && y >= 2) {
    const dx = X - p.nextX
    const axis = p.nextSide ? Z : dx
    const reach = p.nextSide ? p.nextSide * dx - p.a : Z - p.b
    if (Math.abs(axis) <= 1 && reach >= -2 && reach <= 3) return
  }
  const tile = p.tone ? "ink" : "red"
  const lift = corner < 2 ? 2 : corner < 4 ? 1 : 0
  // 上段用一条微凹的两坡顶，正脊伸出山墙，两端翘起。
  if (p.last && d >= 2) {
    const t = (j - 2) / (p.b + 1)
    const top = 2 + Math.round((p.crown - 2) * t * (0.34 + 0.66 * t))
    if (!z && y === top + 1) return "ridge"
    if (y === top) return !z || i === 2 ? "ridge" : tile
    if (y < top && y >= top - 2) return tile
    if (i === 3 && y < top) return !z || z % 4 === 0 || y === 2 ? "log" : "paper"
    if (y === 0) return "deck"
    return
  }
  if (p.last && !z && i < 2 && y >= p.crown + 1 && y <= p.crown + (i ? 2 : 3)) return i ? "ridge" : "wood"
  const h = d + lift
  if (y === h) return !d && !lift ? tile + "Half" : tile
  if (y === h - 1 || (y === h - 2 && lift)) return tile
  if (!y && d > 0) return "log"
}

function pendant({ local, params: { drop } }: Sample) {
  const [u, y, v] = local.map(Math.floor)
  const r = Math.abs(u) + Math.abs(v - drop)
  if (y === 7) return v <= drop && !u ? "log" : undefined
  if (y > 3) return !r ? "fence" : undefined
  if (y === 0 || y === 3) return !r ? "wood" : undefined
  if (r <= 1) return "lamp"
}
function vine({ local, params: p }: Sample) {
  const [u, v, w] = local.map(Math.floor)
  const n = Math.floor((v + p.trail) / 3) % 2
  if (!w && (u === n || (v > 0 && (v + p.trail) % 3 === 0 && u === 1 - n)))
    return v % 5 === 0 ? "bud" : "leaf"
  if (v > 1 && v % 4 !== 1 && Math.abs(u - n) + Math.abs(w) === 1) return "leaf"
}

export default defineBuilding({
  namespace: "shared-akane-loft",
  name: "茜楼 · 叠檐客栈",
  environment: "ink",
  seed: 62,
  params: defaults,
  fills: {
    pendant: { name: "挑灯", preview: "lamp", apply: pendant },
    frame: { name: "格扇与挑台", preview: "paper", apply: timber },
    eave: { name: "绛檐与山墙", preview: "red", apply: eave },
    vine: { name: "檐头垂藤", preview: "leaf", apply: vine },
  },
  palette: {
    red: { name: "绛瓦", color: "#4d1526", pattern: "tile" },
    redHalf: { name: "绛瓦边", color: "#681f38", shape: "slab" },
    ink: { name: "黛瓦", color: "#34353e" },
    inkHalf: { name: "黛瓦边", color: "#34353e", shape: "slab" },
    ridge: { name: "正脊", color: "#722d2e" },
    wood: { name: "茶木", color: "#955933" },
    log: { name: "檀柱", color: "#543421" },
    deck: { name: "板床", color: "#a97847" },
    stone: { name: "柱础", color: "#87837f" },
    fence: { name: "细柱", color: "#563f2b", shape: "fence" },
    lattice: { name: "木棂", color: "#795130", shape: "fence" },
    paper: { name: "粉壁", color: "#f2edd7" },
    lamp: { name: "纸灯", color: "#ffda7a", glow: 0.45 },
    rail: { name: "木扶手", color: "#875332", shape: "slab" },
    ladder: { name: "木梯", color: "#c6985a", shape: "fence", java: "minecraft:ladder[facing=south]" },
    books: { name: "藏书", color: "#926238" },
    bench: { name: "长凳", color: "#9a6c54", shape: "slab" },
    leaf: { name: "檐藤", color: "#607935", pattern: "leaf" },
    bud: { name: "花苞", color: "#aa787e", pattern: "leaf" },
  },
  build({ params, seed }) {
    const { levels, a, b, crown } = loftPlan(seed, params),
      nodes: Node[] = []
    for (const p of levels) {
      const id = "floor-" + p.i
      nodes.push({
        id,
        kind: "box",
        fill: "frame",
        size: [2 * a + 11, 7, 2 * b + 9],
        center: [0.5, 3.5, 0.5],
        params: p,
        transform: { translate: [0, p.y, 0] },
      })
      const h = p.last ? crown + 4 : 5,
        next = levels[p.i + 1]
      nodes.push({
        id: id + "-eaves",
        kind: "box",
        fill: "eave",
        size: [2 * a + 9, h, 2 * b + 7],
        center: [0.5, h / 2, 0.5],
        transform: { translate: [0, p.y + 6, 0] },
        params: { ...p, crown, nextX: next?.x ?? 0, nextSide: next?.balcony ?? 0 },
      })
      // 高处沿山墙伸出灯臂，街面的一对灯不遮门心。
      for (const side of [-1, 1]) {
        if (p.i && (p.i + side) % 3 !== 0) continue
        const drop = p.i ? 7 : 5
        const x = p.x + side * (p.i ? a - 2 : 4)
        nodes.push({
          id: id + "-light-" + side,
          kind: "box",
          fill: "pendant",
          size: [3, 8, drop + 2],
          center: [0.5, 4, (drop + 2) / 2],
          params: { drop },
          transform: { translate: [x, p.y, b + 1] },
        })
      }
      if (p.trail >= 0)
        for (const sign of [-1, 1]) {
          const x = sign * (a - 1 + (p.trail % 3)) + p.x
          const z = (sign > 0 || p.trail % 2 ? 1 : -1) * (b + 3)
          const length = 4 + ((p.trail + sign + 1) % 3)
          nodes.push({
            id: id + "-vine-" + sign,
            kind: "box",
            fill: "vine",
            params: { trail: p.trail },
            size: [4, length, 3],
            center: [1, length / 2, 0.5],
            transform: { translate: [x, p.y + 9 - length, z] },
          })
        }
    }
    return nodes
  },
})
