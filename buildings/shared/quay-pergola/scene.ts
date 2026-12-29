import { defineBuilding, type Node, type Sample } from "astra-canvas"

// The Haven Island B6 北台 X=23..33、Z=1..7，台面 Y=5，砂岩格顶 Y=11。
// +Z 端可伸出一段有遮阳伞的跳板。连续开间共用亭柱与横梁，中间留通道。
const defaults = { bays: 1, stilts: 5, height: 6, shade: 1, tone: 0 }
const limit = (x: number, m: number, M: number) => Math.max(m, Math.min(M, Math.round(x)))
export function pergolaPlan(options: Partial<typeof defaults> = {}) {
  const p = { ...defaults, ...options }
  const bays = limit(p.bays, 1, 4),
    stilts = limit(p.stilts, 1, 12),
    canopy = limit(p.height, 6, 11)
  const a = 5 * bays + 1,
    front = p.shade ? 12 : 4,
    tone = limit(p.tone, 0, 2)
  return {
    a,
    front,
    stilts,
    canopy,
    bays,
    tone,
    height: stilts + Math.max(canopy, p.shade ? 7 : 0) + 1,
    width: 2 * a + 1,
    depth: front + 5,
  }
}

function deck({ local, params: { a, front, stilts } }: Sample) {
  const [u, y, z] = local.map(Math.floor),
    x = Math.abs(u)
  const seam = (a - 1 - u) % 10 === 0,
    rim = x === a || z === -4 || z === front
  const pier = seam && (Math.abs(z) === 3 || z === 11)
  if (y === stilts) {
    if (rim) return "rail"
    if (seam || Math.abs(z) === 3) return "plank"
    return "deck"
  }
  if (pier) return y === stilts - 2 ? "rail" : "pole"
  if (y === stilts - 1) return rim ? "pole" : "board"
  if (y === stilts - 2 && (Math.abs(z) === 3 || z === 11) && Math.abs(((a - u) % 10) - 1) === 1)
    return "brace"
}

function lounge({ local, params: { a, canopy, tone } }: Sample) {
  const [u, y, z] = local.map(Math.floor)
  const x = Math.abs(((u + a - 1) % 10) - 5),
    post = x === 5 && Math.abs(z) === 3
  const color = ["sand", "cedar", "stone"][tone]
  if (y === canopy) return x % 2 === 1 || z % 2 !== 0 ? color : undefined
  if (post && u !== 0) return y === 1 ? "base" : y === canopy - 1 ? "band" : color
  if (y === canopy - 1 && Math.abs(z) === 3 && x >= 4) return color
  if (Math.abs(u) < 2) return
  if (z === 2 && x === 3 && y >= canopy - 2) return y === canopy - 1 ? "stem" : "lamp"
  if (z === 3 && x === 4) {
    if (y === 1) return "clay"
    if (y === 2) return "leaf"
    return
  }
  if (z >= -2 && z <= 1 && x >= 2 && x <= 4 && y === 1) {
    if (z === -2) return "rail"
    if (x === 4) return "arm"
    return z === -1 ? "cushion" : "sheet"
  }
  if (x === 0 && z === 0 && y <= 2) return y === 1 ? "table" : "flower"
}

function awning({ local, params: { a, tone } }: Sample) {
  const [x, y, z] = local.map(Math.floor)
  const cx = (x < 0 ? -1 : 1) * (a - 3)
  const d = Math.abs(x - cx),
    q = Math.abs(z - 8)
  const r = Math.max(d, q)
  if (r > 3 || d + q > 5 || (Math.abs(x) < 2 && y <= 3)) return
  const stripe = tone === 0 && Math.min(d, q) === 1 ? "rib" : ["snow", "aqua", "peach"][tone]
  // 伞面从中心向下退台，每层背面多接一格，保证折边与伞骨连在一起。
  if (!r) return y >= 5 ? (y === 7 ? "cap" : "rib") : "stem"
  if (y === 6 && r <= 1) return "cap"
  if (y === 5 && r <= 3) return r === 3 ? stripe : r === 2 ? "snow" : "rib"
  if (y === 4 && r === 3) return d + q === 5 ? "rib" : "hem"
  if (y === 1 && q <= 2 && d === 2) return z === 6 ? "rail" : "sheet"
}

export default defineBuilding({
  namespace: "shared-quay-pergola",
  name: "帆港 · 晴棚水台",
  environment: "ink",
  params: defaults,
  normalize(params) {
    const { bays, stilts, canopy, front, tone } = pergolaPlan(params)
    return { bays, stilts, height: canopy, shade: Number(front > 4), tone }
  },
  cameras: [
    {
      id: "pier",
      name: "格棚",
      eye: [-111, 77, -85],
      target: [0, 6, 4],
      ortho: 24,
      fov: 45,
      rect: [0, 0, 0.72, 1],
    },
    {
      id: "wide",
      name: "联排",
      eye: [75, 80, 135],
      target: [0, 7, 3],
      ortho: 30,
      fov: 45,
      rect: [0.72, 0, 0.28, 1],
    },
  ],
  palette: {
    rail: { name: "压边木", color: "#785133" },
    plank: { name: "栈板", color: "#c3925c" },
    deck: { name: "蜂房木面", color: "#c79858" },
    pole: { name: "桩木", color: "#ac7747" },
    board: { name: "承板", color: "#9d6546" },
    brace: { name: "斜托", color: "#815336", shape: "slab" },
    sand: { name: "砂岩花格", color: "#dfcf9a" },
    cedar: { name: "桦木花格", color: "#eccf99" },
    stone: { name: "石英花格", color: "#eee9de" },
    base: { name: "柱础", color: "#d5a95e" },
    band: { name: "抱箍", color: "#dc9441" },
    stem: { name: "伞柄", color: "#633928", shape: "fence" },
    lamp: { name: "挂灯", color: "#f59944", glow: 0.5 },
    clay: { name: "陶盆", color: "#b9694d" },
    leaf: { name: "花叶", color: "#5d9b45", pattern: "leaf" },
    arm: { name: "扶手", color: "#6a492c", shape: "slab" },
    sheet: { name: "织面", color: "#eceadf", shape: "slab" },
    cushion: { name: "靠枕", color: "#fff7e7" },
    table: { name: "藤桌", color: "#80543a" },
    flower: { name: "案花", color: "#e0999b", shape: "flower" },
    cap: { name: "伞帽", color: "#fcf5e8", shape: "slab" },
    snow: { name: "白帆", color: "#fff8ef" },
    aqua: { name: "青帆", color: "#168e92" },
    peach: { name: "橘帆", color: "#d96a2a" },
    rib: { name: "伞骨", color: "#e7bf82" },
    hem: { name: "垂边", color: "#fff8f8", shape: "slab" },
  },
  fills: {
    baseDeck: { name: "架空平台", preview: "plank", apply: deck },
    lounge: { name: "花格与休憩区", preview: "sand", apply: lounge },
    awning: { name: "七格织伞", preview: "snow", apply: awning },
  },
  build({ params }) {
    const p = pergolaPlan(params),
      { a, width, depth, stilts, canopy, front } = p
    const nodes: Node[] = [
      {
        id: "deck",
        kind: "box",
        fill: "baseDeck",
        params: p,
        size: [width, stilts + 1, depth],
        center: [0.5, (stilts + 1) / 2, (front - 3) / 2],
      },
      {
        id: "pergola",
        kind: "box",
        fill: "lounge",
        params: p,
        size: [2 * a - 1, canopy, 7],
        center: [0.5, 1 + canopy / 2, 0.5],
        transform: { translate: [0, stilts, 0] },
      },
    ]
    if (front > 4)
      nodes.push({
        id: "canopies",
        kind: "box",
        fill: "awning",
        params: p,
        size: [width, 7, 7],
        center: [0.5, 4.5, 8.5],
        transform: { translate: [0, stilts, 0] },
      })
    return nodes
  },
})
