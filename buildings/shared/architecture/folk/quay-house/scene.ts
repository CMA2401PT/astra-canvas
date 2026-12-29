import { defineBuilding, type Node, type Sample } from "astra-canvas"

// 盗贼贸易岛 B6。底楼收一格，楼板 Y=7/13/18/23，双格高的陡坡一直收到船脊。
// 坐标均为格号。+Z 朝码头，门外廊板与室内同高。楼宽和进深按四格一间扩展。
const defaults = { width: 11, depth: 11, floors: 3, stilts: 7, tone: 0 }
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Math.round(v)))
export function housePlan(options: Partial<typeof defaults> = {}) {
  const p = { ...defaults, ...options }
  const half = (v: number) => 5 + 2 * clamp((v - 11) / 4, 0, 3)
  const a = half(p.width),
    b = half(p.depth),
    floors = clamp(p.floors, 2, 4)
  const stilts = clamp(p.stilts, 1, 12),
    attic = stilts + floors * 5 + 1
  const eave = a + 2,
    front = b + 3,
    top = attic + 2 * eave - 1
  return {
    a,
    b,
    attic,
    eave,
    front,
    top,
    stilts,
    floors,
    tone: clamp(p.tone, 0, 2),
    width: eave * 2 + 1,
    depth: front + b + 3,
    height: top + 1,
  }
}

function pier({ local, params: { a, b, stilts, front } }: Sample) {
  const [u, y, z] = local.map(Math.floor),
    x = Math.abs(u)
  const outer = x === a - 1
  const row = z === 1 - b || z === b - 1 || z === front - 1
  const post = outer || x === 0
  if (y === stilts) {
    if (z >= b && x <= a) return z === front || x === a ? "beam" : "deck"
    return
  }
  if (post && row) return y === 0 ? "stone" : y === stilts - 2 ? "end" : "post"
  if (y === stilts - 1 && ((row && x < a) || (outer && z >= 1 - b && z < front))) return "beam"
  if (y === stilts - 2 && row && x === a - 2) return "brace"
  if (x === a && z >= b && z < front && y === stilts - 1) return "brace"
}

function room({ local, params: { a, b, i, h, tone } }: Sample) {
  const [x, y, z] = local.map(Math.floor)
  const X = Math.abs(x),
    Z = Math.abs(z),
    edge = Math.min(a - X, b - Z)
  const across = b - Z <= a - X,
    u = across ? X : Z,
    span = across ? a : b
  // 交替使用四格与五格柱距。奇数间时两边也保留完整窗框。
  const n = Math.round(span / 4),
    j = Math.min(n - 1, Math.floor((u * n) / span))
  const lo = Math.round((span * j) / n),
    hi = Math.round((span * (j + 1)) / n)
  const column = u === lo || u === hi,
    mid = u === Math.floor((lo + hi) / 2)
  const front = !i && z >= b
  const ladder = x === -2 && z === -1
  if (ladder && (i || y)) return "ladder"
  if (x === -2 && z === -2) return "post"
  if (!y) {
    if (edge >= 0) return edge ? "deck" : "beam"
    if (i && column && edge === -1 && u <= span) return "end"
    return
  }
  if (edge === 0) {
    if (front && X <= 1 && y <= 4) return
    if (column) return "post"
    if (front && X === 2) return "beam"
    if (mid && (y === 2 || y === 3)) return "glass"
    if (y === 1 || y === h - 1) return "cream"
    return tone === 2 ? "white" : "cream"
  }
  if (edge === -1 && u <= span) {
    if (column && y === h - 1) return "beam"
    if (front) {
      if (X === 2 && y === 4) return "lamp"
      if (X <= 2) return
    }
    if (i && mid && y === 1) return "sill"
    if (mid && y === h - 1) return "cap"
  }
  if (edge < 1 || X <= 1) return
  if (z === 1 - b && x > 1 && y <= 3) return i ? "books" : y === 1 ? "barrel" : "fruit"
  if (i && z === b - 1 && x < -1 && y === 1) return x === 1 - a ? "cushion" : "cloth"
  if (i && x === a - 1 && Math.abs(z) <= 1 && y === 1) return "seat"
  if (!i && x === 1 - a && z > 0 && y === 1) return z % 2 ? "barrel" : "fruit"
  if (!i && x === a - 1 && z === 1 && y < 3) return y === 1 ? "crate" : "sprout"
}

function awning({ local, params: { a, b, front, tone } }: Sample) {
  const [u, y, z] = local.map(Math.floor),
    x = Math.abs(u)
  if (z < b) return
  if ((z === front || z === b) && x === a) return y === 1 ? "beam" : "rail"
  if (y === 4) return z === front || x === a ? "beam" : "deck"
  if (y === 3 && x === a - 1 && z === front) return "lamp"
  if (y === 2 && x === a && z === front - 1) return "rail"
  if (y === 1 && x === a && z === front - 1) return "foliage"
  if (y === 5 && x < a && z < front) return x % 4 < 2 ? ["red", "blue", "ochre"][tone] : "white"
}

function roof({ local, params: { a, b, eave, tone } }: Sample) {
  const [u, y, z] = local.map(Math.floor),
    x = Math.abs(u),
    az = Math.abs(z)
  const dy = 2 * (eave - x) - y
  if (dy >= 0 && dy <= 2) {
    if (az === b + 2 || !x) return "edge"
    if (az === b + 1 && dy === 1) return "beam"
    return ["tile", "blueTile", "redTile"][tone]
  }
  if (dy < 0) return
  if (!y && u === -2 && z === -1) return "ladder"
  if (!y && u === -2 && z === -2) return "post"
  if (!y) return az === b || x === a ? "beam" : az < b && x < a ? "deck" : undefined
  if (x === a && az < b) return "beam"
  if (az === b) {
    if (!x || x === a || y === 2 * (eave - 1 - x)) return "post"
    if (x === 1 && y >= 3 && y <= 5) return "glass"
    if (y === 2 || y === 6 || (y > 6 && y % 5 === 1)) return "beam"
    return tone === 2 ? "white" : "cream"
  }
  if (az === b + 1 && x <= 2 && y === 2) return "sill"
  if (az === b + 1 && x === 2 && y === 3) return "foliage"
}

export default defineBuilding({
  namespace: "shared-quay-house",
  name: "帆港 · 陡脊吊脚楼",
  params: defaults,
  environment: "ink",
  cameras: [
    {
      id: "pier",
      name: "门廊",
      eye: [65, 43, 110],
      target: [0, 17, 0],
      ortho: 46,
      fov: 40,
      rect: [0, 0, 0.7, 1],
    },
    {
      id: "wide",
      name: "高阁",
      eye: [-76, 63, 108],
      target: [0, 22, 0],
      ortho: 55,
      fov: 40,
      rect: [0.7, 0, 0.3, 1],
    },
  ],
  palette: {
    stone: { name: "礁石", color: "#686360" },
    post: { name: "云杉桩", color: "#452b1d" },
    beam: { name: "深木横枋", color: "#482d1e" },
    deck: { name: "松木地板", color: "#88613d" },
    end: { name: "外露榫头", color: "#b78856" },
    cream: { name: "桦木护板", color: "#e5c988" },
    white: { name: "白帆", color: "#eee9de" },
    glass: { name: "透光窗", color: "#ffcc65", glow: 0.2 },
    cap: { name: "木檐", color: "#8f6846", shape: "slab" },
    brace: { name: "桩托", color: "#714d32", shape: "slab" },
    sill: { name: "窗台", color: "#855132", shape: "slab" },
    rail: { name: "栏木", color: "#aa7947", shape: "fence" },
    ladder: { name: "板梯", color: "#af8c59", shape: "fence" },
    lamp: { name: "舷灯", color: "#ffd86e", glow: 0.6 },
    crate: { name: "船箱", color: "#935f3d" },
    barrel: { name: "酒桶", color: "#7d5134" },
    fruit: { name: "蜜瓜", color: "#8bb135" },
    foliage: { name: "花叶", color: "#5f8840", pattern: "leaf" },
    sprout: { name: "盆栽", color: "#84a036", shape: "flower" },
    books: { name: "书橱", color: "#986347" },
    seat: { name: "板凳", color: "#975c39", shape: "slab" },
    cushion: { name: "枕垫", color: "#fff5df", shape: "slab" },
    cloth: { name: "织毯", color: "#bd3431", shape: "slab" },
    edge: { name: "压脊木", color: "#925b34" },
    tile: { name: "丛林木瓦", color: "#b4815b" },
    blueTile: { name: "蓝瓦", color: "#357877" },
    redTile: { name: "红瓦", color: "#b14b33" },
    red: { name: "朱红帆", color: "#ac3328" },
    blue: { name: "碧帆", color: "#008086" },
    ochre: { name: "金帆", color: "#f4ac37" },
  },
  fills: {
    pier: { name: "桩架与跳板", preview: "beam", apply: pier },
    room: { name: "梁柱与收纳", preview: "cream", apply: room },
    roof: { name: "陡脊与山窗", preview: "tile", apply: roof },
    awning: { name: "挑廊与灯", preview: "beam", apply: awning },
  },
  build({ params }) {
    const p = housePlan(params),
      { a, b, front, stilts, floors, top, attic, eave } = p
    const nodes: Node[] = [
      {
        id: "pier",
        kind: "box",
        fill: "pier",
        params: p,
        size: [2 * a + 1, stilts + 1, front + b],
        center: [0.5, (stilts + 1) / 2, (front - b + 2) / 2],
      },
    ]
    for (let i = 0; i < floors; i++) {
      const h = i ? 5 : 6,
        rx = i ? a : a - 1,
        rz = i ? b : b - 1
      nodes.push({
        id: "storey-" + i,
        kind: "box",
        fill: "room",
        params: { i, a: rx, b: rz, h, tone: p.tone },
        size: [2 * rx + 3, h, 2 * rz + 3],
        center: [0.5, h / 2, 0.5],
        transform: { translate: [0, stilts + 5 * i + Number(i > 0), 0] },
      })
    }
    nodes.push({
      id: "awning",
      kind: "box",
      fill: "awning",
      params: p,
      center: [0.5, 3, b + 2],
      size: [2 * a + 1, 6, front - b + 1],
      transform: { translate: [0, stilts, 0] },
    })
    nodes.push({
      id: "roof",
      kind: "box",
      fill: "roof",
      params: p,
      center: [0.5, (top - attic + 1) / 2, 0.5],
      size: [2 * eave + 1, top - attic + 1, 2 * b + 5],
      transform: { translate: [0, attic, 0] },
    })
    return nodes
  },
})
