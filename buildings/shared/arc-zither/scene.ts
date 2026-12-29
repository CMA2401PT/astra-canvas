import { defineBuilding, type Sample } from "astra-canvas"

// 天宫 PVP B3。原作四根白柱跨约 39×18 格。横向转正后，脊端反卷，脊中悬一朵云。
const defaults = { width: 35, depth: 21, height: 10, tone: 0 }
const clamp = (n: number, l: number, h: number) => Math.min(h, Math.max(l, Math.round(n)))
export function daisPlan(options: Partial<typeof defaults> = {}) {
  const p = { ...defaults, ...options }
  const a = clamp((p.width - 7) / 2, 9, 21),
    b = clamp((p.depth - 7) / 2, 4, 10)
  const h = clamp(p.height, 7, 17),
    ridge = h + Math.round(b * 0.5) + 5
  return { a, b, h, ridge, tone: +!!p.tone, width: 2 * a + 7, depth: 2 * b + 7, height: ridge + 9 }
}
function detail({ local, params: p }: Sample) {
  const [u, y, v] = local.map(Math.floor)
  const x = Math.abs(u),
    z = Math.abs(v),
    { a, b, h, tone, ridge } = p
  const roof = tone ? "green" : "wine",
    rim = tone ? "oak" : "peach",
    eave = tone ? "oakHalf" : "peachHalf"
  const post = Math.max(Math.abs(x - a), Math.abs(z - b)),
    dx = a + 3 - x,
    dz = b + 3 - z,
    edge = Math.min(dx, dz)
  if (!y) {
    if (edge < 1 || dx + dz < 4) return
    if (post <= 1) return "stone"
    if (edge === 1) return "edge"
    if (x === a - 3 || z === b - 2) return "inlay"
    return "stage"
  }
  if (y <= h) {
    if (post === 0) {
      if (y === 1 || y === h) return "capital"
      if (y === 2 || y === h - 1) return "carved"
      return y % 4 ? "pillar" : "ivory"
    }
    if (post === 1 && (y <= 2 || y >= h - 1)) return y === 1 || y === h ? "oak" : "bead"
    if (post === 2 && y === h) return "capital"
    if (y === h - 3 && x === a - 2 && z === b) return "light"
    if (y === h - 2 && x === a - 2 && z === b) return "carved"
    if (y === h - 1 && x === a - 2 && z === b) return "oak"
    // 后排矮座，正中摆一架琴案，台前和柱间保持通畅。
    if (y === 1 && v === 1 - b && x <= a - 3) return "seat"
    if (z <= 1 && x <= 4 && y === 2) return !x || x === 4 ? "capital" : "strings"
    if (!z && x === 3 && y === 1) return "oak"
    return
  }
  if (y === h + 1) return edge >= 1 ? (edge === 1 ? "carved" : "bead") : undefined
  // 檐角提起两格。卷脊与深色瓦面之间留一道亮木托。
  const lift = Math.max(0, 3 - Math.max(dx, dz))
  const pitch = Math.min(Math.max(0, dx - 1), Math.floor(Math.max(0, dz - 1) / 2))
  const top = h + 3 + pitch + lift
  if (y === top) return edge === 0 ? eave : edge === 1 || !z ? rim : roof
  if (y === top - 1) return edge < 2 ? "oak" : roof
  if (y < top) return edge === 0 ? undefined : roof
  const k = y - ridge
  if (z <= 2 && dx >= 3 && k <= 1) {
    if (k === 0 && z === 2 && (x % 4 === 0 || x === a)) return "capital"
    return k <= -1 ? roof : z === 2 ? "carved" : "oak"
  }
  if (z > 1 || dx < 1) return
  // 轮廓先从峰顶退到脊肩，再向上回钩。中间的浅色云纹隔着空隙显出来。
  const end = Math.max(0, 5 - dx),
    bow = 6 + Math.round(8 * Math.pow(1 - x / (a + 2), 2))
  const line = Math.max(Math.floor(bow / 2), 2 + end)
  if (k >= line - 1 && k <= line) return k === line && bow % 2 === 0 && dx > 4 && x > 1 ? eave : rim
  if ((dx === 1 && k === line + 1) || (dx === 2 && k === line + 2)) return rim
  if (k === 8 && !x) return eave
  if (!z && x <= a / 2 && k >= 2 && k < line - 1 && Math.abs(x * 0.5 + k - 4) < 1.3) return "ivory"
}

export default defineBuilding({
  namespace: "shared-arc-zither",
  name: "流商 · 卷云乐台",
  environment: "ink",
  params: defaults,
  palette: {
    wine: { name: "酱紫瓦", color: "#451829", java: "minecraft:nether_bricks" },
    green: { name: "铜绿瓦", color: "#297665", java: "minecraft:dark_prismarine" },
    peach: { name: "桃心木", color: "#be8563", java: "minecraft:jungle_planks" },
    peachHalf: { name: "卷檐", color: "#c28965", java: "minecraft:jungle_slab[type=bottom]", shape: "slab" },
    oak: { name: "桦木", color: "#ddc584", java: "minecraft:birch_planks" },
    oakHalf: { name: "桦檐", color: "#e1c98a", java: "minecraft:birch_slab[type=bottom]", shape: "slab" },
    stone: { name: "青砖", color: "#817f77", java: "minecraft:stone_bricks" },
    edge: { name: "翡翠收边", color: "#506653", java: "minecraft:mossy_stone_bricks" },
    stage: { name: "浅木台", color: "#caa06b", java: "minecraft:oak_planks" },
    inlay: { name: "金线", color: "#ebce9b", java: "minecraft:smooth_sandstone" },
    capital: { name: "音纹斗", color: "#e0893b", java: "minecraft:note_block" },
    carved: { name: "木雕", color: "#834524", java: "minecraft:spruce_planks" },
    bead: { name: "叠斗", color: "#d4be90", java: "minecraft:chiseled_sandstone" },
    pillar: { name: "筋柱", color: "#ece7dc", java: "minecraft:quartz_pillar[axis=y]" },
    ivory: { name: "皓白", color: "#f8f8ec", java: "minecraft:snow_block" },
    light: { name: "宫灯", color: "#fffba8", java: "minecraft:ochre_froglight", glow: 0.6 },
    seat: { name: "坐榻", color: "#74492b", java: "minecraft:spruce_slab[type=bottom]", shape: "slab" },
    strings: { name: "琴面", color: "#55352e", java: "minecraft:dark_oak_slab[type=bottom]", shape: "slab" },
  },
  fills: { detail: { name: "雪柱、雕梁与悬空卷脊", preview: "wine", apply: detail } },
  build({ params }) {
    const p = daisPlan(params)
    return [
      {
        id: "pavilion",
        kind: "box",
        fill: "detail",
        size: [p.width, p.height, p.depth],
        center: [0.5, p.height / 2, 0.5],
        params: p,
      },
    ]
  },
})
