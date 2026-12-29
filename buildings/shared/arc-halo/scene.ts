import { defineBuilding, type Sample } from "astra-canvas"

// 巴洛克城市 B12。铁拱顶在 Y=29，弧内垂挂浅蓝玻璃片。
// 原件 X=1、5、9、13、17 逐档抬高蓝玻璃。这里让跌水朝 +Z。
const defaults = { radius: 11, length: 21, height: 22, tone: 0 }
const clamp = (n: number, l: number, h: number) => Math.min(h, Math.max(l, Math.round(n)))
export function haloPlan(options: Partial<typeof defaults> = {}) {
  const p = { ...defaults, ...options }
  const r = clamp(p.radius, 7, 18),
    b = clamp((p.length - 1) / 2, 6, 16),
    h = clamp(p.height, r + 3, 2 * r + 2)
  return { r, b, h, tone: +!!p.tone, width: r * 2 + 5, height: h + 1, depth: b * 2 + 1 }
}
function detail({ local, params: p }: Sample) {
  const [u, y, z] = local.map(Math.floor)
  const x = Math.abs(u),
    { r, b, h, tone } = p
  const metal = tone ? "brass" : "iron",
    tile = tone ? "jade" : "lead",
    water = tone ? "teal" : "blue"
  const edge = Math.min(r + 2 - x, b - Math.abs(z), r + b - x - Math.abs(z) - 2)
  if (!y) {
    if (edge < 0) return
    if (edge === 0) return tile
    return x % 5 === 0 && z % 4 === 0 ? "lamp" : "mosaic"
  }
  if (y === 1) {
    if (edge < 0) return
    if (!edge) return x % 4 === 0 ? "lamp" : "marble"
    return water
  }
  // 拱圈向后偏两格。两边起脚加厚，中段镶入一道可发光的弧线。
  const arch = Math.abs(z + 2),
    radial = Math.hypot(x, (Math.max(0, y - 5) * r) / (h - 5))
  const inset = r - radial
  if (arch <= 2 && x <= r + 1 && x >= r - 2 && y <= 4) return y === 3 ? "lamp" : tile
  if (arch <= 1 && inset >= -0.001 && inset < 2.55)
    return arch === 1 && inset >= 0.7 && inset < 1.65 ? "pearl" : metal
  if (arch === 2 && inset >= 0.6 && inset < 1.7) return "pearl"
  if (!arch && x <= r - 3 && x % 2 === 0) {
    const root = 5 + ((h - 5) * Math.sqrt((r - 2.55) ** 2 - x * x)) / r
    const drop = Math.round((2 + Math.cos(x * 1.7)) * (h / 17))
    const end = Math.max(Math.floor(root) - 1 - drop, x <= 2 ? 3 + Math.floor((b + 1) / 4) : 2)
    if (y >= end && y <= root) return y === end ? "lamp" : "rain"
  }
  // 一格厚的玻璃水片在接缝再退一格，露出折线。
  if (z < 1 - b || z >= b) return
  const step = b - 1 - z,
    level = 2 + Math.floor(step / 4)
  if (x <= 1 && y <= level) return y === level || (step % 4 === 3 && y === level - 1) ? water : "mist"
  if (x === 2 && y <= level) return y === level ? metal : tile
  if (x === 3 && y <= level - 1 && step % 4 === 0) return "pearl"
  // 成对的水舌从岸边落进中槽。
  if (Math.abs(z - 2) <= 1 && x >= 3 && x <= r - 2) {
    const t = (x - 3) / (r - 5)
    const jet = 2 + Math.round((r - 5) * t * (1 - t) * 2)
    if (x === r - 2 && y <= 3) return y === 3 ? "lamp" : metal
    if (y <= jet && y >= jet - 2) return z === 2 ? "mist" : water
  }
}

export default defineBuilding({
  namespace: "shared-arc-halo",
  name: "雨弦 · 拱门水庭",
  environment: "ink",
  params: defaults,
  palette: {
    iron: { name: "白铁", color: "#dbdcdf", java: "minecraft:iron_block" },
    pearl: { name: "贝母", color: "#f0efdb", java: "minecraft:smooth_quartz" },
    jade: { name: "石青", color: "#355552", java: "minecraft:dark_prismarine" },
    brass: { name: "金铜", color: "#d79548", java: "minecraft:waxed_cut_copper" },
    lead: { name: "石铅", color: "#565c6b", java: "minecraft:polished_deepslate" },
    mosaic: { name: "池砖", color: "#9aafc1", java: "minecraft:light_blue_terracotta" },
    marble: { name: "白玉", color: "#efecec", java: "minecraft:quartz_bricks" },
    lamp: { name: "水灯", color: "#e2fffa", java: "minecraft:sea_lantern", glow: 0.65 },
    blue: {
      name: "深蓝",
      color: "#284bc4",
      java: "minecraft:blue_stained_glass",
      pattern: "glass",
      opacity: 0.68,
    },
    teal: {
      name: "碧蓝",
      color: "#219ba1",
      java: "minecraft:cyan_stained_glass",
      pattern: "glass",
      opacity: 0.68,
    },
    rain: {
      name: "雨弦",
      color: "#7fbee9",
      java: "minecraft:light_blue_stained_glass_pane",
      shape: "fence",
      pattern: "glass",
      opacity: 0.7,
    },
    mist: {
      name: "水雾",
      color: "#65bde1",
      java: "minecraft:light_blue_stained_glass",
      pattern: "glass",
      opacity: 0.62,
    },
  },
  fills: { detail: { name: "铁拱、悬珠与玻璃跌水", preview: "iron", apply: detail } },
  build({ params }) {
    const p = haloPlan(params)
    return [
      {
        id: "garden",
        kind: "box",
        fill: "detail",
        size: [p.width, p.height, p.depth],
        center: [0.5, p.height / 2, 0.5],
        params: p,
      },
    ]
  },
})
