import { defineBuilding, type Sample } from "astra-canvas"

const limit = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.round(v)))

// JG185 B1。左翼缘 x 随 y 从 7 收到 1 再放到 13。青蓝色的骨线分开暖色翼膜。
// 架在门楼中央的底座上，沿 X 展开两翼。正面略厚，翼尖向后收。
const defaults = { reach: 27, lift: 17, fingers: 4, tone: 0 }
export function wingsPlan(options: Partial<typeof defaults> = {}) {
  const p = { ...defaults, ...options },
    reach = limit(p.reach, 14, 40)
  const lift = limit(p.lift, 7, 25),
    fingers = limit(p.fingers, 3, 6)
  const shoulder = Math.round(0.42 * reach),
    crest = 3 + lift
  const jewel = limit(lift * 0.32, 3, 6),
    base = jewel + 3
  return {
    reach,
    lift,
    fingers,
    shoulder,
    crest,
    jewel,
    base,
    width: 2 * reach + 1,
    depth: 11,
    height: crest + 5,
    tone: limit(p.tone, 0, 2),
  }
}

const scales = [
  ["lapis", "sky", "ice", "red", "rose"],
  ["umber", "gold", "sun", "lilac", "iris"],
  ["pine", "mint", "jade", "ivory", "blue"],
]

function wings({ local, params: { lift, reach, fingers, shoulder, crest, jewel, base, tone } }: Sample) {
  const [u, y, z] = local.map(Math.floor),
    x = Math.abs(u),
    a = Math.abs(z)
  const [dark, rib, glint, warm, shadow] = scales[tone]
  if (y <= 2 && x <= base - y && a <= 5 - y) return y === 1 ? rib : a === 5 - y ? "rim" : dark
  const radius = Math.abs(y - base) + x
  if (radius <= jewel + 2 && a <= 4) {
    if (radius >= jewel + 1) return a === 4 ? rib : dark
    if (a <= 3) return radius === jewel ? glint : radius === jewel - 1 ? dark : !x ? "lamp" : warm
    if (Math.abs(y - base) + 2 * x < jewel - 1) return glint
    return
  }
  if (y > crest) {
    const t = y - crest
    if (x >= shoulder - t && x <= shoulder + 2 - t && a <= (t <= 2 ? 1 : 0)) return t < 3 ? rib : glint
    return
  }
  if (y < 3 || x < 2) return
  const h = (y - 3) / lift
  const left = 2 + (shoulder - 2) * (1 - Math.cos((h * Math.PI) / 2)) - h
  const right = reach - (reach - shoulder) * h ** 2.2 + h
  if (x < Math.round(left) || x > Math.round(right)) return
  // 各翼指按所在高度的两条弧边重新分配，间隙处把膜口往肩部提。
  const span = Math.max(1, right - left)
  const q = Math.max(0, Math.min(1, (x - left) / span))
  const edge = (x - 2) / (reach - 2)
  const wave = Math.abs(Math.sin(Math.PI * edge * fingers))
  const vein = (Math.abs(q * fingers - Math.round(q * fingers)) * span) / fingers
  const outer = Math.min(x - left, right - x)
  const tip = Math.round(lift * (0.08 * (1 - edge) + 0.19 * wave))
  // 低而长的翼梢会在相邻层横移数格，轮廓内多留一格搭接。
  const shoulderStep = 1.5 + Math.max(0, reach / lift - 2)
  if (y < 3 + tip && outer > shoulderStep) return
  const bend = Math.round(1.5 * Math.sin(h * Math.PI) - 2 * (x / reach) ** 2)
  const delta = z - bend
  if (outer < 0.85 || vein < 0.55) {
    if (Math.abs(delta) > 2) return
    if (outer < 0.6 || y === 3 + tip) return delta === 2 ? glint : rib
    return delta === 2 ? dark : rib
  }
  if (Math.abs(delta) > 1) return
  if (y <= 3 + tip) return rib
  return vein < 1.3 || delta === 0 ? shadow : warm
}
export default defineBuilding({
  namespace: "shared-metro-wings",
  name: "浸蓝 · 蝠翼门冠",
  environment: "ink",
  params: defaults,
  palette: {
    lapis: { name: "深蓝", color: "#2e487e", java: "minecraft:lapis_block" },
    sky: { name: "蓝羽", color: "#36a1d8", java: "minecraft:light_blue_concrete" },
    ice: { name: "冰蓝", color: "#65eaff", java: "minecraft:diamond_block" },
    red: { name: "红膜", color: "#a13c32", java: "minecraft:red_terracotta" },
    rose: { name: "薄紫", color: "#975778", java: "minecraft:magenta_terracotta" },
    umber: { name: "金褐", color: "#8f5834", java: "minecraft:brown_terracotta" },
    gold: { name: "金翼", color: "#e6b119", java: "minecraft:yellow_concrete" },
    sun: { name: "明金", color: "#f9da4b", java: "minecraft:gold_block" },
    lilac: { name: "紫绸", color: "#a040b4", java: "minecraft:magenta_concrete" },
    iris: { name: "紫影", color: "#543376", java: "minecraft:purple_terracotta" },
    pine: { name: "松绿", color: "#296661", java: "minecraft:dark_prismarine" },
    mint: { name: "玉色", color: "#509e8e", java: "minecraft:waxed_oxidized_copper" },
    jade: { name: "绿玉", color: "#70ed87", java: "minecraft:emerald_block" },
    ivory: { name: "象牙", color: "#e9e9db", java: "minecraft:smooth_quartz" },
    blue: { name: "浅蓝", color: "#95adb0", java: "minecraft:prismarine_bricks" },
    rim: { name: "银托", color: "#bbbbbb", java: "minecraft:polished_diorite" },
    lamp: { name: "明珠", color: "#dbfff5", java: "minecraft:sea_lantern", glow: 0.8 },
  },
  cameras: [
    {
      id: "front",
      name: "蝠翼与悬珠",
      eye: [18, 24, 72],
      target: [0.5, 11, 0.5],
      ortho: 47,
      fov: 42,
      rect: [0, 0, 1, 1],
    },
  ],
  fills: { wings: { name: "蝠翼与悬珠", preview: "lapis", apply: wings } },
  build({ params }) {
    const p = wingsPlan(params)
    return [
      {
        id: "crest",
        kind: "box",
        fill: "wings",
        params: p,
        size: [p.width, p.height, p.depth],
        center: [0.5, p.height / 2, 0.5],
      },
    ]
  },
})
