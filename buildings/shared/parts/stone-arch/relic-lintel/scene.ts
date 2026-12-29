import { defineBuilding, type Sample } from "astra-canvas"

// 黄金骷髅神殿 B21 的中央面具在 y=32..57 深达 17 格，双角饰只在 z=11..15。
// 独立门楣按两侧柱顶的承托面找正，中央与两侧垂饰向下悬出。
const defaults = { span: 37, drop: 7, tone: 0, crown: 0 }
const limit = (v: number, a: number, b: number) => Math.max(a, Math.min(b, Math.round(v)))
export function lintelPlan(options: Partial<typeof defaults> = {}) {
  const p = { ...defaults, ...options }
  const r = limit((p.span - 1) / 2, 14, 35),
    drop = limit(p.drop, 3, 16),
    tone = limit(p.tone, 0, 2)
  const shield = Math.round(r * 0.24) + 3,
    crown = limit(p.crown, 0, 1)
  return {
    span: 2 * r + 1,
    r,
    drop,
    tone,
    shield,
    crown,
    post: r - 3,
    width: 2 * r + 27,
    height: 14 + drop + 4 * crown,
    depth: 10,
  }
}

const finishes = [
  ["sun", "gilt", "jade", "sea"],
  ["copper", "bronze", "night", "lapis"],
  ["ivory", "gilt", "wine", "carmine"],
]
function lintel({ local, params: { r, drop, tone, shield, crown } }: Sample) {
  const [u, y, z] = local.map(Math.floor),
    x = Math.abs(u)
  const [edge, metal, recess, gem] = finishes[tone]
  // 两翼中央掏开一对向内回勾的角，分叉下接两串珠灯。
  if (x > r) {
    const t = Math.abs(x - r - 7),
      a = Math.abs(z)
    if (a > 2) return
    if (y >= 9) {
      if (crown) {
        const d = x - r - 7
        const row = y - 9
        if (a > 1 || d < row - 4 || d > row + 1 || row > 7) return
        return d === row - 4 || d === row + 1 ? edge : (row - d) % 2 ? metal : recess
      }
      if ((t === 4 && y <= 12) || (t === 3 && (y === 9 || y >= 12)) || (t === 2 && y === 13))
        return a <= 1 ? edge : undefined
      if (t + Math.abs(y - 10) <= 1) return a === 2 ? "glow" : metal
      if (y === 9 && t <= 2 && a <= 1) return edge
      return
    }
    if (y >= 6) {
      if (y === 8 && a <= 1) return t <= 2 ? metal : edge
      if (t <= 2) return t + Math.abs(y - 7) <= 1 ? gem : edge
      if (y === 7 && a < 2) return "wood"
      if (t < 6 && a <= 1) return edge
      return
    }
    if (t < 2 && y >= 4 + t) return a < 2 ? (y === 5 ? metal : edge) : undefined
    const d = Math.abs(t - 4),
      bottom = crown && x - r < 7 ? -Math.ceil(drop / 2) : -drop
    if (y < bottom) return
    if (y >= 2 && d <= 1)
      return a <= 1 ? (d || y === 2 ? edge : recess) : y === 4 && d === 0 ? gem : undefined
    if (y > bottom + 2 && d === 0 && a === 0) return y % 3 === 0 ? metal : "wood"
    if (y <= bottom + 2 && a + d <= 1) return y === bottom + 1 ? "glow" : metal
    return
  }
  // 逐层外挑的梁头，最前层在翅纹与凹槽间交替。
  if (x > shield) {
    if (y < 0 || y > 11) return
    const reach = y === 11 || y === 5 ? 4 : y >= 6 || y === 0 ? 3 : 2
    if (Math.abs(z) > reach) return
    if (y === 11 || y === 5 || y === 0) return edge
    if (crown && y >= 6 && Math.abs(z) === 3)
      return (x - y) % 4 === 0 ? edge : (x - y) % 4 === 1 ? gem : metal
    if (y === 1) return "wood"
    if (y <= 4) {
      const d = Math.abs(((r - x) % 6) - 3)
      return Math.abs(z) < 2 ? recess : (d === 2 && y < 4) || (y === 4 && d <= 2) ? edge : recess
    }
    if (x === r || x === shield + 1 || y === 8) return edge
    return Math.abs(z) === reach ? metal : "wood"
  }
  // 盾面、垂直镶宝和下颌分层靠前，口下空两格。
  const low = -2 + Math.max(0, x - shield + 2)
  if (y < low) return
  const reach = y >= 12 || y === 4 || y === low ? 5 : 4
  if (z > reach && !(x <= 1 && y >= 8 && y <= 11)) return
  if (crown && y >= 12) {
    const h = y - 12
    const tip = Math.round((shield * (5 - h)) / 5)
    if (x > tip || Math.abs(z) > 5 - h / 2) return
    return Math.abs(x + h - 3) <= 1 ? "glow" : tip - x < 2 ? metal : edge
  }
  if (y >= 12) return y === 13 && x >= shield - 1 ? undefined : y === 13 && x === 0 ? metal : edge
  if (y === 4 || y === low) return edge
  if (y > 4) {
    if (x === shield || (x === shield - 1 && y <= 6)) return edge
    if (x <= 1 && y >= 8) return x === 0 && y === 9 ? "glow" : x === 0 ? metal : edge
    if ((x === 2 && y >= 8) || (x === 1 && y === 7) || (x === 0 && y === 6)) return metal
    return (x + y) % 5 === 0 || x === y - 5 ? gem : recess
  }
  if (x >= shield - 1 || y === 3) return edge
  if ((x === 0 && y >= 1) || (x === shield - 2 && y >= 1)) return metal
  if (y === 1 && x >= 2) return x === shield - 3 ? "glow" : metal
  if (y === -1 && x <= 2) return edge
  return recess
}

export default defineBuilding({
  namespace: "shared-relic-lintel",
  name: "日轮 · 翼角垂楣",
  environment: "ink",
  params: defaults,
  cameras: [
    {
      id: "front",
      name: "金翼",
      eye: [38, 27, 93],
      target: [0.5, 3, 1],
      ortho: 49,
      fov: 45,
      rect: [0, 0, 1, 1],
    },
    {
      id: "long",
      name: "铜翼",
      eye: [56, 38, 104],
      target: [0.5, 1, 1],
      ortho: 62,
      fov: 45,
      rect: [0, 0, 1, 1],
    },
  ],
  palette: {
    sun: { name: "明黄描边", color: "#f9c121", java: "minecraft:yellow_concrete" },
    gilt: { name: "薄金", color: "#f2c13c", java: "minecraft:gold_block" },
    jade: { name: "海晶", color: "#275556", java: "minecraft:dark_prismarine" },
    sea: { name: "绿松", color: "#559491", java: "minecraft:prismarine_bricks" },
    wood: { name: "木托", color: "#996f49", java: "minecraft:oak_planks" },
    glow: { name: "琉璃灯芯", color: "#ecfffd", glow: 0.8, java: "minecraft:sea_lantern" },
    copper: { name: "暖铜", color: "#c97850", java: "minecraft:waxed_cut_copper" },
    bronze: { name: "青铜", color: "#5aa790", java: "minecraft:waxed_oxidized_copper" },
    night: { name: "靛色", color: "#282753", java: "minecraft:blue_terracotta" },
    lapis: { name: "青金", color: "#3d68b9", java: "minecraft:lapis_block" },
    ivory: { name: "象牙", color: "#eee8cc", java: "minecraft:smooth_sandstone" },
    wine: { name: "酱红", color: "#762e22", java: "minecraft:red_terracotta" },
    carmine: { name: "朱砂", color: "#ad3632", java: "minecraft:red_concrete" },
  },
  fills: { mask: { name: "镶宝翼角", preview: "gilt", apply: lintel } },
  build({ params }) {
    const p = lintelPlan(params)
    return [
      {
        id: "crest",
        kind: "box",
        fill: "mask",
        center: [0.5, p.height / 2 - p.drop, 2],
        size: [p.width, p.height, p.depth],
        params: p,
      },
    ]
  },
})
