import { defineBuilding, type Sample } from "astra-canvas"
import { cells, box } from "../joinery.ts"
import { festival, lotus, grove, timber, switches } from "../materials.ts"

function bloom(p: Sample) {
  const [x, y, z] = cells(p)
  const r = Math.hypot(x, z)
  const angle = Math.atan2(x, z)
  if (r <= 3.4) {
    if (y < 5) return "leaves"
    if (y < 7) return y === 6 ? "light" : "yellow"
    if (r < 0.65 && y < 12) return y === 11 ? "gold" : "silk"
    if (r > 1.8 && r < 3 && y < 10 && (x + z) % 2 === 0) return y === 9 ? "light" : "gold"
  }
  // 三圈莲瓣交错，越向内越直立。沿半径布置发光花筋。
  for (let n = 2; n >= 0; n--) {
    const t = (r - 2) / [10, 8, 5.4][n]
    if (t < 0 || t > 1) continue
    const v = (angle * [8, 8, 6][n]) / (2 * Math.PI) + n / 2
    const u = Math.abs(v - Math.round(v)) * 2
    const tip = 1.025 - 0.48 * u ** 1.55
    if (t > tip) continue
    const h = 1.5 + 1.22 * n + (5 + n * 1.48) * t ** 2.06 + 0.34 * u
    if (Math.abs(h - y) > 0.9 + 0.3 * n) continue
    if (t > tip - 0.09) return n === 1 ? "silk" : n === 2 ? "cream" : "rose"
    if (u < 0.16 && t > 0.27 && t < 0.81) return "silk"
    return n === 0 && t < 0.54 ? "rose" : t < 0.76 ? "petal" : "petalTip"
  }
  if (y === 1 && r < 8.7 + 1.5 * Math.cos(angle * 7.0)) return r >= 7.5 ? "green" : "leaves"
}

// 一组石钮只给它背后的实心金块供电。金块两边各有一只蜡封铜灯，
// 每次按下，两盏灯一起变色。整个灯谜机关不占用命令方块。
function puzzle(p: Sample) {
  const [x, y, z] = cells(p)
  const u = Math.abs(x)
  if (z === 14) {
    if (u === 9) return y === 4 ? "wick" : y === 5 ? "gilt" : "beam"
    if (!y || y === 1) return y === 1 ? "plum" : "wood"
    if (y === 2) {
      if (u > 6) return "cedar"
      if (u % 2 === 1) return "gold"
      return u ? "dark" : "wick"
    }
    if (y === 3) return u <= 6 && u % 2 === 0 ? "scarlet" : "wood"
  }
  if (z === 15 && y === 2 && u <= 5 && u % 2 === 1) return "button"
}

export default defineBuilding({
  name: "七星莲灯 · 连灯小游戏", namespace: "ram-fair-lotus", environment: "ink",
  palette: { ...festival, ...lotus, ...grove, ...timber, ...switches },
  fills: {
    bloom: { name: "三层照水莲", preview: "petal", apply: bloom },
    switchboard: { name: "左右翻灯", preview: "gold", apply: puzzle },
  },
  build: () => [
    box("flower", "bloom", [-12, 1, -12], [12, 12, 12]),
    box("board", "switchboard", [-9, 0, 14], [9, 5, 15]),
  ],
  cameras: [
    { id: "lotus", name: "点灯", eye: [15, 20, 38], target: [0, 4, 2], fov: 40, rect: [0, 0, 1, 1] },
    { id: "switch", name: "莲灯谱", eye: [0.5, 2.62, 22], target: [0, 3, 8], fov: 60, rect: [0, 0, 1, 1] },
  ],
})
