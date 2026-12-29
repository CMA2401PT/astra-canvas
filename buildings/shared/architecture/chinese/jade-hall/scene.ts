import { defineBuilding, type Node, type Sample } from "astra-canvas"
import roof from "@/shared/parts/chinese/jade-roof"

// 新天堂 31 号楼底层的柱心间隔为 7、11、7，柱截面 2×2。扩建时在两侧各添一间。
// 以正中一格为轴，柱心落在格缝上。廊桥采用等距列柱，沿 X 贯通。
const odd = (n: number, max: number) => 1 + 2 * Math.max(0, Math.min((max - 1) / 2, Math.round((n - 1) / 2)))

export function hallPlan({
  bays = 3,
  rows = 3,
  floors = 1,
  open = 0,
  gate = 0,
  spacing = 7,
  centerBay = 11,
} = {}) {
  const side = Math.max(5, odd(spacing, 9))
  const main = open ? side : Math.max(7, odd(centerBay, 13))
  const count = Math.min(4, Math.max(1, Math.round(floors)))
  let y = 0
  return Array.from({ length: count }, (_, i) => {
    const nx = odd(bays - 2 * i, 9),
      nz = odd(rows - 2 * i, 5)
    const w = main + side * (nx - 1) + 2,
      d = main + side * (nz - 1) + 2
    const height = open ? 11 : i === 0 && nx >= 3 ? 19 : 15
    const eave = open ? 4 : Math.min(9, Math.max(6, Math.round(Math.min(w, d) / 3)))
    const width = w + 2 * eave,
      depth = d + 2 * eave
    const rise = Math.round(Math.min(width, depth) * 0.38)
    const level = {
      y,
      w,
      d,
      height,
      main,
      side,
      open: +!!open,
      gate: +(!!gate && !i),
      upper: +(i > 0),
      width,
      depth,
      rise,
    }
    y += height + Math.round(rise * 0.53) + 1
    return level
  })
}

function postGap(t: number, half: number, main: number, sideBay: number) {
  const center = main / 2 + sideBay * Math.max(0, Math.round((t - main / 2) / sideBay))
  return Math.abs(t - Math.min(half - 0.5, center))
}

function timber({ local, params }: Sample) {
  const { w, d, main, side, height, open, gate, upper } = params
  const x = Math.abs(Math.floor(local[0])),
    z = Math.abs(Math.floor(local[2]))
  const y = Math.floor(local[1]),
    high = height - 1 - y
  const a = (w - 1) / 2,
    b = (d - 1) / 2
  const front = z - b >= x - a
  const u = front ? x : z
  const inset = Math.min(a - x, b - z)
  const gap = front ? postGap(x, a, main, side) : postGap(z, b, main, side)
  const col = gap < 1
  const door = front && !open && u <= (gate ? 3 : 2)
  const pass = door && y < (gate ? 11 : 8)
  if (!y) {
    if (inset === -3) return "lacquer"
    if (inset === -2) return "honey"
    return inset >= 0 ? "plank" : "amberWood"
  }

  // 托木逐层伸向檐下，挑头用浅色木和青绿嵌件标出柱位。
  if (high <= 4) {
    if (inset < 0) {
      if (!high) return u % 2 ? "honey" : "beam"
      if (high === 1) return inset >= -2 ? (col ? "jade" : "lacquer") : col ? "honey" : undefined
      if (high === 2 && gap < 2 && inset >= -2) return col ? "beam" : "amberWood"
      if (high === 3 && col && inset === -1) return "honey"
      if (col && inset === -2 && u % 2 === 0) return "chain"
      return
    }
    if (!high) return "plank"
    if (inset < 3) {
      if (high === 1 || high === 4) return "lacquer"
      if (col) return high === 2 ? "honey" : "amberWood"
      if (inset === 0 && (gap < 2 || !(u % 3))) return "beam"
      if (inset === 1) return high === 2 ? "paper" : "jade"
    }
    return
  }

  // 廊下保持净空，柱间的栏杆只沿长边生长。楼阁留南北对穿的门洞。
  if (inset < 0) {
    if (upper && inset === -3 && y <= 2) return col ? "lacquer" : y === 2 ? "cap" : "rail"
    if (inset === -2 && gap === 0.5 && u % 2 === 0 && high <= 7)
      return high === 5 ? "chain" : high === 6 ? "glow" : "tassel"
    return
  }
  if (col && inset < 2) return y === 1 ? "base" : high === 5 ? "honey" : "lacquer"
  if (open) {
    if (front && !col && inset === 0 && y <= 2) return y === 1 ? "rail" : "cap"
    return
  }
  if (pass || inset > 3) return
  if (inset === 0) {
    if (high === 5 || (y === 2 && !door)) return "amberWood"
    if (!door && high === 6 && gap < 2) return "honey"
    if (!door && high === 7 && gap < 2) return "amberWood"
    if (!door && y === 3) return gap < 2 ? "honey" : "cap"
    if (door && y === 8) return "honey"
    return
  }
  if (inset === 1) {
    if (gap < 2 || y <= 2 || high === 5) return "beam"
    if (y === 3 || high === 6) return "inkWood"
    return u % 2 ? "latticeWood" : undefined
  }
  if (inset === 2) return y <= 2 ? "lacquer" : gap < 2 ? "inkWood" : "paper"
  if (y === height - 6 && col) return "glow"
}

// A single rule drives the enclosure, column grid and upper galleries at every size.
export default defineBuilding({
  name: "青瓦朱廊 · 厅堂与楼阁",
  params: { bays: 3, rows: 3, floors: 1, open: 0, gate: 0, spacing: 7, centerBay: 11 },
  palette: {
    lacquer: { name: "朱漆柱", color: "#973e2d" },
    beam: { name: "枋木", color: "#573127", pattern: "plank" },
    honey: { name: "金饰", color: "#efcb7f", pattern: "plank" },
    amberWood: { name: "檐木", color: "#bd6037", pattern: "plank" },
    jade: { name: "青碧嵌板", color: "#58aba0", pattern: "tile" },
    plank: { name: "木地板", color: "#915f37", pattern: "plank" },
    cap: { name: "栏杆压顶", color: "#e4cc89", shape: "slab" },
    rail: { name: "栏杆", color: "#ac4824", shape: "fence" },
    base: { name: "石础", color: "#b3ada4", pattern: "brick" },
    inkWood: { name: "乌木", color: "#23191a" },
    latticeWood: { name: "窗棂", color: "#733923", shape: "fence" },
    paper: { name: "白壁", color: "#fff1db" },
    glow: { name: "灯芯", color: "#ffe79b", glow: 0.9 },
    chain: { name: "灯钩", color: "#553822", shape: "fence" },
    tassel: { name: "流苏", color: "#cd3e22", shape: "slab" },
  },
  fills: { timber: { name: "柱廊与格扇", preview: "lacquer", apply: timber } },
  build({ place, params }) {
    const levels = hallPlan(params)
    const nodes: Node[] = []
    levels.forEach((level, i) => {
      const { width, depth, height, rise, w, d, y } = level
      const next = levels[i + 1]
      // 上层台板坐在下层屋面之中，用上下层共同的柱网尺寸开出屋心。
      if (i) {
        const prev = levels[i - 1]
        const start = prev.y + prev.height + 1
        nodes.push({
          id: "drum-" + i,
          kind: "box",
          size: [w, y - start, d],
          center: [0.5, (start + y) / 2, 0.5],
          fill: "beam",
        })
      }
      nodes.push({
        id: "frame-" + i,
        kind: "box",
        size: [w + 6, height, d + 6],
        center: [0.5, height / 2, 0.5],
        fill: "timber",
        transform: { translate: [0, y, 0] },
        params: level,
      })
      nodes.push(
        place("roof-" + i, roof, {
          params: {
            width,
            depth,
            rise,
            flare: Math.min(5, Math.round(rise / 3)),
            finial: next || level.open ? 0 : 1,
            cutWidth: next?.w ?? 0,
            cutDepth: next?.d ?? 0,
          },
          transform: { translate: [0, y + height, 0] },
        }),
      )
    })
    return nodes
  },
})
