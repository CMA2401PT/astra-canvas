import { defineBuilding, seedFor, type Sample } from "astra-canvas"

const limit = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.round(v)))

// 辐射区：废城 B7。x=22、z=20 是塔轴，13 格宽的红砖塔肩上收成灰色尖顶。
// 由底板向上接梯井，底层两端都可通行，也能从屋面顶上接入。
const defaults = { width: 15, stages: 4, spire: 11, growth: 50, tone: 0 }
export function spirePlan(options: Partial<typeof defaults> = {}) {
  const p = { ...defaults, ...options }
  const r = limit((p.width - 1) / 2, 7, 12),
    stages = limit(p.stages, 1, 5),
    spire = limit(p.spire, 3, 15)
  const deck = stages * 7,
    cornice = deck + Math.max(9, r + 1),
    peak = cornice + Math.round(1.6 * (r - 2))
  return {
    r,
    stages,
    spire,
    deck,
    cornice,
    peak,
    width: 2 * r + 1,
    height: peak + spire + 1,
    ladderX: 3 - r,
    growth: limit(p.growth, 0, 100),
    tone: +!!p.tone,
  }
}

function belfry({ local, params: p, seed }: Sample) {
  const [u, y, v] = local.map(Math.floor)
  const x = Math.abs(u),
    z = Math.abs(v),
    a = Math.max(x, z),
    b = Math.min(x, z)
  const { r, deck, peak, cornice, tone } = p
  const w = r - 1,
    loft = r - 2
  const wall = tone ? "limestone" : "brick",
    frame = tone ? "quartz" : "shade",
    tile = tone ? "copper" : "slate"
  if (y <= deck) {
    if (u === p.ladderX) {
      if (v === -1) return "shaft"
      if (!v && y) return "ladder"
    }
    const h = y % 7
    if (!h) {
      if (a === r) return y === deck || !y ? "trim" : b === w ? "edge" : "sill"
      return a >= w - 1 ? "stone" : b === 0 ? "shaft" : "floor"
    }
    if (a < w) return
    const door = y <= 5 && z === a && x <= 2
    if (door && x <= 1 && y <= 4) return
    if (a === r) {
      if (b >= w - 1) return h === 1 || h === 6 ? "edge" : a === b ? frame : wall
      if (door) return !x ? "lamp" : undefined
      // 同一垂线共享长度，左右有一格相关的分叉。每丛直接贴在砖墙或檐口。
      const s = 7 * (1 + Math.floor(y / 7))
      const t = x > z ? v : u,
        face = x > z ? u : 2 * v
      const n = seedFor(seed, face + "/" + s + "/" + Math.floor(t / 2))
      const size = Math.round((((n % 11) + (t % 2 ? 1 : -1)) * p.growth) / 100)
      if (s - y <= size) return (n + y) % 7 === 0 ? "bloom" : (n + y) % 3 === 0 ? "moss" : "leaf"
      if (h === 1 && b > 0 && b < w - 1) return "sill"
      return
    }
    if (door) return frame
    if (!b || b >= w - 1) return frame
    const q = Math.abs(b - Math.floor(w / 2))
    const arch = Math.max(1, Math.floor(w / 4)) - Math.max(0, h - 4)
    if (h >= 2 && q <= arch) return q === 0 && h < 5 ? "mullion" : "glass"
    if (h >= 4 && q === arch + 1) return "trim"
    return wall
  }
  if (y < cornice) {
    const h = y - deck,
      clearance = cornice - y
    if (h === 1 && a === w) return b === w ? "stone" : "rail"
    if (a === loft) {
      if (b >= loft - 1) return h === 1 || clearance === 1 ? "trim" : wall
      if (clearance <= 3 && b >= loft + clearance - 5) return "edge"
    }
    // 悬钟下留出观察平台，金属唇口和钟舌从四座拱窗都可见。
    if (clearance === 1 && !a) return "rod"
    if (h === 3 && !a) return "dark"
    if (h >= 4 && clearance >= 2) {
      const mouth = Math.round(loft * 0.48)
      const radius = h === 4 ? mouth : clearance === 2 ? 1 : mouth - 1
      if (Math.round(Math.hypot(x, z)) <= radius) return h === 4 || clearance === 2 ? "gold" : "bronze"
    }
    return
  }
  if (!a && y > peak) return y === peak + 1 ? "trim" : y > peak + p.spire * 0.6 ? "rod" : "finial"
  if (y === cornice && a <= w) return a === w ? "trim" : "stone"
  if (a === b && a === loft && y <= cornice + 4)
    return y === cornice + 4 ? "gold" : y === cornice + 3 ? "finial" : "edge"
  if (a > loft) return
  const t = cornice + Math.round(1.6 * (loft - a)) - y
  if (t >= 0 && t <= 3) return !a || a === b ? "edge" : t === 0 && b === 0 ? "stone" : tile
}
export default defineBuilding({
  namespace: "shared-metro-spire",
  name: "苔钟 · 砖石尖塔",
  environment: "ink",
  params: defaults,
  palette: {
    brick: { name: "红砖", color: "#a4563e", java: "minecraft:bricks" },
    shade: { name: "红陶", color: "#91452f", java: "minecraft:terracotta" },
    limestone: { name: "浅石", color: "#ccbc9c", java: "minecraft:sandstone" },
    quartz: { name: "乳白纹", color: "#e8d9ba", java: "minecraft:chiseled_sandstone" },
    stone: { name: "石板", color: "#8c8c8c", java: "minecraft:polished_andesite" },
    trim: { name: "白色檐线", color: "#c7c5bd", java: "minecraft:smooth_stone" },
    edge: { name: "石条", color: "#878786", java: "minecraft:stone_bricks" },
    sill: { name: "窗台", color: "#96918d", java: "minecraft:smooth_stone_slab[type=top]", shape: "slab" },
    floor: { name: "地板", color: "#805331", java: "minecraft:spruce_planks" },
    shaft: { name: "立柱", color: "#55381f", java: "minecraft:spruce_wood" },
    ladder: { name: "木梯", color: "#ae7d42", java: "minecraft:ladder[facing=south]", shape: "fence" },
    glass: {
      name: "青玻璃",
      color: "#6faec2",
      java: "minecraft:light_blue_stained_glass",
      pattern: "glass",
      opacity: 0.52,
    },
    mullion: { name: "窗棂", color: "#3b454d", java: "minecraft:cyan_terracotta" },
    lamp: { name: "门灯", color: "#ffe69a", java: "minecraft:ochre_froglight", glow: 0.8 },
    leaf: { name: "垂藤", color: "#427531", java: "minecraft:oak_leaves[persistent=true]", pattern: "leaf" },
    bloom: {
      name: "花簇",
      color: "#598948",
      java: "minecraft:flowering_azalea_leaves[persistent=true]",
      pattern: "leaf",
    },
    moss: { name: "青苔", color: "#507b32", java: "minecraft:moss_block" },
    rail: { name: "围栏", color: "#4f4037", java: "minecraft:spruce_fence", shape: "fence" },
    rod: { name: "铁杆", color: "#818584", java: "minecraft:iron_bars", shape: "fence" },
    gold: { name: "金边", color: "#e9ba28", java: "minecraft:gold_block" },
    bronze: { name: "钟身", color: "#ab643b", java: "minecraft:waxed_exposed_copper" },
    dark: { name: "钟舌", color: "#4e453d", java: "minecraft:polished_blackstone" },
    slate: { name: "板岩", color: "#48505b", java: "minecraft:deepslate_tiles" },
    copper: { name: "铜瓦", color: "#4a897b", java: "minecraft:waxed_weathered_cut_copper" },
    finial: { name: "石尖", color: "#858585", java: "minecraft:stone_brick_wall", shape: "fence" },
  },
  cameras: [
    {
      id: "front",
      name: "钟室与塔冠",
      eye: [-44, 43, 75],
      target: [0.5, 27, 0.5],
      ortho: 62,
      fov: 42,
      rect: [0, 0, 1, 1],
    },
  ],
  fills: { belfry: { name: "钟室与塔冠", preview: "brick", apply: belfry } },
  build({ params }) {
    const p = spirePlan(params)
    return [
      {
        id: "tower",
        kind: "box",
        fill: "belfry",
        params: p,
        size: [p.width, p.height, p.width],
        center: [0.5, p.height / 2, 0.5],
      },
    ]
  },
})
