import { defineBuilding, type Sample } from "astra-canvas"

const limit = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.round(v)))

// 2B2T 太空女武神 3 B20。9 格截角灯盘的两圈石英留一格透光缝，四边各三盏灯。
const defaults = { diameter: 9, stem: 0, tone: 0 }
export function prismPlan(options: Partial<typeof defaults> = {}) {
  const p = { ...defaults, ...options }
  const r = limit((p.diameter - 1) / 2, 4, 14),
    stem = limit(p.stem, 0, 12)
  const edge = Math.round(0.52 * r),
    lamps = 2 * Math.floor(edge / 2) + 1
  return { r, edge, lamps, diameter: 2 * r + 1, stem, height: 7 + stem, tone: limit(p.tone, 0, 2) }
}

function prism({ local, params: { r, edge, stem, tone } }: Sample) {
  const [x, y, z] = local.map(Math.floor).map(Math.abs)
  const a = Math.max(x, z),
    b = Math.min(x, z),
    d = Math.max(a, x + z - edge)
  if (d > r) return
  const core = Math.max(1, Math.floor(0.31 * r))
  const glass = ["lilac", "sky", "sun"][tone]
  const enamel = ["violet", "teal", "orange"][tone]
  const post = a === r && b % 2 === 0
  if (y < 3) {
    if (y === 1) return post ? "steel" : d === r ? glass : d === r - 1 || a <= core ? "lamp" : "ink"
    if (y === 2 && a <= core) return "lamp"
    return d === r && b % 2 ? "half" : "shell"
  }
  if (y === 3) {
    if (a <= core) return glass
    if (a === core + 1) return a === b ? enamel : "half"
    if (r > 5 && d === r - 2) return b === 0 ? "lamp" : enamel
    return d === r && x === z ? enamel : "ink"
  }
  if (post) {
    // 伸长灯芯时，灯冠沿四个轴由低到高起伏。
    const cap = 6 + Math.round(stem * (1 - (0.8 * b) / edge))
    if (y > cap) return
    if (y === cap) return "beacon"
    if (y === cap - 1 && stem) return enamel
    if (y > 4 && y < cap - 2) return y % 3 === 0 ? "lamp" : glass
    return "ink"
  }
  if (stem && y <= 3 + stem) {
    const tip = Math.min(core, Math.floor((4 + stem - y) / 2))
    if (a < tip || !a) return "lamp"
    if (a === tip && b < tip) return glass
  }
}
export default defineBuilding({
  namespace: "shared-metro-prism",
  name: "弦光 · 变色灯盘",
  environment: "ink",
  params: defaults,
  palette: {
    shell: { name: "石英切面", color: "#f4ebdf", java: "minecraft:smooth_quartz" },
    half: { name: "石英半砖", color: "#f3ebde", java: "minecraft:quartz_slab", shape: "slab" },
    ink: { name: "黑曜石", color: "#242134", java: "minecraft:obsidian" },
    steel: { name: "铆钉", color: "#717373", java: "minecraft:iron_block" },
    beacon: { name: "信标", color: "#79ebe4", java: "minecraft:beacon", glow: 0.8 },
    lamp: { name: "内光", color: "#cafff8", java: "minecraft:sea_lantern", glow: 0.8 },
    lilac: {
      name: "紫晶",
      color: "#9845ba",
      java: "minecraft:purple_stained_glass",
      pattern: "glass",
      opacity: 0.52,
    },
    sky: {
      name: "湖光",
      color: "#46d2cc",
      java: "minecraft:cyan_stained_glass",
      pattern: "glass",
      opacity: 0.52,
    },
    sun: {
      name: "琥珀",
      color: "#eea239",
      java: "minecraft:orange_stained_glass",
      pattern: "glass",
      opacity: 0.52,
    },
    violet: { name: "丁香紫", color: "#bb80ce", java: "minecraft:purple_concrete" },
    teal: { name: "松石", color: "#178990", java: "minecraft:cyan_concrete" },
    orange: { name: "桔黄", color: "#dc6d20", java: "minecraft:orange_concrete" },
  },
  cameras: [
    {
      id: "front",
      name: "双层环灯与灯芯",
      eye: [22, 22, 31],
      target: [0.5, 3.5, 0.5],
      ortho: 14,
      fov: 42,
      rect: [0, 0, 1, 1],
    },
  ],
  fills: { prism: { name: "双层环灯与灯芯", preview: "shell", apply: prism } },
  build({ params }) {
    const p = prismPlan(params)
    return [
      {
        id: "prism",
        kind: "box",
        fill: "prism",
        params: p,
        size: [p.diameter, p.height, p.diameter],
        center: [0.5, p.height / 2, 0.5],
      },
    ]
  },
})
