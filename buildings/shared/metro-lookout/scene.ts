import { defineBuilding, type Sample } from "astra-canvas"

const limit = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.round(v)))

// 阿巴拉契亚战役 B19。主塔截面由八格收到六格，y=41 伸出十二格的瞭望平台。
const defaults = { span: 9, stages: 3, snow: 1 }
export function lookoutPlan(options: Partial<typeof defaults> = {}) {
  const p = { ...defaults, ...options }
  const r = limit((p.span - 1) / 2, 3, 6),
    stages = limit(p.stages, 1, 6)
  const waist = 2 * r * stages,
    deck = waist + 2 * (r - 1) + 2,
    ledge = r + 2
  const ridge = deck + 6 + Math.floor((r + 1) / 2)
  return {
    r,
    stages,
    waist,
    deck,
    ledge,
    ridge,
    width: 2 * ledge + 1,
    height: ridge + 6,
    ladderZ: 0,
    snow: +!!p.snow,
  }
}

function tower({ local, params: { r, waist, deck, ledge, ridge, snow } }: Sample) {
  const [u, y, v] = local.map(Math.floor)
  const x = Math.abs(u),
    z = Math.abs(v),
    a = Math.max(x, z),
    b = Math.min(x, z)
  const upper = r - 1
  if (y <= deck) {
    if (!y && v >= 0 && v <= r && x <= 1) return "deck"
    if (!u && v === -1) return "post"
    if (!a) return y ? "ladder" : "rock"
    if (y === deck) {
      if (a > ledge || a + b > ledge * 2 - 2) return
      return a === ledge || b === upper ? "frame" : "deck"
    }
    if (y === deck - 1 && a <= r + 1 && b === upper) return "post"
    if (y === deck - 2 && a === r && b === upper) return "brace"
    if (y === deck - 2 && a === r + 1 && !b) return "lamp"
    if (y === deck - 1 && a === r + 1 && !b) return "frame"
    if (y === waist && a <= r && (b === upper || a >= upper)) return "frame"
    const w = y > waist ? upper : r
    if (a !== w) return
    const t = y > waist ? y - waist - 1 : y % (2 * r)
    if (b === w) return !y ? "rock" : y === waist + 1 || y === deck - 1 ? "collar" : "post"
    if (!y) return "rock"
    if (v === r && x <= 1 && y <= 4) return
    if (!t) return "frame"
    // 对角撑两格厚，中央交接处加深色木楔。
    const diamond = y < waist && Math.floor(y / (2 * r)) % 2 === 1
    const offset = diamond ? w - Math.abs(t - w) : Math.abs(t - w)
    if (!b && !offset) return "frame"
    if (b === offset || b + 1 === offset) return "brace"
    return
  }
  const h = y - deck
  if (h === 1 && a <= ledge && a + b <= ledge * 2 - 2) {
    if (a + b === ledge * 2 - 2 && a === b) return "collar"
    if (a === ledge || a + b >= ledge * 2 - 3) return "rail"
    if (v === -upper + 1 && x < upper) return x === upper - 1 ? "crate" : "table"
  }
  if (h <= 4 && a === upper) {
    if (b === upper) return "post"
    if (v > 0 && z === upper && x <= 1 && h <= 3) return
    if (h === 1 || h === 4) return "brace"
    return b && b % 3 === 0 ? "post" : "glass"
  }
  if (h === 4 && a === 0) return "warning"
  if (h === 4 && a === r && b === upper) return "lamp"
  if (h === 5 && a <= r) return b === upper || a === r ? "post" : "deck"
  if (a <= r + 1) {
    const top = 6 + Math.floor((r + 1 - a) / 2)
    if (h === top) return snow && (a === r + 1 || a % 2 !== (r + 1) % 2) ? "snow" : snow ? "deck" : "copper"
    if (h === top - 1) return a === r + 1 ? "half" : "frame"
  }
  if (!a && y > ridge) return y === ridge + 5 ? "warning" : "rod"
  if (!v && u > 0 && u <= r - 1 && y >= ridge + 2 && y <= ridge + 3) return u % 3 === 2 ? "snow" : "flag"
}
export default defineBuilding({
  namespace: "shared-metro-lookout",
  name: "霜杉 · 折撑瞭望台",
  environment: "ink",
  params: defaults,
  palette: {
    rock: { name: "石础", color: "#858185", java: "minecraft:cobblestone" },
    post: { name: "云杉桩", color: "#512f17", java: "minecraft:spruce_log" },
    frame: { name: "横枋", color: "#5b311d", java: "minecraft:dark_oak_wood" },
    deck: { name: "平台", color: "#a57044", java: "minecraft:spruce_planks" },
    brace: { name: "撑木", color: "#be9863", java: "minecraft:stripped_oak_wood" },
    collar: { name: "铜箍", color: "#9e5d3c", java: "minecraft:waxed_cut_copper" },
    ladder: { name: "爬梯", color: "#a88457", java: "minecraft:ladder[facing=south]", shape: "fence" },
    lamp: { name: "暖灯", color: "#fce8a5", java: "minecraft:lantern[hanging=true]", glow: 0.8 },
    rail: { name: "护栏", color: "#55382c", java: "minecraft:dark_oak_fence", shape: "fence" },
    crate: { name: "望哨箱", color: "#a17143", java: "minecraft:barrel" },
    table: { name: "木凳", color: "#906238", java: "minecraft:spruce_slab", shape: "slab" },
    glass: {
      name: "烟窗",
      color: "#d9b571",
      java: "minecraft:yellow_stained_glass_pane",
      pattern: "glass",
      opacity: 0.52,
    },
    snow: { name: "积雪", color: "#edf8ff", java: "minecraft:snow_block" },
    copper: { name: "青瓦", color: "#4e9488", java: "minecraft:waxed_weathered_cut_copper" },
    half: { name: "檐边", color: "#ad8761", java: "minecraft:spruce_slab[type=top]", shape: "slab" },
    rod: { name: "风向杆", color: "#939494", java: "minecraft:iron_bars", shape: "fence" },
    warning: { name: "标灯", color: "#fbf6b0", java: "minecraft:ochre_froglight", glow: 0.8 },
    flag: { name: "信号旗", color: "#ba2025", java: "minecraft:red_wool" },
  },
  cameras: [
    {
      id: "front",
      name: "层架与观察室",
      eye: [52, 40, 78],
      target: [0.5, 20, 0.5],
      ortho: 49,
      fov: 42,
      rect: [0, 0, 1, 1],
    },
  ],
  fills: { tower: { name: "层架与观察室", preview: "post", apply: tower } },
  build({ params }) {
    const p = lookoutPlan(params)
    return [
      {
        id: "tower",
        kind: "box",
        fill: "tower",
        params: p,
        size: [p.width, p.height, p.width],
        center: [0.5, p.height / 2, 0.5],
      },
    ]
  },
})
