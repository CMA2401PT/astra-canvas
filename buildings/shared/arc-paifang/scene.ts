import { defineBuilding, type Sample } from "astra-canvas"

// 回程桥 B23 沿 Z 立四根柱，柱心间距 25、40、25。这里将通行方向转到 +Z。
const defaults = { span: 20, side: 13, height: 23, tone: 0 }
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Math.round(n)))
export function paifangPlan(options: Partial<typeof defaults> = {}) {
  const p = { ...defaults, ...options },
    a = clamp(p.span / 2, 7, 17),
    b = a + clamp(p.side, 9, 19),
    h = clamp(p.height, 16, 35)
  return {
    a,
    b,
    h,
    wing: Math.round(h * 0.68),
    tone: +!!p.tone,
    width: 2 * b + 13,
    height: h + 20,
    depth: 13,
  }
}

function detail({ local, params: p }: Sample) {
  const [x, y, z] = local.map(Math.floor).map(Math.abs)
  const { a, b, h, wing, tone } = p
  const post = Math.min(Math.abs(x - a), Math.abs(x - b)),
    middle = x <= a
  const paint = tone ? "jade" : "cinnabar",
    trim = tone ? "navy" : "oxide",
    tile = tone ? "patina" : "amber"
  const lintel = middle ? h : wing
  if (!y) {
    if (post <= 2 && z <= 4) return "stone"
    if (z <= 3 && x <= b + 2) return z === 3 ? "edge" : "paving"
    return
  }
  if (y <= 4 && post <= 2 && z <= 3) {
    if (y === 1) return "stone"
    if (y === 4) return "edge"
    if (post === 2 && z === 3) return "edge"
    return z === 3 && post === 0 ? "relief" : trim
  }
  if (y <= h + 6) {
    if (post <= 1 && z <= 2) {
      if (y === 5 || y === lintel - 1 || y === h + 4) return trim
      if (z === 2 && !post) return x === a && y % 3 !== 1 ? "light" : "ivory"
      return paint
    }
    if (x > b + 1) return
    if (y < lintel - 2) return
    if (y < lintel) {
      const d = middle ? a - x : Math.min(x - a, b - x)
      if (d <= 4 + y - lintel && z <= 1) return y === lintel - 2 ? trim : paint
      return
    }
    if (y <= lintel + 2 && z <= 1) {
      if (!z) return paint
      const scroll = Math.abs((x % 6) - 3)
      if (y - lintel === Math.min(scroll, 2)) return middle ? "edge" : "gold"
      return "ivory"
    }
    if (y === lintel + 3 && z <= 2) return trim
    if (y < h - 3) return
    // 侧门额枋之上用镂空短柱托檐。中门保留一条发光的格栅。
    if (y === h + 2 && z === 2) return x % 4 ? "gold" : "light"
    if (y === h - 3 && z <= 2) return "ivory"
    if (y === h - 2 && z <= 3) return paint
    if (y === h + 5 && z <= 2) return middle && x % 3 !== 1 ? "light" : "ivory"
    if (y === h + 6 && z <= 3) return trim
    if (z <= 1 && x % 4 <= 1) return paint
    return
  }
  // 下檐四角起翘，中央再架一道窄脊。挑出檐头的半砖一直排到屋角。
  const e = b + 6 - x,
    w = a + 2 - x
  const rise = Math.floor((6 - z) / 2)
  const roof = h + 8 + rise + Math.max(0, 2 - e)
  if (y <= roof && y >= roof - 1) {
    if (!z || !e) return "gold"
    if (y === roof && z === 6) return tone ? "patinaHalf" : "amberHalf"
    if (y === roof - 1 && z >= 5) return x % 2 ? trim : "beam"
    return tile
  }
  if (!z && y === roof + 1) return "gold"
  if (y === h + 7 && x <= b + 2 && z <= 4) return x % 3 ? paint : "beam"
  if (w < 0 || z > 4) return
  const cap = h + 16 - Math.floor((z + 1) / 2) + Math.max(0, 2 - w)
  if (!z && y === cap + 1) return "gold"
  if (y <= cap && y >= cap - 1) return !z || !w ? "gold" : tile
  if (y < cap && z <= 3 && w >= 1) {
    if (y === h + 12 && z === 3) return x % 3 === 0 ? "light" : "beam"
    if (y === h + 13) return paint
    return trim
  }
}

export default defineBuilding({
  namespace: "shared-arc-paifang",
  name: "照关 · 三门重脊牌楼",
  environment: "ink",
  params: defaults,
  palette: {
    cinnabar: { name: "丹朱", color: "#b84532", java: "minecraft:red_terracotta" },
    oxide: { name: "丹楹", color: "#792128", java: "minecraft:red_nether_bricks" },
    jade: { name: "青釉", color: "#348477", java: "minecraft:waxed_oxidized_cut_copper" },
    navy: { name: "墨青", color: "#234245", java: "minecraft:dark_prismarine" },
    ivory: { name: "素练", color: "#f9f3dd", java: "minecraft:smooth_quartz" },
    gold: { name: "金线", color: "#ebb65e", java: "minecraft:yellow_terracotta" },
    light: { name: "宫灯", color: "#f5db9f", java: "minecraft:ochre_froglight", glow: 0.6 },
    stone: { name: "柱础", color: "#676e74", java: "minecraft:polished_andesite" },
    paving: { name: "方砖", color: "#b0b2b0", java: "minecraft:smooth_stone" },
    edge: { name: "雕石", color: "#797873", java: "minecraft:stone_bricks" },
    relief: { name: "须弥座", color: "#b9aea0", java: "minecraft:chiseled_stone_bricks" },
    beam: { name: "檐枋", color: "#805034", java: "minecraft:spruce_planks" },
    amber: { name: "琥珀瓦", color: "#cf923a", java: "minecraft:bamboo_planks" },
    amberHalf: {
      name: "琥珀滴水",
      color: "#d4ae65",
      java: "minecraft:bamboo_slab[type=bottom]",
      shape: "slab",
    },
    patina: { name: "青琉璃", color: "#55aca6", java: "minecraft:prismarine_bricks" },
    patinaHalf: {
      name: "青滴水",
      color: "#6db4b0",
      java: "minecraft:prismarine_brick_slab[type=bottom]",
      shape: "slab",
    },
  },
  fills: { detail: { name: "朱柱、云纹额枋与重脊", preview: "cinnabar", apply: detail } },
  build({ params }) {
    const p = paifangPlan(params)
    return [
      {
        id: "paifang",
        kind: "box",
        fill: "detail",
        size: [p.width, p.height, p.depth],
        center: [0.5, p.height / 2, 0.5],
        params: p,
      },
    ]
  },
})
