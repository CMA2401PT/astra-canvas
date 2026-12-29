import { defineBuilding, type Sample } from "astra-canvas"

const limit = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.round(v)))

// 地铁图 B1。三道深色楼板的标高差都是 6，前庭由 20 格收至 14 格，左翼多一层。
// 先定前庭，翼端比腰部各内收两格。穿堂和两翼入口与庭院共面。
const defaults = { bays: 3, court: 15, tower: 1, tone: 0 }
export function depotPlan(options: Partial<typeof defaults> = {}) {
  const p = { ...defaults, ...options }
  const bays = limit(p.bays, 2, 7),
    a = limit((p.court + 1) / 2, 6, 14),
    b = a + 11
  const length = 5 * bays + 6,
    l = Math.ceil((length + 12) / 2),
    mouth = l - length
  const tower = +!!p.tower
  return {
    bays,
    a,
    b,
    l,
    mouth,
    tower,
    court: 2 * a - 1,
    clear: 2 * a - 5,
    width: 2 * b + 3,
    depth: 2 * l + 3,
    height: tower ? 30 : 15,
    tone: +!!p.tone,
    clockX: -a - 5,
    clockZ: l - 5,
  }
}

// 钟楼只占左翼端部，背面留出从二层登上检修平台的梯井。
function clock(u: number, y: number, z: number, wall: string) {
  const x = Math.abs(u),
    v = Math.abs(z),
    a = Math.max(x, v)
  if (a > 6) return
  if (y <= 9) {
    if (a === 6 && (y === 1 || y === 9)) return "stone"
    if (a !== 5) return
    const p = x === a ? z : u,
      h = y - 5
    const distance = Math.round(Math.hypot(p, h))
    if (distance === 4) return "rim"
    if (distance < 4) {
      if (!p && !h) return "gold"
      if ((!p && h > 0) || (p === h * -1 && p > 0 && p < 3)) return "hand"
      if (distance === 3 && (!p || !h)) return "gold"
      return "dial"
    }
    return x === v ? "stone" : wall
  }
  if (y === 10 && a <= 6) return "rim"
  if (a < 6 && y <= 11 + Math.floor((5 - a) * 0.8)) return "copper"
  if (!a) return y === 17 ? "gold" : "rim"
}

function station({ local, params: p }: Sample) {
  const [u, y, z] = local.map(Math.floor),
    x = Math.abs(u)
  const { a, b, l, mouth, tower, clockX, clockZ } = p
  const wall = p.tone ? "cream" : "wall",
    eaves = p.tone ? "copper" : "awning"
  const inner = z >= l - 5 ? a - 2 : a
  const yard = z > mouth && x < inner
  const outer = x > b || Math.abs(z) > l
  const course = y % 6
  const edge =
    x === b ||
    Math.abs(z) === l ||
    (z === mouth && x <= a) ||
    (z > mouth && x === inner) ||
    (z === l - 5 && x <= a)
  const across = Math.abs(z) === l || (z === mouth && x <= a) || (z === l - 5 && x <= a)
  const lane = across ? (Math.abs(z) === l && z > 0 ? x - a : x) : z - mouth + 5
  const column = lane % 5 === 0
  const wing = x - a
  const roofLight = z > mouth + 1 && z < l - (tower && u < 0 ? 12 : 4) && Math.abs(wing - 5) <= 2
  const entry =
    (across && (z === l ? Math.abs(wing - 5) <= 1 : x <= 2)) ||
    (!across && x === a && Math.abs(z - mouth - 3) <= 1)
  // 两侧楼梯各占两格，从后厅向 -Z 升到二楼。楼板在最后四步上方留空。
  const run = 8 - l - z
  if (x >= b - 3 && x <= b - 2 && run >= 0 && run < 6) {
    if (y === run + 1) return "step"
    if (y < run + 1 && y > 0) return "support"
    if (y === 5 || (y === 6 && run >= 2)) return
  }
  if (tower && y >= 7 && y <= 12 && u === clockX) {
    if (z === clockZ - 1) return "support"
    if (z === clockZ) return "ladder"
  }
  if (y > 12) {
    if (tower && Math.abs(u - clockX) <= 6 && Math.abs(z - clockZ) <= 6)
      return clock(u - clockX, y - 12, z - clockZ, wall)
    if (outer || yard) return
    if (roofLight && y <= 14) {
      if (Math.abs(wing - 5) === 2) return y === 13 ? "stone" : undefined
      return column ? "rim" : "glass"
    }
    if (edge && y === 13) return "stone"
    if (edge && y === 14 && column) return "rim"
    if (x < a && Math.abs(z + l - 6) <= 2 && y === 13) return x % 4 === 0 ? "rim" : "glass"
    return
  }
  if (!y) {
    if (x === b + 1 || Math.abs(z) === l + 1) return "stone"
    if (yard) return x <= 1 ? "line" : x === 2 ? "cream" : (x + z) % 4 ? "court" : "stone"
    if (edge) return "stone"
    return x <= 1 ? "line" : x === 2 ? "cream" : "floor"
  }
  if (!course) {
    if (outer && yard) return
    if (yard || outer) {
      if (outer || z === mouth + 1 || x === inner - 1 || (z === l - 6 && x >= a - 2)) return "rim"
      return
    }
    if (y === 12 && (roofLight || (x < a && Math.abs(z + l - 6) <= 2))) return "glass"
    if (edge) return "rim"
    return y === 12 ? "roof" : "floor"
  }
  if (outer || yard) {
    // 进站廊沿三边展开，中央留贯通大门的空档。
    const porch = (yard && (x >= inner - 2 || z <= mouth + 2)) || (z === l + 1 && wing >= 2 && wing <= 8)
    if (z === l + 1 && wing >= 0 && wing <= 10) {
      const span = Math.abs(wing - 5)
      if (span === 5) return course === 1 || course === 5 ? "sill" : wall
      if (y === 4) return span === 4 ? "gold" : eaves
      if (y === 5 && span < 3) return !span ? "lamp" : "gold"
      if (y === 9 && span < 3) return !span ? "gold" : eaves
      if (y === 10 && span <= 1) return eaves
      if (y === 7) return "trim"
      if (y === 1 && span === 3) return "pot"
      if (y === 2 && span === 3) return "leaves"
    }
    if (x === b + 1 && Math.abs(z) <= l) {
      if (column) return course === 1 || course === 5 ? "sill" : wall
      if (course === 1) return "trim"
      if (course === 5) return "sill"
    }
    if (porch && y === 4) return column ? "gold" : eaves
    if (porch && y === 3 && column) return "lamp"
    if (yard && x === a - 2 && column && z < l - 6 && y < 4) return "post"
    if (yard && x === inner - 1 && z === l - 2 && y <= 2) return y === 1 ? "pot" : "leaves"
    return
  }
  if (edge) {
    if (y < 5 && entry) return
    if (column || (wing === -2 && z >= l - 5) || (x === b && Math.abs(z) === l))
      return course === 1 ? "stone" : wall
    if (course === 1) return "sill"
    if (course <= 4 && Math.abs(lane) % 5 === 2) return "rib"
    if (course <= 4) return course === 4 && Math.abs(lane) % 5 === 1 ? "cream" : "glass"
    return entry ? "lamp" : wall
  }
  // 长凳朝过道，后厅售票台侧面可进入。灯从上一层的梁下吊挂。
  if (z > mouth + 1 && z < l - 4 && Math.abs(wing - 5) === 2 && lane % 5 !== 0 && course === 1) return "bench"
  if (x >= 4 && x < a && z === mouth - 4 && course <= 3)
    return course === 1 ? "desk" : course === 3 ? "rim" : x % 4 === 0 ? "post" : undefined
  if (z === mouth - 5 && x === a - 2 && course === 1) return "box"
  if (course === 5 && x % 5 === 0 && z % 5 === 0) return "lamp"
}
export default defineBuilding({
  namespace: "shared-metro-depot",
  name: "红线 · 双翼候车厅",
  environment: "ink",
  params: defaults,
  palette: {
    wall: { name: "赤陶", color: "#9f4937", java: "minecraft:red_terracotta" },
    rim: { name: "黑色腰线", color: "#312630", java: "minecraft:black_terracotta" },
    trim: { name: "台沿", color: "#999999", shape: "slab", java: "minecraft:stone_slab[type=top]" },
    rib: { name: "窗棂", color: "#62463b", java: "minecraft:stripped_spruce_wood" },
    stone: { name: "灰石", color: "#9e9998", java: "minecraft:polished_andesite" },
    court: { name: "青石", color: "#75716d", java: "minecraft:stone" },
    cream: { name: "米白", color: "#dfd5b9", java: "minecraft:smooth_sandstone" },
    floor: { name: "地砖", color: "#dbdad1", java: "minecraft:smooth_stone" },
    line: { name: "红带", color: "#a43636", java: "minecraft:red_concrete" },
    sill: { name: "窗台", color: "#b7ad9a", java: "minecraft:polished_diorite" },
    glass: {
      name: "罩玻璃",
      color: "#97dde3",
      java: "minecraft:light_blue_stained_glass",
      pattern: "glass",
      opacity: 0.52,
    },
    roof: { name: "青陶", color: "#505557", java: "minecraft:cyan_terracotta" },
    step: { name: "台阶", color: "#aaa49e", java: "minecraft:stone_brick_stairs[facing=north]" },
    support: { name: "楼梯基", color: "#787978", java: "minecraft:stone_bricks" },
    ladder: { name: "检修梯", color: "#916f4b", java: "minecraft:ladder[facing=south]", shape: "fence" },
    post: { name: "廊柱", color: "#64574a", java: "minecraft:dark_oak_fence", shape: "fence" },
    lamp: { name: "廊灯", color: "#fff4ad", java: "minecraft:ochre_froglight", glow: 0.8 },
    pot: { name: "花盆", color: "#af7258", java: "minecraft:terracotta" },
    leaves: {
      name: "叶丛",
      color: "#469c53",
      java: "minecraft:flowering_azalea_leaves[persistent=true]",
      pattern: "leaf",
    },
    bench: { name: "排椅", color: "#9b6b42", java: "minecraft:spruce_slab", shape: "slab" },
    desk: { name: "柜台", color: "#7b5338", java: "minecraft:spruce_planks" },
    box: { name: "票箱", color: "#9f845b", java: "minecraft:barrel" },
    copper: { name: "铜绿", color: "#4f9e93", java: "minecraft:waxed_weathered_cut_copper" },
    awning: { name: "蓝篷", color: "#166d85", java: "minecraft:cyan_concrete" },
    gold: { name: "鎏金", color: "#fada4b", java: "minecraft:gold_block" },
    hand: { name: "指针", color: "#201c23", java: "minecraft:black_concrete" },
    dial: { name: "钟盘", color: "#faf4e0", java: "minecraft:smooth_quartz" },
  },
  cameras: [
    {
      id: "front",
      name: "庭院与候车厅",
      eye: [-45, 53, 79],
      target: [0.5, 10, 0.5],
      ortho: 53,
      fov: 42,
      rect: [0, 0, 1, 1],
    },
  ],
  fills: { station: { name: "庭院与候车厅", preview: "wall", apply: station } },
  build({ params }) {
    const p = depotPlan(params)
    return [
      {
        id: "hall",
        kind: "box",
        fill: "station",
        params: p,
        size: [p.width, p.height, p.depth],
        center: [0.5, p.height / 2, 0.5],
      },
    ]
  },
})
