import { defineBuilding, type Node, type Sample } from "astra-canvas"

// 《樱花之灵寺》B2 局部 x=24..106，每两格一级。栏轴 z=13/45，六对幡杆
// 从 x=34 到 89，间隔 11。中线 z=29 的石英菱花每 8 格合拢一次。
const defaults = { rise: 41, width: 35, spacing: 11, tone: 0 }

// 原点为下平台中央地砖，沿 -Z 上行。width 含旗幅，height 含杆帽。
// 上平台地砖位于 (0, rise, -run)。tone 为 0 朱幡，1 青幡。
export function stairPlan(options: Partial<typeof defaults> = {}) {
  const { rise, width, spacing, tone } = { ...defaults, ...options }
  if (!Number.isInteger(rise) || rise < 5 || rise > 64) throw Error("升高应为 5 至 64 格")
  if (!Number.isInteger(width) || width < 15 || width > 49 || !(width % 2))
    throw Error("总宽应为 15 至 49 的奇数")
  if (!Number.isInteger(spacing) || spacing < 8 || spacing > 18) throw Error("幡距应为 8 至 18 格")
  if (tone !== 0 && tone !== 1) throw Error("幡色应为 0 或 1")
  const run = rise * 2
  const rail = (width - 3) / 2
  const mast = Math.min(19, 12 + Math.floor(rail / 2))
  const pairs = Math.max(1, 1 + Math.floor((run - 2 * (spacing - 1)) / spacing))
  // 上端退一间，余量留给山脚。短梯只有一对幡时居中。
  const last = pairs === 1 ? rise : run - spacing + 1
  const poles = Array.from({ length: pairs }, (_, i) => last - spacing * (pairs - 1 - i))
  const height = Math.max(rise + 5, 1 + Math.floor(last / 2) + mast)
  return { width, rise, run, depth: run + 1, height, rail, mast, poles, tone, spacing }
}

function stonework({ local, params: { rail, spacing } }: Sample) {
  const [u, y, z] = local.map(Math.floor)
  const x = Math.abs(u),
    d = -z,
    edge = rail - x
  const top = Math.ceil(d / 2),
    half = d % 2
  const h = top - y
  if (edge === 0 && h < 0) {
    if (h === -1) return d % 4 === 0 ? "seal" : "wall"
    if (h === -2) return half ? "cap" : "stone"
    return
  }
  if (h < 0) return
  if (!h) {
    const diamond = Math.ceil(Math.abs((d % 8) - 4) / 2)
    if (x === diamond) return half ? "pearlStep" : "pearl"
    if (x === 0 && diamond === 2) return half ? "smoothStep" : "smooth"
    if (edge === 2 || (rail >= 12 && x === 4)) return half ? "darkStep" : "dark"
    if (edge === 1 || edge === 3 || (rail >= 12 && x === 5)) return half ? "smoothStep" : "smooth"
    return half ? "cap" : "stone"
  }
  // 台侧按开间收成逐级悬挑的石梁，梯腹只在踏步背后加一层。
  if (edge > 1) return h === 1 ? "stone" : undefined
  const bay = d % spacing
  if (edge) return "stone"
  if (h === 2) return "dark"
  if (h === 3) return "smooth"
  const emblem = Math.abs(bay - 3) + Math.abs(h - 5)
  if (!emblem) return "glow"
  if (emblem === 1) return "seal"
  if (emblem === 2) return "dark"
  if (!bay && h >= 4) return "smooth"
  return "stone"
}

function standard({ local, params: { mast, wind, tone } }: Sample) {
  const [u, h, z] = local.map(Math.floor)
  const x = Math.abs(u),
    r = x + Math.abs(z)
  if (h <= 5) {
    if (!r) return ["stone", "seal", "seal", "red", "glow", "copper"][h]
    if (r === 1) return [undefined, "cap", "wall", "cap", "guard", "hat"][h]
    return
  }
  if (!mast) return
  const row = mast - h
  if (!row && !z) return x ? "gilt" : "hat"
  if (row === 1 && !z) return "guard"
  if (!r) return h === 6 || row === 2 ? "guard" : "pole"

  // 逐行改变布面离杆的距离。折弯处补相邻一列，布边和横杆都连续。
  const length = mast - 8
  if (row < 1 || row > length) return
  const fold = (i: number) => {
    const t = i / length
    return Math.max(1, Math.round(1 + wind * t - 0.93 * Math.sin(t * Math.PI * 2)))
  }
  const a = fold(row - 1),
    b = fold(row)
  if (z < Math.min(a, b) || z > Math.max(a, b)) return
  const ring = Math.min(Math.abs(row - 3), Math.abs(row - (length - 2)))
  if (row === length && x) return
  if (row === 1 && !x) return "ink"
  if (!ring) return x ? "ink" : "crest"
  if (ring === 1 && !x) return "ink"
  if (row === length) return "knot"
  return tone ? "indigo" : "vermilion"
}

export default defineBuilding({
  name: "霞阶 · 迎风幡与石灯",
  environment: "ink",
  seed: 23,
  params: defaults,
  palette: {
    stone: { name: "石砖", color: "#787778", pattern: "brick" },
    cap: { name: "石阶", color: "#858282", shape: "slab" },
    smooth: { name: "磨石", color: "#adaaa8", pattern: "tile" },
    smoothStep: { name: "磨石阶", color: "#adaaa8", shape: "slab" },
    dark: { name: "玄石", color: "#55565b", pattern: "brick" },
    darkStep: { name: "玄石阶", color: "#55565b", shape: "slab" },
    pearl: { name: "白玉嵌线", color: "#fff7ef" },
    pearlStep: { name: "白玉阶", color: "#fff7ef", shape: "slab" },
    wall: { name: "栏板", color: "#888786", shape: "fence" },
    seal: { name: "刻石", color: "#707072", pattern: "tile" },
    red: { name: "朱砂", color: "#a5412e" },
    guard: { name: "乌木棂", color: "#46241e", shape: "fence" },
    glow: { name: "灯芯", color: "#ffb45e", glow: 0.85 },
    hat: { name: "漆木檐", color: "#5f3125", shape: "slab" },
    copper: { name: "铜座", color: "#884529", pattern: "metal" },
    pole: { name: "竹杆", color: "#c59956", shape: "fence" },
    gilt: { name: "包铜", color: "#e6ad52", shape: "slab" },
    ink: { name: "墨缘", color: "#231e24" },
    crest: { name: "白纹", color: "#fff3dc" },
    indigo: { name: "靛幡", color: "#226a85" },
    vermilion: { name: "朱幡", color: "#c1322a" },
    knot: { name: "缀穗", color: "#e7a32e", shape: "fence" },
  },
  fills: {
    course: { name: "嵌玉石阶", preview: "stone", apply: stonework },
    banner: { name: "风幡", preview: "vermilion", apply: standard },
    lamp: { name: "石灯", preview: "seal", apply: standard },
  },
  build({ params, random }) {
    const { rail, run, spacing, mast, poles, tone } = stairPlan(params)
    const nodes: Node[] = []
    for (let d = 0; d <= run; d += spacing) {
      const span = Math.min(run + 1 - d, spacing)
      const foot = Math.max(0, Math.floor(d / 2) - 5)
      const height = Math.floor((d + span) / 2) + 3 - foot
      nodes.push({
        id: "flight-" + d,
        kind: "box",
        fill: "course",
        params: { rail, spacing },
        center: [0.5, foot + height / 2, 1 - d - span / 2],
        size: [2 * rail + 1, height, span],
      })
    }
    function post(id: string, d: number, high: number) {
      const wind = 1 + Math.floor(random(id) * 3)
      for (const side of [-1, 1]) {
        nodes.push({
          id: (side < 0 ? "west-" : "east-") + id,
          kind: "box",
          fill: high ? "banner" : "lamp",
          params: { mast: high, tone, wind },
          center: [0.5, (high || 5) / 2 + 0.5, high ? 2 : 0.5],
          size: [3, (high || 5) + 1, high ? 6 : 3],
          transform: { translate: [side * rail, Math.floor(d / 2), -d] },
        })
      }
    }
    post("foot", 1, 0)
    post("head", run - 1, 0)
    poles.forEach((d, i) => post("flag-" + i, d, mast))
    return nodes
  },
})
