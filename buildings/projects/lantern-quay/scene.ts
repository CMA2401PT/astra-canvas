import { defineBuilding, type Sample } from "astra-canvas"
import hotel from "../../shared/architecture/classical/arc-mansard/scene.ts"
import bridge from "../../shared/parts/stone-arch/arc-promenade/scene.ts"
import wayhouse from "../../shared/architecture/folk/pyre-wayhouse/scene.ts"
import canopy from "../../shared/props/lighting/pyre-canopy/scene.ts"
import blossom from "../../shared/props/lighting/glade-glassblossom/scene.ts"

// 西埠石板面 Y=7，东埠 Y=9。桥的左端落在 (−14,7,11)，右端落在 (14,9,11)。
// 两座摊子都退到转弯以前，客人下桥后沿黄铜线穿过灯市。
function wharf({ local }: Sample) {
  const [x, y, z] = local.map(Math.floor),
    a = Math.abs(x)
  const west = x < 0,
    h = west ? 7 : 9,
    inner = a - 15,
    outer = 39 - a
  const hotelSide = x >= 0 && z <= -3
  // 码头石面分别经四级、六级木梯降至 Y=3 的小船台。
  if (z > 17 && a >= 22 && a <= 29 && z <= 19 + h) {
    const run = z - 18,
      stair = run < h - 3,
      tread = Math.max(3, h - run)
    const rim = a === 22 || a === 29
    if (rim && (run === 0 || run === h - 3 || z === 19 + h)) {
      if (y <= tread) return "post"
      if (y === tread + 1) return stair ? "cap" : "lamp"
    }
    if (y === tread) return stair ? "stair" : "deck"
    if (y === tread - 1 && rim) return "post"
    if (y === 1) return "water"
    if (!y) return "deep"
    return
  }
  if (z > 17 || (inner < 0 && !hotelSide)) {
    if (a > 34 || z > (west ? 26 : 27)) return
    if (!y) return "deep"
    if (y === 1) return Math.abs(5 * x + z + Math.floor(z / 4)) % 23 === 0 ? "blue" : "water"
    return
  }
  const quay = (inner === 0 && z >= -2) || z === 17
  if (y < h) {
    if (y === h - 1) return "cap"
    if ((!outer && z % 6 === 0) || (quay && x % 5 === 0 && z === 17)) return y === 3 ? "gold" : "post"
    if (y <= 2) return "deep"
    if (!outer || quay || z === -28 || (hotelSide && (x === 0 || z === -3))) return y === 3 ? "edge" : "stone"
    return
  }
  if (y === h) {
    if (quay) return "edge"
    const axis = west ? -26 : 17
    if (z === 9 || z === 13 || (Math.abs(x - axis) === 2 && z <= 9)) return "gold"
    if (z > 13 || outer < 2 || inner === 1) return "deck"
    return (x + z) % 6 === 0 ? "tile" : "walk"
  }
  if (!quay || (!inner && z > 6 && z < 16) || (z === 17 && a >= 22 && a <= 29)) return
  const t = z === 17 ? a - 15 : z - 2
  if (t % 5 === 0) return y === h + 1 ? "post" : y === h + 2 ? "lamp" : undefined
  if (y === h + 1) return z === 17 ? "rail" : "railSide"
}
// 木摊架的前沿拉一片双色布，檐下挂两盏纸灯。
function stall({ local, params: { east } }: Sample) {
  const [x, y, z] = local.map(Math.floor),
    a = Math.abs(x)
  const top = 6 - Math.max(0, z)
  if (y === top) return (x + 4) % 4 < 2 ? "cream" : east ? "red" : "teal"
  if (y === top - 1 && z === 2) return (x + 4) % 4 < 2 ? "cream" : "gold"
  if (y >= top) return
  if (a === 3 && Math.abs(z) === 1) return "post"
  if (!y && z === 1 && a < 3) return "crate"
  if (y === 1 && z === 1 && a <= 2) return !a ? "lamp" : "wrap"
  if (a === 2 && y === top - 1 && z === 1) return "lamp"
  if (y === 3 && z === -1 && a <= 3) return "deck"
}

// 摊主在两岸的缆柱之间牵一串水灯。转折处补一截同高的索。
function festoon({ local }: Sample) {
  const [x, y] = local.map(Math.floor),
    a = Math.abs(x)
  const line = (u: number) => Math.round(6 + (u * u) / 49 + u / 15)
  const cord = line(x)
  if (a === 15) {
    if (y <= cord) return "post"
    if (y === cord + 1) return "gold"
    if (y === cord + 2) return "lamp"
    return
  }
  if (y === cord || y === line(x + 1)) return "rope"
  if (x % 4) return
  if (y === cord - 1) return "drop"
  if (y === cord - 2) return x % 8 ? "lamp" : "red"
  if (y === cord - 3) return "gold"
}
export const crossing = { length: 29, width: 9, rise: 2, bend: 6 }

export default defineBuilding({
  name: "灯市渡",
  environment: "ink",
  seed: 28,
  palette: {
    stone: { name: "护岸石", color: "#747c82", java: "minecraft:stone_bricks" },
    edge: { name: "台沿", color: "#857b78", java: "minecraft:polished_andesite" },
    walk: { name: "乳白步道", color: "#dbd4bb", java: "minecraft:smooth_sandstone" },
    tile: { name: "铺地", color: "#d2c8ae", java: "minecraft:cut_sandstone" },
    deep: { name: "青石", color: "#173c46", java: "minecraft:dark_prismarine" },
    water: {
      name: "玻璃水面",
      color: "#348598",
      pattern: "glass",
      opacity: 0.76,
      java: "minecraft:cyan_stained_glass",
    },
    blue: {
      name: "玻璃波纹",
      color: "#59a8ba",
      pattern: "glass",
      opacity: 0.68,
      java: "minecraft:light_blue_stained_glass",
    },
    post: { name: "系缆柱", color: "#513629", java: "minecraft:dark_oak_wood" },
    cap: { name: "收边", color: "#503937", java: "minecraft:dark_oak_planks" },
    stair: { name: "下船阶", color: "#946440", java: "minecraft:spruce_stairs[facing=north,half=bottom]" },
    rope: {
      name: "灯索",
      color: "#925934",
      shape: "fence",
      java: "minecraft:dark_oak_fence[east=true,west=true]",
    },
    deck: { name: "栈板", color: "#946440", java: "minecraft:spruce_planks" },
    drop: { name: "垂铜链", color: "#963d27", shape: "fence", java: "minecraft:copper_chain" },
    railSide: {
      name: "侧栏",
      color: "#87553a",
      shape: "fence",
      java: "minecraft:spruce_fence[north=true,south=true]",
    },
    rail: {
      name: "护栏",
      color: "#87553a",
      shape: "fence",
      java: "minecraft:spruce_fence[east=true,west=true]",
    },
    gold: { name: "黄铜线", color: "#b78847", java: "minecraft:yellow_terracotta" },
    lamp: { name: "纸灯", color: "#fff2b9", glow: 0.7, java: "minecraft:ochre_froglight" },
    cream: { name: "素帆", color: "#ffefce", java: "minecraft:white_wool" },
    red: { name: "朱帆", color: "#a43827", java: "minecraft:red_wool" },
    teal: { name: "青帆", color: "#309196", java: "minecraft:cyan_wool" },
    crate: { name: "货箱", color: "#825f36", java: "minecraft:barrel[facing=up]" },
    wrap: { name: "灯笼", color: "#a54c2a", java: "minecraft:red_terracotta" },
  },
  fills: {
    festoon: { name: "跨河灯索", preview: "lamp", apply: festoon },
    quay: { name: "两埠与栈台", preview: "stone", apply: wharf },
    stall: { name: "卖灯摊", preview: "red", apply: stall },
  },
  cameras: [
    {
      id: "main",
      name: "从渡口望灯市",
      eye: [48, 83, 132],
      target: [-1, 21.5, -7],
      ortho: 83,
      fov: 40,
      rect: [0, 0, 1, 1],
    },
  ],
  build({ place }) {
    return [
      { id: "quay", kind: "box", fill: "quay", size: [79, 12, 57], center: [0.5, 6, 0.5] },
      {
        id: "garland",
        kind: "box",
        fill: "festoon",
        size: [31, 16, 1],
        center: [0.5, 8, 0.5],
        transform: { translate: [0, 8, 1] },
      },
      place("hotel", hotel, {
        params: { bays: 5, depth: 17, floors: 2 },
        transform: { translate: [17, 9, -15] },
      }),
      place("pavilion", wayhouse, {
        params: { bays: 1, height: 12 },
        transform: { translate: [-26, 7, -12] },
      }),
      place("bridge", bridge, { params: crossing, transform: { translate: [0, 7, 11] } }),
      place("torch", canopy, {
        params: { height: 19, spread: 7, crowns: 4 },
        seed: 25,
        transform: { translate: [35, 9, 11] },
      }),
      place("flower", blossom, {
        params: { stem: 8, reach: 3, petal: 2, tone: 2 },
        transform: { translate: [-36, 7, 11] },
      }),
      {
        id: "west-shop",
        kind: "box",
        fill: "stall",
        params: { east: 0 },
        size: [9, 7, 5],
        center: [0.5, 3.5, 0.5],
        transform: { translate: [-31, 8, 1] },
      },
      {
        id: "east-shop",
        kind: "box",
        fill: "stall",
        params: { east: 1 },
        size: [9, 7, 5],
        center: [0.5, 3.5, 0.5],
        transform: { translate: [24, 10, 2] },
      },
    ]
  },
})
