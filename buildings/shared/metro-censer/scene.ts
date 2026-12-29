import { defineBuilding, type Sample } from "astra-canvas"

const limit = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.round(v)))

// MON185 B1。长链在上升八十格时向一侧偏了十三格，黑灰间点出白色高光。
// 把同样的斜垂感用于吊炉，顶面是 y=0。四根链按炉口半径逐段向外张开。
const defaults = { radius: 6, links: 3, tone: 0 }
export function censerPlan(options: Partial<typeof defaults> = {}) {
  const p = { ...defaults, ...options },
    r = limit(p.radius, 4, 10),
    links = limit(p.links, 2, 7)
  const collar = 2 + 5 * links,
    chamber = r + 4
  return {
    r,
    links,
    collar,
    chamber,
    width: 2 * r + 3,
    height: collar + chamber + 7,
    tone: limit(p.tone, 0, 2),
  }
}
const fire = [
  ["ember", "flame", "sun", "gold"],
  ["ice", "sky", "sea", "steel"],
  ["grape", "lilac", "pearl", "rose"],
]

function brazier({ local, params: { r, links, collar, chamber, tone } }: Sample) {
  const [u, y, v] = local.map(Math.floor),
    x = Math.abs(u),
    z = Math.abs(v)
  const a = Math.max(x, z),
    b = Math.min(x, z),
    d = Math.hypot(x, z)
  const [low, mid, light, band] = fire[tone]
  const depth = -1 - y
  if (depth < 2) {
    if (d > 3.3) return
    return depth === 0 ? "metal" : a === 3 ? band : "coal"
  }
  if (depth < collar) {
    if (b > 1) return
    const i = Math.floor((depth - 2) / 5),
      t = (depth - 2) % 5
    const center = (k: number) => 2 + Math.round(((r - 3) * k) / (links - 1))
    // 相邻环在径向与切向间轮换。调节下垂长度时，交接处保留水平搭扣。
    const k = center(i)
    if (!t && i > 0 && !b && a >= center(i - 1) && a <= k) return "steel"
    if (i % 2 ? b !== 0 : a !== k) return
    const offset = i % 2 ? Math.abs(a - k) : b
    if (offset > 1 || (!offset && t > 0 && t < 4)) return
    return t === 1 ? "metal" : "link"
  }
  const h = depth - collar
  const rib = Math.min(b, (a - b) * 0.71)
  if (h <= 1 || h === chamber) {
    if (d > r + 0.45) return
    if (h === 1 && d < r - 1) return "coal"
    if (d < r - 1) return "metal"
    return h === 1 || rib < 0.8 ? band : "link"
  }
  if (h < chamber) {
    const rise = (h - 1) / (chamber - 1)
    const rim = r + Math.sin(Math.PI * rise)
    const lip = h === 2 || h === chamber - 1
    const pillar = a === b && a === Math.floor((r + 0.45) / Math.SQRT2)
    if (pillar || (Math.abs(d - rim) <= 0.8 && (b === 0 || (lip && rib < 0.8)))) return lip ? band : "coal"
    // 交错的明暗色带围成火舌，中心使用实心发光方块。
    const wave = 0.5 + 0.5 * Math.cos(5 * Math.atan2(u, v) + 3 * rise)
    const edge = (r - 1) * Math.sqrt(rise) * (0.62 + wave * 0.38)
    if (d <= edge) {
      if (d < edge * 0.65 || h === chamber - 1 || (rise > 0.35 && wave > 0.84)) return light
      if (d < edge - 0.66 || rise > 0.6) return mid
      return low
    }
    if (d < r - 1.4 && h === chamber - 1) return mid
    return
  }
  const t = h - chamber
  if (t <= 3 && d <= (r * (4 - t)) / 4) return t === 2 ? band : "metal"
  if (t === 4 && a <= 1) return band
  if (!a) return t === 5 ? light : "link"
}
export default defineBuilding({
  namespace: "shared-metro-censer",
  name: "炽链 · 悬火炉",
  environment: "ink",
  params: defaults,
  palette: {
    ember: { name: "赤焰", color: "#b52319", java: "minecraft:red_concrete" },
    flame: { name: "明火", color: "#ed722a", java: "minecraft:orange_concrete" },
    sun: { name: "炽芯", color: "#fff2a7", java: "minecraft:ochre_froglight", glow: 0.8 },
    gold: { name: "金箍", color: "#ecaa26", java: "minecraft:gold_block" },
    ice: { name: "冰焰", color: "#0c8092", java: "minecraft:cyan_concrete" },
    sky: { name: "浅冰", color: "#339ee0", java: "minecraft:light_blue_concrete" },
    sea: { name: "冰芯", color: "#cafeff", java: "minecraft:sea_lantern", glow: 0.8 },
    steel: { name: "银链", color: "#c4ccd2", java: "minecraft:iron_block" },
    grape: { name: "葡萄紫", color: "#593d74", java: "minecraft:purple_terracotta" },
    lilac: { name: "紫焰", color: "#b040af", java: "minecraft:magenta_concrete" },
    pearl: { name: "珠芯", color: "#fff3f8", java: "minecraft:pearlescent_froglight", glow: 0.8 },
    rose: { name: "赤铜", color: "#b76947", java: "minecraft:waxed_cut_copper" },
    metal: { name: "灰铁", color: "#717375", java: "minecraft:polished_andesite" },
    coal: { name: "玄铁", color: "#28262f", java: "minecraft:polished_blackstone" },
    link: { name: "铁链", color: "#44434d", java: "minecraft:deepslate_tiles" },
  },
  cameras: [
    {
      id: "front",
      name: "链环与炉膛",
      eye: [46, -9, 72],
      target: [0.5, -16, 0.5],
      ortho: 40,
      fov: 42,
      rect: [0, 0, 1, 1],
    },
  ],
  fills: { brazier: { name: "链环与炉膛", preview: "ember", apply: brazier } },
  build({ params }) {
    const p = censerPlan(params)
    return [
      {
        id: "chain",
        kind: "box",
        fill: "brazier",
        params: p,
        size: [p.width, p.height, p.width],
        center: [0.5, -p.height / 2, 0.5],
      },
    ]
  },
})
