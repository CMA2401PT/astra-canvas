import { defineBuilding, type Sample } from "astra-canvas"

// 赛博朋克城 B189 的前缘、叶片、玻璃、背光都在不同深度。以背光层中央格为锚点，向 +Z 突出。
const defaults = { diameter: 19, depth: 8, blades: 8, tone: 0 }
const limit = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(Math.round(n), hi))

export function irisPlan(p: Partial<typeof defaults> = {}) {
  const o = { ...defaults, ...p }
  const r = limit((o.diameter - 1) / 2, 6, 24),
    depth = limit(o.depth, 6, 19)
  return { diameter: 2 * r + 1, r, depth, blades: limit(o.blades, 0, 12), tone: limit(o.tone, 0, 2) }
}

const colors = [
  ["amber", "ochre", "sun"],
  ["cyan", "blue", "sky"],
  ["red", "coral", "rose"],
]

function turbine({ local, params: { r, depth, blades, tone } }: Sample) {
  const [x, y, z] = local.map(Math.floor)
  const [rim, trim, glass] = colors[tone]
  const radius = Math.hypot(x, y)
  const bore = r * 0.59,
    ring = r * 0.77,
    boss = Math.max(1, Math.round(r / 7))
  const angle = Math.atan2(y, x)
  const bolt = Math.abs(Math.sin(4 * angle))
  const vaneZ = Math.max(3, Math.round((depth - 1) * 0.42))
  if (!z) return radius <= bore ? "lamp" : undefined
  if (z === depth - 1) return Math.abs(radius - ring) <= 0.75 ? (bolt < 0.55 ? rim : trim) : undefined
  if (z === depth - 2)
    return radius >= ring - 0.76 && radius <= r - 0.6 ? (bolt < 0.19 ? "collar" : "case") : undefined
  if (radius <= bore) {
    if (z === 1) return glass
    if (!blades || z > vaneZ) return
    if (radius <= boss + 0.4) return z === vaneZ ? (radius <= boss * 0.42 ? "lamp" : rim) : "rimSteel"
    // 大直径叶片有后掠量。最窄处至少半格，避免小窗漏掉斜向的叶片。
    const turn = (Math.max(0, r - 9) * 0.04 * (radius - boss)) / (bore - boss)
    const d = (Math.abs(Math.sin((angle - turn) * blades * 0.5)) * radius * 2) / blades
    if (d <= 0.5 + Math.max(0, r - 9) * 0.026) return z === vaneZ ? "blade" : "rimSteel"
    return
  }
  if (radius < ring - 0.72) {
    if (z <= vaneZ + 1) return z === vaneZ + 1 ? "steel" : "blade"
    return
  }
  if (z < vaneZ || radius > r + 0.35) return
  if (z === vaneZ && radius >= ring + 0.3) return bolt < 0.22 ? "rimSteel" : "collar"
  if (bolt < 0.25) return z === depth - 3 && radius < r - 0.55 ? "steel" : "collar"
  return radius > r - 0.95 && z % 4 === 0 && depth > 9 ? "rimSteel" : "case"
}

export default defineBuilding({
  namespace: "shared-flux-iris",
  name: "星环 · 涡轮灯窗",
  environment: "ink",
  params: defaults,
  cameras: [
    {
      id: "front",
      name: "琥珀灯窗",
      eye: [25, 15, 45],
      target: [0.5, 0.5, 4],
      ortho: 23,
      fov: 45,
      rect: [0, 0, 1, 1],
    },
    {
      id: "wide",
      name: "舷侧涡轮",
      eye: [31, 18, 57],
      target: [0.5, 0.5, 6],
      ortho: 41,
      fov: 45,
      rect: [0, 0, 1, 1],
    },
  ],
  palette: {
    lamp: { name: "环形背光", color: "#e1fffc", glow: 0.75, java: "minecraft:sea_lantern" },
    amber: { name: "明黄", color: "#ffbc09", java: "minecraft:yellow_concrete" },
    ochre: { name: "赭黄", color: "#ce8019", java: "minecraft:yellow_terracotta" },
    sun: {
      name: "琥珀罩",
      color: "#ffdc47",
      opacity: 0.42,
      pattern: "glass",
      java: "minecraft:yellow_stained_glass",
    },
    cyan: { name: "湖蓝", color: "#3dcde2", java: "minecraft:light_blue_concrete" },
    blue: { name: "靛蓝", color: "#3b638f", java: "minecraft:blue_terracotta" },
    sky: {
      name: "天青罩",
      color: "#89cdee",
      opacity: 0.42,
      pattern: "glass",
      java: "minecraft:light_blue_stained_glass",
    },
    red: { name: "绯红", color: "#a93327", java: "minecraft:red_concrete" },
    coral: { name: "珊瑚", color: "#fc7437", java: "minecraft:orange_concrete" },
    rose: {
      name: "红玉罩",
      color: "#ff5133",
      opacity: 0.5,
      pattern: "glass",
      java: "minecraft:red_stained_glass",
    },
    case: { name: "安山岩机壳", color: "#88898b", java: "minecraft:polished_andesite" },
    steel: { name: "铁圈", color: "#d4d4d8", java: "minecraft:iron_block" },
    blade: { name: "涡扇叶片", color: "#a5a7aa", java: "minecraft:light_gray_concrete" },
    rimSteel: { name: "后盖", color: "#505054", java: "minecraft:gray_concrete" },
    collar: { name: "铆带", color: "#505b5c", java: "minecraft:cyan_terracotta" },
  },
  fills: { turbine: { name: "分层灯罩和辐条", preview: "case", apply: turbine } },
  build({ params }) {
    const p = irisPlan(params)
    return [
      {
        id: "window",
        kind: "box",
        size: [p.diameter, p.diameter, p.depth],
        center: [0.5, 0.5, p.depth / 2],
        fill: "turbine",
        params: p,
      },
    ]
  },
})
