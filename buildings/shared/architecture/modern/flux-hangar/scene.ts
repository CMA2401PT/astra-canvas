import { defineBuilding, type Sample, type Node } from "astra-canvas"
import iris from "../../../parts/special/flux-iris/scene.ts"

// 命运科技机库 B1 的 244 格门面以八块 23 格门扇和中缝分隔，
// 侧肋每 46 格一道。换到 +Z 正门后按横跨重定开间，两端各留独立弧肩。
const defaults = { span: 49, bays: 5, open: 1, tone: 0, vents: 0 }
const limit = (n: number, a: number, b: number) => Math.max(a, Math.min(b, Math.round(n)))
export function hangarPlan(options: Partial<typeof defaults> = {}) {
  const p = { ...defaults, ...options }
  const r = limit((p.span - 1) / 2, 16, 46),
    bays = limit(p.bays, 1, 10),
    pitch = Math.round((3 * r) / 8)
  const core = Math.floor((pitch * bays) / 2),
    end = Math.round(0.83 * r),
    half = core + end
  const door = Math.round(0.765 * r),
    leg = Math.round(0.43 * r),
    clear = Math.round(0.69 * r)
  const deck = Math.round(1.08 * r),
    tone = limit(p.tone, 0, 2),
    open = Number(!!p.open)
  const diameter = 2 * Math.floor(0.39 * r) + 1
  const vents = limit(p.vents, 0, Math.min(4, Math.floor((2 * core - 1) / (diameter + 3))))
  const depth = limit(r / 4, 6, 12)
  const slots = Array.from({ length: vents }, (_, i) => Math.round(((2 * i + 1 - vents) * core) / vents))
  return {
    r,
    bays,
    pitch,
    core,
    end,
    half,
    door,
    leg,
    clear,
    deck,
    tone,
    open,
    diameter,
    vents,
    slots,
    fanDepth: depth,
    width: 2 * r + 1,
    length: 2 * half + 1,
    height: deck + (vents ? depth + 1 : 2),
  }
}

const colors = ["blue", "orange", "green"]
function hangar({ local, params }: Sample) {
  const { r, bays, core, end, half, door, leg, clear, deck, open, tone } = params
  const [u, y, v] = local.map(Math.floor)
  const x = Math.abs(u),
    z = Math.abs(v),
    behind = half - z,
    inside = z <= core
  const accent = colors[tone]
  const slot = Math.round((Math.abs(v + core) * bays) / (2 * core))
  const gap = inside
    ? Math.abs(v + core - Math.round((slot * 2 * core) / bays))
    : Math.abs(z - core - Math.round(end * 0.5))
  const frame = behind <= 1 || Math.abs(z - core) <= 1,
    rib = frame || gap === 0
  const side = Math.round(0.74 * r)
  const shin = frame ? r : inside ? side : Math.round(0.82 * r)
  if (!y) {
    if (x > shin) return
    if (x === door - 3 || (!x && z % 8 < 4)) return "stripe"
    if (x === door - 2) return v % 5 === 0 ? "light" : "black"
    return x % 8 === 0 || v % 8 === 0 ? "plate" : "skin"
  }
  // 正面沿门轴留出无遮挡的开口，两端的门套与屋架共用一条斜线。
  if (behind <= 2) {
    const insideDoor = x <= door && y <= clear - Math.max(0, x - door + Math.round(0.14 * r))
    if (insideDoor) {
      if (open && v > 0) return
      if (behind === 2)
        return Math.abs((Math.round((x * 4) / door) * door) / 4 - x) <= 0.5 ? "black" : "plate"
      if (behind === 1 && u === 0) return "black"
      return
    }
    if (x <= door + 1 && y <= clear + 1 - Math.max(0, x - door + Math.round(0.14 * r))) {
      if (behind === 1 || behind === 2) return "black"
      if (x === door + 1 && y < clear - 4) return y % 6 === 0 ? "light" : accent
      return
    }
    const edge = Math.min(r - (behind === 2 ? 0 : Math.floor(y / 7)), Math.round(1.5 * r) - y)
    if (x > edge || y > deck + 1) return
    if (behind === 0) {
      const m = deck - y,
        radius = Math.round(0.14 * r)
      if (m >= 1 && m <= radius + 2 && x <= radius + 2 - m) {
        if (m === 1 || x === radius + 2 - m) return "black"
        return x === 0 && m === 3 ? "light" : m < 4 ? "steel" : accent
      }
      if (x === edge || y === deck + 1) return "case"
      if (x >= r - 3 && y <= 4) return y === 3 ? "steel" : accent
      if (y === clear + 2 && x <= door - 5 && x % 6 === 0) return "lamp"
      return
    }
    return behind === 1 ? "skin" : "case"
  }

  // 外壳到腰线处向内回收，露出登机口及两侧承重柱。
  if (y < leg) {
    const extent = behind === 3 ? r : shin + (rib && !frame ? 2 : 0)
    if (x > extent || x < (frame ? side : shin) - 1) return
    if (!frame && gap > 1 && y === 2 && x === shin) return "plate"
    if (behind === 3) return "plate"
    if (rib && y <= 3) return y === 3 ? "steel" : accent
    if (rib) return x === extent ? "skin" : "plate"
    if (x === shin - 1) return y === leg - 2 ? "black" : y < 3 ? "plate" : "shadow"
    if (y === leg - 1) return accent
    if (y === leg - 3 && gap % 3 === 0) return "lamp"
    if (y === leg - 4 && gap === 2) return "stripe"
    return
  }
  if (y <= leg + 1) {
    if (x < side - 1) return
    if (x === r && y === leg) return z % 7 === 2 ? "light" : "steel"
    return y === leg + 1 ? "shadow" : "skin"
  }
  // 两肩用连续折坡；中段仪表坡收进，再托一层带着陆标线的平甲板。
  const panel = Math.round(0.58 * r),
    slope = Math.round(1.47 * r) - x
  const top =
    inside && x <= panel
      ? deck + Number(frame)
      : Math.min(frame ? deck + 1 : deck - 1, slope + (frame ? 2 : 0))
  if (y > top) return
  const s = top - y
  if (inside && !frame && x <= panel) {
    if (!s) {
      if (x === panel || Math.abs(z - core) === 2) return "case"
      if ((x === panel - 2 && z >= core - 6) || (z === core - 3 && x >= panel - 5)) return "steel"
      if (x === panel - 4 && z === core - 5) return "stripe"
      if (x === Math.round(0.38 * r)) return gap === 0 ? "lamp" : "plate"
      if (x === Math.round(0.12 * r * Math.sin((Math.PI * z) / core))) return "shadow"
      return "skin"
    }
    if (x === panel && y >= slope - 1)
      return s === 1 ? "plate" : gap === 0 ? "case" : s === 2 ? "black" : accent
    if (s === 1) return x % 7 === 0 ? "shadow" : "case"
    if (s === 2 && x % 7 === 0 && gap === 0) return "lamp"
    return
  }
  if (frame && x <= panel && y >= slope - 2) return s === 0 ? "plate" : "case"
  if (s > 1 + Number(rib) && x < r) return
  if (rib) {
    if (frame) return s === 0 ? "plate" : "case"
    return s === 0 ? accent : "shadow"
  }
  if (s === 1) return "case"
  if (inside) {
    const line = y - leg
    return line === 3 || line === 5 ? "shadow" : line === 4 ? "plate" : "skin"
  }
  if (x >= Math.round(0.56 * r) && x <= Math.round(0.8 * r) && gap >= 2 && behind > 3 && z > core + 3)
    return (x + z) % 4 === 0 ? "glass" : "panel"
  return x <= r * 0.38 ? "plate" : "skin"
}

export default defineBuilding({
  namespace: "shared-flux-hangar",
  name: "拓翼 · 分舱机库",
  environment: "ink",
  params: defaults,
  palette: {
    case: { name: "安山岩边梁", color: "#82818a", java: "minecraft:andesite" },
    plate: { name: "磨光装甲", color: "#787981", java: "minecraft:polished_andesite" },
    skin: { name: "雾银面板", color: "#b2b3b8", java: "minecraft:smooth_stone" },
    shadow: { name: "深灰舱门", color: "#515461", java: "minecraft:gray_concrete" },
    black: { name: "门缝", color: "#34353e", java: "minecraft:deepslate_tiles" },
    blue: { name: "钴蓝", color: "#3442a4", java: "minecraft:blue_concrete" },
    orange: { name: "警示橙", color: "#e66822", java: "minecraft:orange_concrete" },
    green: { name: "松石", color: "#15879b", java: "minecraft:cyan_concrete" },
    stripe: { name: "跑道黄线", color: "#eca91f", java: "minecraft:yellow_concrete" },
    light: { name: "冰蓝导灯", color: "#deffff", glow: 0.8, java: "minecraft:sea_lantern" },
    lamp: { name: "暖白导灯", color: "#fff8de", glow: 0.8, java: "minecraft:ochre_froglight" },
    steel: { name: "银带", color: "#d4d5da", java: "minecraft:iron_block" },
    glass: { name: "靛色电池板", color: "#373b64", java: "minecraft:blue_terracotta" },
    panel: { name: "太阳能板", color: "#343553", java: "minecraft:polished_blackstone" },
  },
  cameras: [
    {
      id: "door",
      name: "机首",
      rect: [0, 0, 1, 1],
      eye: [136, 94, 140],
      target: [0, 13, 0],
      ortho: 82,
      fov: 40,
    },
    {
      id: "roof",
      name: "甲板",
      rect: [0, 0, 1, 1],
      eye: [157, 172, 163],
      target: [0, 17, 0],
      ortho: 123,
      fov: 40,
    },
  ],
  fills: { hull: { name: "折坡梁架与分舱", preview: "skin", apply: hangar } },
  build({ params, place }) {
    const { slots, ...p } = hangarPlan(params)
    const nodes: Node[] = [
      {
        id: "shell",
        kind: "box",
        size: [p.width, p.deck + 2, p.length],
        center: [0.5, (p.deck + 2) / 2, 0.5],
        fill: "hull",
        params: p,
      },
    ]
    for (const [i, z] of slots.entries()) {
      const fan = { diameter: p.diameter, depth: p.fanDepth, blades: 8, tone: p.tone === 1 ? 2 : 1 }
      nodes.push(
        place("fan-" + i, iris, {
          params: fan,
          transform: { rotate: [-90, 0, 0], translate: [0, p.deck + 1, z + 1] },
        }),
      )
    }
    return nodes
  },
})
