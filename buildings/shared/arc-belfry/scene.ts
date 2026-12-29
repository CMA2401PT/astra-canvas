import { defineBuilding, type Sample } from "astra-canvas"

// 普拉瓦尼亚 B7。第一座角亭围绕 (21,20)，四柱之外用栅栏加细线脚。
// Y=26、27、28 的红砖半砖依次收为 21、13、5 块。
const defaults = { radius: 5, height: 11, tone: 0 }
export function belfryPlan(options: Partial<typeof defaults> = {}) {
  const p = { ...defaults, ...options }
  const r = Math.max(4, Math.min(8, Math.round(p.radius)))
  const h = Math.max(r + 5, Math.min(19, Math.round(p.height)))
  return {
    r,
    h,
    bell: r - 2,
    lip: h - r - 2,
    tone: +!!p.tone,
    width: r * 2 + 1,
    depth: r * 2 + 1,
    height: h + r + 4,
  }
}
function detail({ local, params: p }: Sample) {
  const [x, y, z] = local.map(Math.floor).map(Math.abs),
    { r, h, bell, lip, tone } = p
  const a = Math.max(x, z),
    b = Math.min(x, z),
    d = Math.hypot(x, z),
    column = r - 1
  const stone = tone ? "quartz" : "sand",
    molding = tone ? "carve" : "lotus"
  if (y <= 1) {
    if (!y) return a === r ? molding : stone
    if (a === r) return b < r ? "ledge" : undefined
    if (b >= r - 2) return molding
    if (a === column) return stone
    return
  }
  if (y < h) {
    if (a === column && b === column) return y === h - 1 ? molding : stone
    if (a === column && b === column - 1) return y >= h - 2 ? stone : "rail"
    if (y === h - 1 && b >= column - 2 && a === column) return stone
    if (y === h - 1 && a === r && b === column) return molding
    // 钟口敞开。以钟轭悬挂，钟舌稍稍探出口沿。
    const t = y - lip
    if (y === h - 1 && !z && x < column) return "oak"
    if (a === 0 && t >= -1) return t === -1 ? "gold" : "iron"
    if (t < 0 || d > bell + 0.3) return
    if (t === 0) return d >= bell - 1 ? "brass" : undefined
    const radial = bell - 1 - Math.floor((t - 1) * 0.45)
    if (t === r) return d <= Math.max(1, radial) ? "gold" : undefined
    if (d <= radial + 0.35 && d >= radial - 1)
      return t === r - 1 || t === 2 ? "brass" : tone ? "gold" : "bronze"
    return
  }
  if (y === h) return a < r ? "oak" : b === column ? "ledge" : undefined
  if (y === h + 1) return a === r ? "ledge" : molding
  const reach = r - Math.max(a, Math.ceil((x + z) * 0.7))
  const k = y - h - 2
  if (k === r + 1 && !a) return "gold"
  if (k > reach) return
  if (k === reach && a && b === 0) return tone ? "jadeHalf" : "brickHalf"
  return tone ? "jade" : "brick"
}

export default defineBuilding({
  namespace: "shared-arc-belfry",
  name: "朝祷 · 露钟亭",
  environment: "ink",
  params: defaults,
  palette: {
    sand: { name: "砂柱", color: "#e3d4a6", java: "minecraft:smooth_sandstone" },
    lotus: { name: "莲座", color: "#c8ae7f", java: "minecraft:chiseled_sandstone" },
    quartz: { name: "石英槽柱", color: "#eff0e7", java: "minecraft:quartz_pillar[axis=y]" },
    carve: { name: "石英花板", color: "#d9d5cc", java: "minecraft:chiseled_quartz_block" },
    ledge: { name: "椴木托", color: "#e3c388", java: "minecraft:birch_slab[type=bottom]", shape: "slab" },
    rail: { name: "栅条", color: "#a78158", java: "minecraft:oak_fence", shape: "fence" },
    oak: { name: "深木钟轭", color: "#633b26", java: "minecraft:dark_oak_planks" },
    iron: { name: "铸铁", color: "#544444", java: "minecraft:polished_blackstone" },
    gold: { name: "金饰", color: "#f0bc40", java: "minecraft:gold_block" },
    brass: { name: "红铜", color: "#bf7248", java: "minecraft:waxed_cut_copper" },
    bronze: { name: "钟铜", color: "#477861", java: "minecraft:waxed_weathered_copper" },
    jade: { name: "绿瓦", color: "#4a957e", java: "minecraft:dark_prismarine" },
    jadeHalf: {
      name: "青瓦边",
      color: "#428268",
      java: "minecraft:dark_prismarine_slab[type=bottom]",
      shape: "slab",
    },
    brick: { name: "红砖", color: "#a15841", java: "minecraft:bricks" },
    brickHalf: { name: "红瓦边", color: "#b9695b", java: "minecraft:brick_slab[type=bottom]", shape: "slab" },
  },
  fills: { detail: { name: "透空石柱、钟轭与阶瓦", preview: "sand", apply: detail } },
  build({ params }) {
    const p = belfryPlan(params)
    return [
      {
        id: "bell",
        kind: "box",
        fill: "detail",
        size: [p.width, p.height, p.depth],
        center: [0.5, p.height / 2, 0.5],
        params: p,
      },
    ]
  },
})
