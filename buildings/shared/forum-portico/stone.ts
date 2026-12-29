import type { Palette } from "astra-canvas"

// 两件建筑共用石、瓦、嵌线的材质角色。tone 只换颜色，不动体量或开口。
export const stone: Palette = {
  wall: { name: "砂岩", color: "#d4bf90", java: "minecraft:sandstone" },
  cut: { name: "细砂岩", color: "#ddcd9e", java: "minecraft:smooth_sandstone" },
  bevel: { name: "雕石", color: "#ccb888", java: "minecraft:chiseled_sandstone" },
  cream: { name: "石灰白", color: "#f8e4bc", java: "minecraft:bone_block[axis=y]" },
  fluted: { name: "石英槽柱", color: "#e7e6e2", java: "minecraft:quartz_pillar[axis=y]" },
  chalk: { name: "白大理石", color: "#edeae1", java: "minecraft:smooth_quartz" },
  relief: { name: "浮雕", color: "#cac5bf", java: "minecraft:chiseled_quartz_block" },
  pearl: { name: "亮面大理石", color: "#ffffff", java: "minecraft:quartz_block" },
  band: { name: "褐边", color: "#774238", java: "minecraft:mud_bricks" },
  brick: { name: "红瓦", color: "#b15c48", java: "minecraft:bricks" },
  brickHalf: { name: "半叠红瓦", color: "#c37967", shape: "slab", java: "minecraft:brick_slab[type=bottom]" },
  red: { name: "陶脊", color: "#c0775f", java: "minecraft:terracotta" },
  verdigris: { name: "绿铜瓦", color: "#499482", java: "minecraft:waxed_oxidized_cut_copper" },
  verdigrisHalf: {
    name: "半叠绿铜瓦",
    color: "#65a697",
    shape: "slab",
    java: "minecraft:waxed_oxidized_cut_copper_slab[type=bottom]",
  },
  teal: { name: "铜脊", color: "#235a54", java: "minecraft:dark_prismarine" },
  ocean: { name: "碧石", color: "#51a09c", java: "minecraft:prismarine" },
  iris: { name: "蓝陶", color: "#636685", java: "minecraft:light_blue_terracotta" },
  honey: { name: "鎏金", color: "#eab841", java: "minecraft:gold_block" },
  gold: { name: "赭石", color: "#d19e48", java: "minecraft:cut_sandstone" },
  wood: { name: "榫木", color: "#785137", java: "minecraft:spruce_planks" },
  beam: { name: "梁头", color: "#4b3123", java: "minecraft:dark_oak_planks" },
  glass: {
    name: "透光琉璃",
    color: "#62ccee",
    pattern: "glass",
    opacity: 0.58,
    java: "minecraft:light_blue_stained_glass",
  },
  light: { name: "日光石", color: "#ffcc63", glow: 0.64, java: "minecraft:ochre_froglight" },
  rail: { name: "铜窗格", color: "#826950", shape: "fence", java: "minecraft:iron_bars" },
}
const cold: Record<string, string> = {
  wall: "fluted",
  cut: "chalk",
  bevel: "relief",
  cream: "pearl",
  brick: "verdigris",
  brickHalf: "verdigrisHalf",
  red: "teal",
  band: "beam",
  ocean: "gold",
  iris: "teal",
}
export function finish(tone: number, key: string | undefined) {
  return tone && key ? (cold[key] ?? key) : key
}
export function clamp(v: number, lo: number, hi: number) {
  return Math.min(hi, Math.max(lo, Math.round(v)))
}
