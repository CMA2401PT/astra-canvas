import { defineBuilding, type Sample } from "astra-canvas"

// 剑与宝箱 B2 全件 19×28×16，取 Z=5 剑身剖面与 Z=8 箱盖剖面
// 青羊毛和金色陶块围成箱体，砂岩台阶叠出圆盖。石英剑刃在 Z=5、X=10–12 穿过屋脊，Y=21 的护手横跨九格。
const defaults = { width: 15, depth: 9, body: 7, blade: 5, open: 1, tone: 0 }
const limit = (v: number, l: number, h: number) => Math.min(h, Math.max(l, Math.round(v)))
export function hoardPlan(options: Partial<typeof defaults> = {}) {
  const p = { ...defaults, ...options },
    a = limit((p.width - 1) / 2, 6, 14),
    b = limit((p.depth - 1) / 2, 4, 9)
  const body = limit(p.body, 7, 15),
    blade = limit(p.blade, 4, 19),
    rise = Math.round((b + 1) * 0.8)
  const crest = body + 1 + rise,
    guard = crest + blade,
    arm = Math.round(a * 0.6)
  const pommel = guard + 4 + Math.round(arm * 0.45)
  return {
    a,
    b,
    body,
    rise,
    crest,
    guard,
    arm,
    pommel,
    tone: +!!p.tone,
    open: +!!p.open,
    front: b + 2,
    width: 2 * a + 3,
    depth: 2 * b + 4,
    height: pommel + 2,
  }
}

function form({ local, params: p }: Sample) {
  const [u, y, z] = local.map(Math.floor),
    x = Math.abs(u),
    v = Math.abs(z)
  const { a, b, body, rise, crest, guard, arm, pommel, tone, open } = p
  const gem = tone ? "garnet" : "aqua",
    cloth = tone ? "ruby" : "azure",
    stone = tone ? "dark" : "sand"
  if (y > crest) {
    if (v > 1) return
    const h = y - guard
    if (Math.abs(y - pommel) <= 1 && x + v + Math.abs(y - pommel) <= 1)
      return y === pommel && !x ? gem : "gold"
    if (x + v <= 1 && Math.abs(h) <= 1) return v ? gem : "gold"
    if (v) return
    if (h < 0 && x <= 1) return x ? "quartz" : "iron"
    if (x === 2 && h === -1) return "bronze"
    if (x <= arm && (h === 0 || (h === 1 && x >= arm - 1))) return x === arm ? "gold" : "bronze"
    if (x === arm && h === 2) return gem
    if (!x && h > 0) return h % 3 ? "grip" : "gold"
    return
  }
  if (!y) {
    if (x <= a && v <= b) return x === a || v === b ? "ochre" : "board"
    if (z > b && x <= 2 && open) return "board"
    if (x >= a - 1 && v >= b - 1 && v <= b + 1) return "bronze"
    return
  }
  // 锁牌从圆盖扣到门楣上，左、右各一条金箍。
  const lock = y - body
  if (z === b + 2) {
    if (lock === -3 && x <= 1) return "gold"
    if (x > 2 || Math.abs(lock) > 2 || x + Math.abs(lock) > 3) return
    if ((!x && lock <= 1 && lock >= -2) || (x === 1 && !lock)) return "coal"
    return x === 2 || Math.abs(lock) === 2 ? "gold" : "ochre"
  }
  const strap = x === a - 1 || x === a - 2
  if (y >= body) {
    const cap = (d: number) => body + 1 + Math.round(rise * Math.sqrt(Math.max(0, 1 - (d / (b + 1)) ** 2)))
    const top = cap(v)
    if (y > top) return
    if (y === body) return strap ? "gold" : x === a + 1 || v === b + 1 ? "bronze" : "grip"
    // 每列包到下一列的顶面，保留弧边而不漏出缝隙。
    if (y >= cap(v + 1) || x >= a) {
      if (strap) return y === top ? "gold" : "ochre"
      if (x === a + 1 && y === top) return tone ? "obsidian" : "slab"
      if (x === a + 1 && v <= 1 && y === body + 2) return gem
      return stone
    }
    return
  }
  if (z >= b && open && x <= 1 && lock < -2) return
  if (z === b + 1 && open && x === 2) return y === 2 ? "gold" : stone
  if (x >= a - 2 && v >= b - 1) {
    if (y === 1 || y === body - 1) return "gold"
    if ((x === a + 1 && v === b) || (v === b + 1 && x === a - 1))
      return y === Math.floor(body / 2) ? gem : "bronze"
    return "ochre"
  }
  if (x === a + 1 || v === b + 1) {
    if (v === b + 1 && a >= 9) {
      const crest = Math.abs(x - Math.floor(a / 2)) + Math.abs(y - Math.floor(body / 2))
      if (crest <= 1) return crest ? "gold" : gem
      if (crest === 2 && body > 7) return "bronze"
    }
    if (y === 1) return stone
    return
  }
  if (x === a || v === b) {
    if (y === 1 || y === body - 1) return "ochre"
    if (y === 2 || y === body - 2) return stone
    if ((x === a && v <= 1) || (v === b && x === a - 3)) return "window"
    return cloth
  }
  if (z === 1 - b && y <= 2) return x === a - 1 ? "glow" : x % 3 ? "book" : "loot"
  if (x === a - 1 && v <= 1 && y === 1) return "loot"
}
export default defineBuilding({
  name: "金匣 · 剑脊宝阁",
  namespace: "shared-glade-hoard",
  params: defaults,
  environment: "ink",
  cameras: [
    {
      id: "front",
      name: "正面",
      eye: [38, 39, 70],
      target: [0, 13, 0],
      ortho: 33,
      fov: 42,
      rect: [0, 0, 0.7, 1],
    },
    {
      id: "side",
      name: "侧面",
      eye: [-70, 91, -35],
      target: [0, 13, 0],
      ortho: 41,
      fov: 42,
      rect: [0.7, 0, 0.3, 1],
    },
  ],
  palette: {
    sand: { name: "砂岩", color: "#f0d79e" },
    slab: { name: "浅色盖檐", color: "#e7ce98", shape: "slab" },
    quartz: { name: "剑刃", color: "#f8f4e9" },
    azure: { name: "青呢", color: "#0e7e84" },
    aqua: { name: "蓝宝石", color: "#4ce4ee" },
    gold: { name: "包金", color: "#f2bc35" },
    bronze: { name: "青铜环", color: "#b0764e" },
    ochre: { name: "金陶", color: "#c98834" },
    window: { name: "琥珀窗", color: "#ffc869" },
    glow: { name: "宝光", color: "#dff4dc", glow: 0.5 },
    coal: { name: "锁孔", color: "#271f2c" },
    iron: { name: "护刃", color: "#97989c" },
    grip: { name: "皮柄", color: "#693f2d" },
    board: { name: "木底", color: "#a3733e" },
    loot: { name: "藏宝箱", color: "#a16c38" },
    book: { name: "书架", color: "#a87646" },
    dark: { name: "乌钢", color: "#49494d" },
    garnet: { name: "赤玉", color: "#bc262d" },
    ruby: { name: "绯红呢", color: "#8a2030" },
    obsidian: { name: "墨檐", color: "#38323f", shape: "slab" },
  },
  fills: { shape: { name: "箱锁、拱盖与宝剑", preview: "sand", apply: form } },
  build({ params }) {
    const p = hoardPlan(params),
      { width, height, depth } = p
    return [
      {
        id: "hoard",
        kind: "box",
        params: p,
        fill: "shape",
        size: [width, height, depth],
        center: [0.5, height / 2, 1],
      },
    ]
  },
})
