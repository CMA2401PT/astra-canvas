import { defineBuilding, type Node, type Sample } from "astra-canvas"
import {
  cover,
  defaults,
  eaves,
  joinedTiles,
  roofField,
  roofPalette,
  type Bay,
} from "../../../parts/chinese/joined-roof/scene.ts"

// 柱、格扇和墙逐层退进。沿用新天堂 B31、B38 的朱柱、深色木棂、白墙和金色檐椽。
const plans = new WeakMap<Sample["params"], ReturnType<typeof roofField>>()
function gallery({ local, params: p }: Sample) {
  let plan = plans.get(p)
  if (!plan) plans.set(p, (plan = roofField(p.upperFloor ? [[-p.a, -p.b, p.a, p.b]] : eaves(p))))
  const [x, y, z] = local.map(Math.floor)
  const { at } = plan
  const d = at(x, z)
  if (d < 1 && (!p.upperFloor || p.h - y > 2)) return
  const dx = Math.min(at(x - 1, z), at(x + 1, z)) < d,
    dz = Math.min(at(x, z - 1), at(x, z + 1)) < d
  const u = Math.abs(dz ? x : z),
    h = p.h - y
  const corner = dx && dz
  const post = corner || u % 6 === 3
  const beam = Math.abs(x) % 6 === 3 || Math.abs(z) % 6 === 3
  if (p.upperFloor && d < 1) {
    if (h === 1) return beam ? "rafter" : "tie"
    if (beam && Math.abs(x) <= p.a + 1 && Math.abs(z) <= p.b + 1) return "fascia"
    return
  }
  // 木梯接入楼心，柱背朝北。楼座墙沿开孔外一圈落到下层天花。
  if (p.upper && x === 4 && (p.upperFloor ? y <= 1 : y > 0)) {
    if (z === 0) return "ladder"
    if (z === -1) return "tie"
  }
  if (!y) {
    if (p.upperFloor && d < 3) return
    if (d === 1 || d === 2) return d === 1 ? "slate" : "rim"
    return d === 3 || beam ? "tie" : "wood"
  }
  if (p.upperFloor && d === 3) {
    if (h === 1 || h === 7 || h === 10) return "tie"
    if (h === 2 || h === 8) return u % 3 ? "fascia" : "bead"
    if (post) return "fascia"
    if (h > 8) {
      const k = Math.abs(h - 13) + Math.min(u % 6, 6 - (u % 6))
      return k === 0 ? "bead" : k === 1 ? "ridge" : k === 2 ? "tie" : "wood"
    }
    return h === 3 || h === 6 ? "rafter" : u % 3 ? "paper" : "glass"
  }
  if (h === 1) return d === 1 ? (u % 2 ? "rafter" : "tie") : d <= 4 ? "fascia" : beam ? "tie" : "wood"
  if (d === 1) return h === 2 && post ? "bead" : undefined
  if (d === 2) {
    if (h === 2) return post ? "ridge" : "tie"
    if (h === 3 && post) return "fascia"
    if (u % 12 === 0 && h < 7) return h === 6 ? "bead" : h === 5 || h === 4 ? "light" : "tie"
    return
  }
  if (p.upperFloor) return
  if (d === 3) {
    if (post) return y === 1 ? "rim" : y === 2 || h === 4 ? "rafter" : "fascia"
    if (h === 2) return "ridge"
    if (h === 3) return u % 2 ? "fascia" : "tie"
    if (y <= 2 && u > 2) return y === 2 ? "fascia" : "rail"
  }
  if (d === 6) {
    if (Math.min(Math.abs(x), Math.abs(z)) <= 2 && y <= 6) return
    if (post || u === 2 || y === 1 || h <= 2) return "tie"
    if (y === 2 || h === 3 || u % 6 === 0) return "fascia"
    return y === 3 || h === 4 ? "rafter" : u % 3 ? "paper" : "glass"
  }
  if (d === 5 && u >= 3 && !post && y > 2 && h >= 4 && u % 2 === 0) return "rail"
}

export default defineBuilding({
  name: "锦廊 · 连檐水阁",
  environment: "ink",
  params: { ...defaults, form: 3, upper: 1 },
  palette: {
    ...roofPalette,
    ladder: {
      name: "木梯",
      color: "#ad804a",
      shape: "fence",
      java: "minecraft:ladder[facing=south,waterlogged=false]",
    },
    paper: { name: "窗纸", color: "#fff1d7", java: "minecraft:smooth_quartz" },
    glass: { name: "琥珀窗", color: "#df973d", java: "minecraft:orange_stained_glass" },
    wood: { name: "木地", color: "#a9623b", java: "minecraft:spruce_planks" },
    rail: { name: "木栏", color: "#642e22", shape: "fence", java: "minecraft:dark_oak_fence" },
    light: { name: "宫灯", color: "#ff9448", glow: 0.3, java: "minecraft:shroomlight" },
    slate: { name: "石阶", color: "#8b8784", java: "minecraft:stone_brick_slab[type=top]" },
  },
  fills: { joinedTiles, frame: { name: "退进格扇和外廊", preview: "fascia", apply: gallery } },
  build({ params: p }) {
    const bays = eaves(p),
      { west, north, width, depth, run } = roofField(bays)
    const h = 13
    const a = Math.min(16, Math.floor((width - 5) / 2)),
      b = Math.min(10, -bays[0][1] - 1)
    const cut: Bay = [-a + 4, -b + 4, a - 4, b - 4]
    const nodes: Node[] = [
      {
        id: "ground",
        kind: "box",
        size: [width, h, depth],
        center: [west + width / 2, h / 2, north + depth / 2],
        fill: "frame",
        params: { ...p, h },
      },
      { ...cover("roof", bays, { ...p, holes: p.upper ? [cut] : [] }), transform: { translate: [0, h, 0] } },
    ]
    if (p.upper) {
      const top = h + Math.max(16, Math.round(p.rise > 0 ? p.rise : run * 0.78) + 9)
      nodes.push({
        id: "lantern",
        kind: "box",
        fill: "frame",
        params: { a, b, h: top - h, upperFloor: 1, upper: 1 },
        size: [2 * a + 5, top - h, 2 * b + 5],
        center: [0.5, (top - h) / 2, 0.5],
        transform: { translate: [0, h, 0] },
      })
      nodes.push({
        ...cover("cap", [[-a - 3, -b - 3, a + 3, b + 3]], { tone: p.tone }),
        transform: { translate: [0, top, 0] },
      })
    }
    return nodes
  },
})
