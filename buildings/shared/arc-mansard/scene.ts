import { defineBuilding, type Sample } from "astra-canvas"

// 连结城镇 B10。X=6 的白玻璃从 Y=26 到 75 每隔七格出现，上边收一道蓝玻璃。
// 两座外挑的山墙对称夹着街面，将这一组开间沿街拉长。
const defaults = { bays: 7, depth: 17, floors: 5, tone: 0 }
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Math.round(n)))
export function hotelPlan(options: Partial<typeof defaults> = {}) {
  const p = { ...defaults, ...options }
  const a = 5 * clamp((p.bays - 1) / 2, 2, 5) + 3,
    b = 5 * clamp((p.depth - 7) / 10, 1, 3) + 3
  const floors = clamp(p.floors, 2, 8),
    h = 8 + 7 * floors,
    eave = h + 8
  return {
    a,
    b,
    h,
    eave,
    floors,
    g: a - 3,
    tone: +!!p.tone,
    width: 2 * a + 7,
    depth: 2 * b + 9,
    height: eave + b + 10,
  }
}

function detail({ local, params: p }: Sample) {
  const [u, y, v] = local.map(Math.floor)
  const x = Math.abs(u),
    z = Math.abs(v),
    { a, b, h, g, eave, tone } = p
  const front = tone ? "chalk" : "terra",
    jamb = tone ? "brick" : "umber",
    trim = tone ? "claret" : "teal",
    slate = tone ? "copper" : "shale"
  const wing = Math.abs(x - g),
    projection = Math.min(2, Math.max(0, 4 - Math.min(wing, x)))
  const rz = b + projection - z,
    side = a - x,
    wall = Math.min(side, rz),
    t = rz <= side ? x : z
  const mullion = Math.abs(((t + 2) % 5) - 2),
    vertical = (t + 2) % 5 === 0
  if (y >= eave) {
    // 主坡下陡上缓，横向两山墙取高处合脊，山尖留一座鎏金表盘。
    const above = y - eave,
      run = Math.min(a - x + 2, b - z + 3)
    const top = Math.min(b + 4, Math.round(1.55 * (b - z + 3)), Math.round(((b + 4) * (side + 2)) / 7))
    const cap = 11 - 2 * wing
    // 双山墙之间每两开间挑出一樘老虎窗。
    const dormer = Math.abs(((x + 5) % 10) - 5)
    const hood = 11 - dormer
    if (x <= g - 3 && dormer <= 2 && z <= b && above >= top && above <= hood) {
      if (above >= hood - 1) return z === b ? "lead" : slate
      if (z === b) return dormer === 2 || above === 5 ? "ivory" : dormer === 0 ? trim : "light"
      if (dormer === 2) return trim
    }
    if (wing === 0 && z === b + 3 && above > 11 && above <= 14) return above === 14 ? "gold" : "spire"
    if (x === g - 2 && z === 0 && above > b + 4 && above <= b + 9) return above >= b + 8 ? "gold" : "spire"
    if (z <= b + 3 && cap >= 0 && above <= cap && cap >= top) {
      if (z === b + 3 || cap - above <= 1) {
        if (cap - above <= 1) return z === b + 3 ? "ivory" : slate
        const dial = wing + Math.abs(above - 4)
        if (dial === 3) return "gold"
        if (dial < 3) return (!wing && above >= 4) || (above === 4 && x > g) ? "teal" : "light"
        return trim
      }
      if (z === b + 2) return trim
    }
    if (above === b + 5 && !z && side >= 5) return x % 4 ? "lead" : "gold"
    if (top >= 0 && above <= top && above >= top - 3) return !z || run === 0 ? "lead" : slate
    if (!above && wall >= 0) return "oak"
    return
  }
  if (!y) return wall < -1 ? "paving" : wall === -1 ? "lead" : x <= 1 ? "rug" : "oak"
  // 贯通所有客层的梯轴。楼板只在这一格开口。
  if (!u && v === 1 - b) return "oak"
  if (!u && v === 2 - b && y < eave - 1) return "ladder"
  const lobby = y < 8,
    crown = y >= h,
    level = lobby ? y : (y - 8) % 7
  if (y === 7 || y === h || y === eave - 1) {
    if (wall >= 0) return wall <= 1 ? "ivory" : "oak"
    if (wall === -1) return y === h ? "gold" : "ivory"
    if (wall === -2 && y === 7) return "paving"
    return
  }
  if (wall < 0) {
    if (wall !== -1) return
    if (lobby && mullion === 2) return y === 1 ? "gold" : "ivory"
    if (crown && mullion === 2) return y === h + 1 ? "ivory" : trim
    if (!lobby && !crown && mullion <= 1 && level === 1) return "sill"
    if (!lobby && !crown && !level && vertical) return "sill"
    return
  }
  if (wall === 0) {
    if (lobby) {
      if (v > 0 && x <= 2 && y < 6 - (x === 2 ? 1 : 0)) return
      if (mullion === 2 || y === 1 || y >= 6 || (mullion === 1 && y === 5)) return "ivory"
      return y === 5 ? "light" : "glass"
    }
    if (crown) {
      if (y === h + 1) return "ivory"
      if (y === h + 2) return vertical ? "gold" : trim
      return mullion <= 1 && y < h + 6 ? (mullion ? "glass" : "light") : trim
    }
    if (mullion === 2) return jamb
    if (level === 1 || level >= 5) return front
    if (!level) return "string"
    if (level === 4) return "blue"
    return !mullion && (t + Math.floor(y / 7)) % 4 === 0 ? "light" : "glass"
  }
  if (lobby) {
    if (x === a - 4 && z === b - 3) return y === 1 || y === 6 ? "gold" : "ivory"
    if (x <= 4 && v === 4 - b && y === 1) return "oak"
    if (y === 6 && x % 5 === 0 && z === 0) return "light"
    return
  }
  if (!level && !crown) return z <= 1 ? "rug" : "oak"
  if (crown) return
  if (z === 2 || (z > 2 && (u + 52) % 5 === 0)) {
    if (z === 2 && x % 5 === 0 && level <= 3) return
    return level === 5 ? "oak" : "chalk"
  }
  if (z > 2 && z < b - 1 && x % 5 === 1 && level === 1) return "bench"
  if (level === 6 && !z && x % 5 === 0) return "light"
}

export default defineBuilding({
  namespace: "shared-arc-mansard",
  name: "白鹭 · 双山墙旅馆",
  environment: "ink",
  params: defaults,
  palette: {
    terra: { name: "陶红", color: "#c46e35", java: "minecraft:cut_red_sandstone" },
    umber: { name: "褐石", color: "#954b32", java: "minecraft:red_sandstone" },
    brick: { name: "赤砖", color: "#8f4d42", java: "minecraft:bricks" },
    string: { name: "腰线", color: "#aa7051", java: "minecraft:terracotta" },
    chalk: { name: "瓷白", color: "#efe9dc", java: "minecraft:smooth_quartz" },
    teal: { name: "孔雀青", color: "#28645d", java: "minecraft:dark_prismarine" },
    claret: { name: "胭脂", color: "#682a37", java: "minecraft:red_nether_bricks" },
    ivory: { name: "乳白", color: "#e1d8ab", java: "minecraft:end_stone_bricks" },
    gold: { name: "鎏金", color: "#d9a451", java: "minecraft:gold_block" },
    spire: {
      name: "尖杆",
      color: "#504b4d",
      java: "minecraft:polished_blackstone_brick_wall",
      shape: "fence",
    },
    shale: { name: "页岩", color: "#626674", java: "minecraft:stone_bricks" },
    copper: { name: "铜青瓦", color: "#419487", java: "minecraft:waxed_oxidized_cut_copper" },
    lead: { name: "铅皮", color: "#4c4b52", java: "minecraft:polished_deepslate" },
    paving: { name: "石坪", color: "#a9a8ab", java: "minecraft:smooth_stone" },
    sill: {
      name: "窗槛",
      color: "#c0bda8",
      java: "minecraft:smooth_sandstone_slab[type=top]",
      shape: "slab",
    },
    glass: {
      name: "清玻",
      color: "#d0e6eb",
      java: "minecraft:white_stained_glass",
      pattern: "glass",
      opacity: 0.68,
    },
    blue: {
      name: "蓝玻",
      color: "#71a1c1",
      java: "minecraft:light_blue_stained_glass",
      pattern: "glass",
      opacity: 0.78,
    },
    light: { name: "窗灯", color: "#fac581", java: "minecraft:ochre_froglight", glow: 0.45 },
    rug: { name: "地毯", color: "#983632", java: "minecraft:red_wool" },
    oak: { name: "橡木", color: "#b38e5b", java: "minecraft:oak_planks" },
    bench: { name: "长椅", color: "#8c5c3e", java: "minecraft:spruce_slab[type=bottom]", shape: "slab" },
    ladder: { name: "木梯", color: "#ad7d41", java: "minecraft:ladder[facing=south]", shape: "fence" },
  },
  fills: { detail: { name: "连拱门厅、客房与交叉陡屋顶", preview: "terra", apply: detail } },
  build({ params }) {
    const p = hotelPlan(params)
    return [
      {
        id: "hotel",
        kind: "box",
        fill: "detail",
        size: [p.width, p.height, p.depth],
        center: [0.5, p.height / 2, 0.5],
        params: p,
      },
    ]
  },
})
