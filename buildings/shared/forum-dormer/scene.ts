import { defineBuilding, type Sample } from "astra-canvas"
import { clamp } from "../forum-portico/stone.ts"

// 巨人花园修复版 B20 朝 -Z 的小山墙绕 X=7 展开，桦木包边在绿陶瓦前一格。
const defaults = { radius: 5, run: 3, knee: 6, tone: 0 }
export function dormerPlan(options: Partial<typeof defaults> = {}) {
  const p = { ...defaults, ...options }
  const r = clamp(p.radius, 4, 10),
    d = clamp(p.run, 2, 7),
    h = clamp(p.knee, 5, 10)
  return { r, d, h, tone: +!!p.tone, width: 2 * r + 3, depth: 2 * d + 1, height: h + r + 3 }
}

function dormer({ local, params: p }: Sample) {
  const [u, y, z] = local.map(Math.floor)
  const { r, d, h, tone } = p
  const x = Math.abs(u),
    front = d - z,
    pitch = h + r - x,
    t = y - pitch
  // 前层两笔卷草。一笔从坡脚起翘，另一笔过脊反折。
  if (!front) {
    if ((x === 0 && t === 2) || (x === 2 && t === 3)) return "tip"
    if (x === 0 && t === 0) return "light"
    if (x <= 1 && t > 0 && t <= x + 1) return "birch"
    if (x === 2 && t === 2) return "birch"
    if ((x === r && t === 1) || (x === r + 1 && t === 2)) return "tip"
    if (t === 0 && x > 2 && x < r) return u < 0 ? "left" : "right"
    if (t === 0 || t === -1) return "birch"
    if (x <= r - 3 && y === 1) return "tip"
    return
  }
  if (t > 0) return
  if (t >= -1) {
    if (x === r + 1 && t === -1) return "birch"
    if (!x || (!t && (front === 1 || front === 2 * d || (x * 7 + front) % 9 === 2)))
      return tone ? "copper" : "moss"
    return tone ? "tile" : "olive"
  }
  // 窗花退两格，窗槛向前挑，背面敞开接主楼。
  if (front === 1) {
    if (y === 1 && x <= r - 2) return "birch"
    if (y === 2 && x <= r - 3) return x % 3 === 0 ? "blossom" : "leaf"
    if ((x === r - 2 && y >= 2) || (t === -2 && x < r - 2)) return "bark"
    if (x === r - 1 && y === h - 2) return "birch"
    return
  }
  if (x > r - 2) {
    if (x !== r - 1) return
    if (y === h - 2) return "bark"
    if (y === h - 3 && (front === 2 || front === 2 * d)) return "oak"
    return
  }
  if (!y) return x === r - 2 || front === 2 ? "bark" : "oak"
  if (x === r - 2) {
    if (y === 1 || y === h - 2) return "birch"
    if ((front - 2) % 4 === 0 || front === 2 * d || y === h - 1) return "bark"
    return "oak"
  }
  if (front !== 2) return
  if (y === 1 || t === -2) return "oak"
  const flower = x + Math.abs(y - h)
  if (!flower) return "light"
  if (flower === 1 || (y === h && x > 1) || x % 4 === 0) return "birch"
  return tone ? "blue" : "amber"
}

export default defineBuilding({
  namespace: "shared-forum-dormer",
  name: "松糖 · 卷草老虎窗",
  environment: "ink",
  params: defaults,
  palette: {
    bark: { name: "黑栎", color: "#4d3521", java: "minecraft:dark_oak_wood" },
    oak: { name: "蜜栎", color: "#b08c50", java: "minecraft:oak_planks" },
    birch: { name: "桦木雕线", color: "#e1ca88", java: "minecraft:birch_planks" },
    left: { name: "左卷", color: "#e1ca88", java: "minecraft:birch_stairs[facing=east,half=bottom]" },
    right: { name: "右卷", color: "#e1ca88", java: "minecraft:birch_stairs[facing=west,half=bottom]" },
    tip: { name: "卷梢", color: "#e1ca88", shape: "slab", java: "minecraft:birch_slab[type=bottom]" },
    olive: { name: "橄榄绿陶", color: "#515925", java: "minecraft:green_terracotta" },
    moss: { name: "苔绿脊", color: "#708d45", java: "minecraft:lime_terracotta" },
    tile: { name: "朱砂陶", color: "#9a4939", java: "minecraft:red_terracotta" },
    copper: { name: "赤铜脊", color: "#c77352", java: "minecraft:waxed_cut_copper" },
    blue: {
      name: "天青",
      color: "#41b1db",
      pattern: "glass",
      opacity: 0.7,
      java: "minecraft:light_blue_stained_glass",
    },
    amber: {
      name: "蜜蜡",
      color: "#e69331",
      pattern: "glass",
      opacity: 0.7,
      java: "minecraft:orange_stained_glass",
    },
    light: { name: "日光石", color: "#f2d08a", glow: 0.6, java: "minecraft:ochre_froglight" },
    blossom: { name: "春花", color: "#e99999", java: "minecraft:flowering_azalea_leaves[persistent=true]" },
    leaf: { name: "春叶", color: "#78a363", java: "minecraft:azalea_leaves[persistent=true]" },
  },
  fills: { window: { name: "木构与绿陶卷檐", preview: "birch", apply: dormer } },
  cameras: [
    {
      id: "small",
      name: "小窗",
      eye: [-54, 38, 92],
      target: [0, 6, 0],
      ortho: 16.5,
      fov: 42,
      rect: [0, 0, 0.6, 1],
    },
    {
      id: "large",
      name: "长窗",
      eye: [66, 46, 84],
      target: [0, 8, 0],
      ortho: 25,
      fov: 42,
      rect: [0.6, 0, 0.4, 1],
    },
  ],
  build({ params }) {
    const p = dormerPlan(params)
    return [
      {
        id: "gable",
        kind: "box",
        fill: "window",
        params: p,
        size: [p.width, p.height, p.depth],
        center: [0.5, p.height / 2, 0.5],
      },
    ]
  },
})
