import { defineBuilding, type Sample } from "astra-canvas"

// 地狱之塔 B12。Y=0 的黑石供台和 Y=4 的晶尖间隔三格，晶腰在 Y=31。
// 缩成室内供灯，用无色玻璃接起灯座。两端轻轻错轴，避免侧面变成规则的直线。
const defaults = { radius: 6, height: 23, tone: 0 }
export function crystalPlan(options: Partial<typeof defaults> = {}) {
  const p = { ...defaults, ...options }
  const r = Math.min(12, Math.max(3, Math.round(p.radius)))
  const h = Math.min(48, Math.max(2 * r + 4, Math.round(p.height)))
  return {
    r,
    h,
    waist: Math.floor(h * 0.48),
    tone: +!!p.tone,
    height: h + 5,
    width: 2 * r + 5,
    depth: 2 * r + 5,
  }
}

function detail({ local, params: p }: Sample) {
  const [u, y, v] = local.map(Math.floor),
    { r, h, waist, tone } = p
  const x = Math.abs(u),
    z = Math.abs(v),
    a = Math.max(x, z),
    b = Math.min(x, z)
  const rim = Math.max(a, (a + b) * 0.72),
    clip = Math.floor(0.65 * r)
  const lit = tone ? "moon" : "sun",
    glass = tone ? "ice" : "ruby"
  if (y < 3) {
    if (rim > r + 2) return
    if (!y) return rim > r + 1 ? "slate" : "basalt"
    if (y === 1) return rim > r + 1 ? (!b ? "gold" : "rim") : a === b ? "gold" : "slate"
    if (a <= 1) return lit
    if (a === b && a === clip) return "gold"
    if (rim >= r && rim <= r + 1) return b === 0 ? "gold" : "rim"
    return
  }
  // 四角弯爪围住下尖，爪端各托一盏小灯。
  if (y <= r + 4) {
    const inset = Math.max(0, y - r - 1)
    if (a === clip + 1 && b === clip && y < r + 1) return "rim"
    if (a === clip && b === clip) {
      if (y === r + 4) return "gold"
      if (y === r + 3) return lit
      return y === 3 || y === r + 2 ? "gold" : "basalt"
    }
    if (inset === 1 && a === clip && b === clip - 1) return "gold"
  }
  if (y <= 4) return !a ? "airglass" : undefined
  const k = y - 5,
    t = k <= waist ? k / waist : (h - 1 - k) / (h - 1 - waist)
  const drift = (k / (h - 1) - 0.5) * r * 0.27
  const dx = Math.abs(u - drift),
    dz = Math.abs(v + drift)
  const reach = Math.max(dx, dz, 0.72 * (dx + dz))
  const shell = r * (0.93 * t + 0.07 * t * t) + 0.7
  if (reach > shell && a) return
  if (reach > shell - 1) return glass
  const vein = Math.min(dx, dz) + Math.abs(k - waist) * 0.6
  if (reach < shell * 0.3 || vein <= Math.max(0.8, r * 0.16)) return lit
  if (vein <= 0.45 * r) return glass
  if (Math.abs(dx - dz) < 0.7 || Math.abs(k - waist) <= 1) return tone ? "azure" : "flare"
  return tone ? "abyss" : "ember"
}

export default defineBuilding({
  namespace: "shared-arc-crystal",
  name: "焰核 · 棱晶供灯",
  environment: "ink",
  params: defaults,
  palette: {
    basalt: { name: "黑石", color: "#241e2a", java: "minecraft:polished_blackstone_bricks" },
    slate: { name: "黑曜", color: "#343044", java: "minecraft:deepslate_tiles" },
    rim: { name: "浮雕", color: "#48404e", java: "minecraft:chiseled_polished_blackstone" },
    gold: { name: "黄铜", color: "#e3b453", java: "minecraft:gold_block" },
    airglass: { name: "透明支柱", color: "#eef5ff", java: "minecraft:glass", pattern: "glass", opacity: 0.2 },
    ruby: {
      name: "红晶",
      color: "#b82031",
      java: "minecraft:red_stained_glass",
      pattern: "glass",
      opacity: 0.65,
    },
    ice: {
      name: "冰晶",
      color: "#2ccee4",
      java: "minecraft:cyan_stained_glass",
      pattern: "glass",
      opacity: 0.65,
    },
    ember: { name: "深绯", color: "#6e142f", java: "minecraft:crimson_hyphae" },
    flare: { name: "火纹", color: "#c02630", java: "minecraft:nether_wart_block" },
    abyss: { name: "深海", color: "#11444d", java: "minecraft:dark_prismarine" },
    azure: { name: "浅海", color: "#40abae", java: "minecraft:prismarine_bricks" },
    sun: { name: "日芯", color: "#fdb668", java: "minecraft:shroomlight", glow: 0.8 },
    moon: { name: "月芯", color: "#ccfcff", java: "minecraft:sea_lantern", glow: 0.8 },
  },
  fills: { detail: { name: "切面晶体与四角灯爪", preview: "basalt", apply: detail } },
  build({ params }) {
    const p = crystalPlan(params)
    return [
      {
        id: "votive",
        kind: "box",
        fill: "detail",
        size: [p.width, p.height, p.depth],
        center: [0.5, p.height / 2, 0.5],
        params: p,
      },
    ]
  },
})
