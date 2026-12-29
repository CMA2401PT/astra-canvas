import { defineBuilding, type Sample } from "astra-canvas"

// 监狱风云类主城 B14。两组高柱夹暗色芯板，Y=34 起深色双枋，屋脊退到 11 格长。
// 让中间的暗板成为收进门楣的格栅。左右绞盘、导槽和拱脚保持不动。
const defaults = { span: 13, height: 17, lift: 7, tone: 0 }
const clamp = (v: number, l: number, h: number) => Math.min(h, Math.max(l, Math.round(v)))
export function grillePlan(options: Partial<typeof defaults> = {}) {
  const p = { ...defaults, ...options },
    r = clamp((p.span - 1) / 2, 4, 11),
    h = clamp(p.height, 11, 27)
  const lift = clamp(p.lift, 0, h - 1)
  return { r, h, lift, tone: +!!p.tone, width: 2 * r + 13, depth: 13, height: h + 12 }
}
function detail({ local, params: p }: Sample) {
  const [x, y, z] = local.map(Math.floor).map(Math.abs),
    { r, h, lift, tone } = p
  const wood = tone ? "oak" : "timber",
    roof = tone ? "jade" : "slate",
    wall = tone ? "chalk" : "stone"
  const rib = Math.abs(x - r - 2),
    edge = Math.min(r + 6 - x, 6 - z)
  if (!y) {
    if (edge < 1) return
    if (x >= r + 1 && x <= r + 4) return "base"
    if (x > r + 4) return
    return !z ? "groove" : "stone"
  }
  if (y > h) {
    if (y === h + 1) return edge >= 1 ? wood : undefined
    if (y === h + 2) return edge >= 2 ? (z === 4 || x === r + 4 ? "brass" : "base") : undefined
    if (y === h + 3) return edge >= 1 ? "beam" : undefined
    const slope = edge
    if (y === h + 11 && !z && x === r) return "gold"
    if (y > h + 4 + slope) return
    if (y >= h + 3 + slope) return !z ? "lead" : roof
    if (y === h + 4) return wood
    return
  }
  if (x > r + 4 || z > 5) return
  // 门栅从两条石槽里升起。齿下净空恰好 lift 格。
  if (!z && x <= r) {
    const t = y - lift
    if (t <= 0) return
    if (t % 5 === 2) return "iron"
    if (x % 2 === r % 2) return t === 1 ? "brass" : "groove"
    return
  }
  if (z === 4 || z === 5) {
    const wheel = Math.hypot(rib, y - h + 3)
    if (wheel < 0.8) return "gold"
    if (z === 4 && wheel <= 2.25) return wheel > 1.5 ? "brass" : "groove"
  }
  if (x >= r + 1) {
    if (z === 4 && rib === 0 && y < h - 5) return y % 5 === 2 ? "brass" : "chain"
    if (rib > 1 || z > 3) return
    if (y === 1 || y >= h - 1) return "base"
    if (y === 2 || y === h - 6) return x === r + 3 ? "beam" : wall
    if (x === r + 3 && !z) return y % 5 === 2 ? "brass" : wood
    if ((z === 3 && rib === 1) || (!z && x === r + 1)) return "beam"
    if (z === 3) return wood
    return wall
  }
  // 拱顶沿净跨度缩放，保留中间三格通行线。
  if (z > 3) return
  const spring = h - Math.round((Math.max(0, x - 1) ** 2 * 4) / (r - 1) ** 2)
  if (y >= spring) {
    if (y === spring && z === 3) return !x ? "gold" : "ivory"
    if (y <= spring + 1) return "ivory"
    return "base"
  }
  if (z === 1 && y >= lift + 2 && x === r - 1) return "chain"
}

export default defineBuilding({
  namespace: "shared-arc-grille",
  name: "镇垒 · 提栅闸楼",
  environment: "ink",
  params: defaults,
  normalize(params) {
    const { r, h, lift, tone } = grillePlan(params)
    return { span: 2 * r + 1, height: h, lift, tone }
  },
  palette: {
    stone: { name: "柱石", color: "#919194", java: "minecraft:stone_bricks" },
    chalk: { name: "灰白", color: "#d7ccc0", java: "minecraft:smooth_sandstone" },
    ivory: { name: "拱券", color: "#dedfdc", java: "minecraft:smooth_quartz" },
    iron: { name: "栅横梁", color: "#4b4a4e", java: "minecraft:polished_blackstone_bricks" },
    base: { name: "柱脚", color: "#656569", java: "minecraft:polished_andesite" },
    groove: { name: "铁齿", color: "#282b30", java: "minecraft:polished_blackstone" },
    chain: { name: "吊链", color: "#555153", java: "minecraft:iron_bars", shape: "fence" },
    brass: { name: "铜箍", color: "#bf7139", java: "minecraft:waxed_cut_copper" },
    gold: { name: "轴心", color: "#f3b544", java: "minecraft:gold_block" },
    beam: { name: "深枋", color: "#452e22", java: "minecraft:dark_oak_planks" },
    timber: { name: "檀木", color: "#754d32", java: "minecraft:spruce_planks" },
    oak: { name: "金橡", color: "#cc975a", java: "minecraft:oak_planks" },
    slate: { name: "青瓦", color: "#484b55", java: "minecraft:deepslate_tiles" },
    jade: { name: "青釉", color: "#487c74", java: "minecraft:dark_prismarine" },
    lead: { name: "包脊", color: "#5e6367", java: "minecraft:polished_deepslate" },
  },
  fills: { detail: { name: "石拱、绞轮与悬栅", preview: "stone", apply: detail } },
  build({ params }) {
    const p = grillePlan(params)
    return [
      {
        id: "portal",
        kind: "box",
        fill: "detail",
        size: [p.width, p.height, p.depth],
        center: [0.5, p.height / 2, 0.5],
        params: p,
      },
    ]
  },
})
