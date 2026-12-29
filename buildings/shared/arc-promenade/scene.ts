import { defineBuilding, type Sample, type Node } from "astra-canvas"

// 天堂门 B5。砂石阶与紫色桥腹分层，沿路挑出的花座里，海晶灯点在红白花心。
const defaults = { length: 43, width: 9, rise: 8, bend: 9, tone: 0 }
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Math.round(n)))
export function promenadePlan(options: Partial<typeof defaults> = {}) {
  const p = { ...defaults, ...options }
  const l = clamp((p.length - 1) / 2, 12, 36),
    w = clamp((p.width - 1) / 2, 3, 7)
  const rise = clamp(p.rise, 0, l),
    bend = clamp(p.bend, -Math.floor(l / 2), Math.floor(l / 2))
  const count = Math.max(3, Math.round(l / 5))
  const stations = Array.from({ length: count }, (_, i) => Math.round((l - 3) * ((2 * i) / (count - 1) - 1)))
  const path = Array.from({ length: 2 * l + 1 }, (_, i) => {
    const x = i - l,
      z = Math.round(bend * (1 - (x * x) / (l * l))) || 0
    const step = Math.round((rise * i) / l)
    return { x, z, y: Math.floor(step / 2), half: step % 2, station: stations.indexOf(x) }
  })
  return { l, w, bend, rise, path, tone: +!!p.tone }
}

function stair({ local, params: { w, half, tone, join } }: Sample) {
  const [, y, z] = local.map(Math.floor),
    d = w - Math.abs(z)
  if (y === 1 + half && d === 0) return "cap"
  if (y === 1 && half) return d ? (tone ? "snowHalf" : "sandHalf") : "bead"
  if (y === 0) return d === 0 ? "bead" : d === 1 ? (tone ? "cloud" : "honey") : tone ? "snow" : "sand"
  if (y === -1) return tone ? "night" : "wine"
  if (y === -2 && d >= 1) return d === 1 ? "honey" : tone ? "night" : "wine"
  if (y === -3 && d >= 2 && join) return tone ? "cloud" : "honey"
}
function bloom({ local, params: { side, tall, tone } }: Sample) {
  const [x, y, z] = local.map(Math.floor)
  const r = Math.max(Math.abs(x), Math.abs(z)),
    d = Math.abs(x) + Math.abs(z)
  // 空心挂篮。伸回桥面的短枋和桥腹共面。
  if (y < 0) {
    if (y === -1 && r <= 1) return "bead"
    if (y === -3 && d <= 2) return "honey"
    if (y === -4 && d <= 1) return d ? "bead" : "light"
    if (y === -5 && !d) return "light"
    if (y === -2 && (!x || !z) && r <= 1) return "sand"
    return
  }
  if (y < 4) {
    if ((!y && r <= 1) || (y === 3 && d <= 2 && r < 2)) return tone ? "snow" : "sand"
    if (r === 1 && d === 2) return "bead"
    if (!r) return "light"
    return
  }
  if (y === 4 && r <= 1) return d === 2 ? "honey" : "leaf"
  const top = tall ? 13 : 10
  if (y < top - 1 && !r) return "stem"
  if ((y === 6 && d === 1) || (y === 7 && x === 1 && z === 0)) return "leaf"
  if (tall) {
    if ((y === 8 && x <= 0 && x >= -2 && z === 0) || (y === 9 && x === -2 && z === 0)) return "leaf"
    const dist = Math.abs(x) + Math.abs(top - y)
    if (!z && dist <= 2) return !dist ? "light" : dist === 1 ? "honey" : "snow"
    if (Math.abs(z) === 1 && dist === 1) return top < y ? "snow" : "honey"
    if (y === top && !x && Math.abs(z) === 1) return "light"
    if (Math.abs(x) === 1 && Math.abs(y - top) === 1 && Math.abs(z) <= 1) return "snow"
    if (!x && Math.abs(z) === 1 && Math.abs(y - top) === 2) return "snow"
    return
  }
  // 两朵红花向外分枝，避免平铺在同一面上。
  if (y === 8 && Math.abs(x) <= 2 && !z) return "stem"
  if (x === 2 && !z && (y === 9 || y === 10)) return "stem"
  const a = Math.abs(x) - 2,
    b = y - top - (x > 0 ? 2 : 0)
  if (!z && Math.abs(a) + Math.abs(b) <= 1) return a || b ? (tone ? "blue" : "red") : "light"
  if (Math.abs(x) === 2 && z === (x > 0 ? side : -side) && b === -1) return tone ? "blue" : "red"
}
export default defineBuilding({
  namespace: "shared-arc-promenade",
  name: "花信 · 曲阶花桥",
  params: defaults,
  environment: "ink",
  palette: {
    sand: { name: "细砂岩", color: "#dfd1a4", java: "minecraft:cut_sandstone" },
    sandHalf: {
      name: "半阶",
      color: "#e9d8a9",
      shape: "slab",
      java: "minecraft:smooth_sandstone_slab[type=bottom]",
    },
    snow: { name: "花瓣白", color: "#fff7ec", java: "minecraft:smooth_quartz" },
    snowHalf: {
      name: "石英半阶",
      color: "#fff7ec",
      shape: "slab",
      java: "minecraft:quartz_slab[type=bottom]",
    },
    honey: { name: "琥珀", color: "#b68a45", java: "minecraft:yellow_terracotta" },
    cloud: { name: "青釉", color: "#5ab9af", java: "minecraft:prismarine_bricks" },
    bead: { name: "雕栏", color: "#d3bf89", java: "minecraft:chiseled_sandstone" },
    cap: { name: "栏板", color: "#ecd698", shape: "slab", java: "minecraft:sandstone_slab[type=bottom]" },
    wine: { name: "紫裙", color: "#773f5b", java: "minecraft:purple_terracotta" },
    night: { name: "蓝裙", color: "#274260", java: "minecraft:blue_terracotta" },
    stem: { name: "花茎", color: "#435d2c", java: "minecraft:green_terracotta" },
    leaf: { name: "嫩叶", color: "#799639", java: "minecraft:lime_terracotta" },
    red: { name: "朱瓣", color: "#b14335", java: "minecraft:red_concrete" },
    blue: { name: "蓝瓣", color: "#5c8ae7", java: "minecraft:light_blue_concrete" },
    light: { name: "花心", color: "#faffdc", glow: 0.7, java: "minecraft:sea_lantern" },
  },
  fills: {
    stair: { name: "曲阶", preview: "sand", apply: stair },
    bloom: { name: "花台", preview: "leaf", apply: bloom },
  },
  build({ params }) {
    const { path, w, tone } = promenadePlan(params),
      nodes: Node[] = []
    for (const { x, y, z, half, station } of path) {
      nodes.push({
        id: "step-" + x,
        kind: "box",
        fill: "stair",
        size: [1, 6, 2 * w + 1],
        center: [0.5, 0, 0.5],
        params: { half, w, tone, join: +(station >= 0) },
        transform: { translate: [x, y, z] },
      })
      if (station < 0) continue
      const side = station % 2 ? 1 : -1
      nodes.push({
        id: "flower-" + station,
        kind: "box",
        fill: "bloom",
        params: { side, tall: station % 2, tone },
        size: [7, 21, 5],
        center: [0.5, 5.5, 0.5],
        transform: { translate: [x, y, z + side * (w + 2)] },
      })
    }
    return nodes
  },
})
