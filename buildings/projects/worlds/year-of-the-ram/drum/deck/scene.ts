import { defineBuilding, type Node } from "astra-canvas"
import { at, box, paint, type Paint } from "../../gate/mason.ts"
import { bronze, stone, wood } from "../../gate/paint.ts"
import lamp from "../../gate/ornaments/scene.ts"
import { stagePlane } from "../stage.ts"

// 台口三路进出。戏台之后加宽，两侧硬山脚落在青砖台基上，前沿围成半圆。
function offset(x: number, z: number) {
  const { u, v } = stagePlane(x, z)
  const across = Math.abs(u) - 27
  const rear = Math.max(across, Math.abs(v) - 14.4, (Math.abs(u) + Math.abs(v) - 38.6) * 0.7)
  return Math.min(rear, Math.hypot(x, z) - 22)
}

const deck: Paint = (x, y, z, {}, random) => {
  const { u, v } = stagePlane(x, z)
  const d = offset(x, z)
  if (d > 0.4) return
  const edge = d > -0.85
  if (y > 5) {
    const corridor = x < -12 && Math.abs(z - 8) <= 7 || z > 12 && Math.abs(x) <= 7
    if (!edge || corridor || v > 18) return
    if (y === 6) return (x + z) % 6 ? "lacquer" : "carved"
    if (y === 7) return (x + z) % 6 ? "shelf" : "sun"
    return
  }
  if (y < 5) {
    if (d < -2) return y === 4 ? "umber" : undefined
    if (!y) return "jasper"
    if (y === 1) return edge ? "carved" : "grey"
    if (y === 2) return (x - z) % 5 ? "plum" : "ember"
    if (y === 3) return edge ? "gilt" : "vermilion"
    return "umber"
  }
  if (edge) return "vermilion"
  if (d > -2.4) return "gilt"
  if (d > -3.3) return "turquoise"
  const r = Math.round(Math.hypot(x + 10, z - 10))
  const a = Math.atan2(z - 10, x + 10)
  if (r <= 8) {
    if (!r) return "turquoise"
    if (r === 1) return "sun"
    if (r === 2 || r === 8) return "navy"
    if (r === 7) return (x + z) % 4 ? "gilt" : "ember"
    if (r < 5 + 1.46 * Math.cos(5 * a + 1)) return "silk"
    return "white"
  }
  const strip = Math.round(Math.abs(u))
  if (strip === 20 || Math.round(Math.abs(v)) === 10) return (x - z) % 5 ? "gilt" : "sun"
  if (strip % 7 === 0) return (x - z) % 5 ? "mulberry" : "ember"
  if (Math.abs(z - 8) <= 1 && x < -12 || Math.abs(x) <= 1 && z > 10) return "saffron"
  return random() < 0.17 ? "maple" : "warm"
}

const steps: Paint = (x, y, z, { path }) => {
  const width = path === 0 ? Math.abs(z - 8) : path === 1 ? Math.abs(x) : Math.abs(x + z) * Math.SQRT1_2
  if (width > 6.3) return
  const p = path === 0 ? x + 31 : path === 1 ? 31 - z : 44 + x - z
  if (path === 2 && p < 0) return
  const grade = Math.max(0, Math.min(10, p))
  const line = Math.abs(x - z)
  const height = Math.ceil(grade / 2)
  if (p > 10 && offset(x, z) < -1) return
  const d = y - height, half = grade % 2
  if (d > 0) {
    if (width >= 5.4 && p >= 0 && p <= 10) {
      if (d === 1) return p % 5 ? "rail" : "carved"
      if (d === 2) return p % 5 ? "pearlStep" : "sun"
    }
    return "air"
  }
  if (d < 0) return d === -2 ? "grey" : "jasper"
  if (width >= 5.4) return "carved"
  if (width >= 4.45) return half ? "pearlStep" : "pearl"
  if (width >= 3.45) return half ? "giltStep" : line % 6 ? "gilt" : "sun"
  if (width >= 2.45) return half ? "darkStep" : "grey"
  if (width <= 0.6 && !half && p % 4 === 0) return "ember"
  return half ? "marbleStep" : "marble"
}

const model: Paint = (x, y, z) => {
  const r = Math.hypot(x, z)
  if (y === 0 && r <= 2.3) return "umber"
  if (r > 1.7) return
  if (y === 1) return "gilt"
  if (y === 2) return "carmine"
  if (y === 3) return r > 1.2 ? "gilt" : r ? "white" : "ember"
}

export default defineBuilding({
  name: "平乐台",
  namespace: "drum-platform",
  environment: "ink",
  palette: {
    ...wood, ...bronze, ...stone,
    saffron: { name: "花绸", color: "#c88139", pattern: "plank" },
    beat: { name: "鼓点", color: "#f7d546", shape: "slab" },
    note: { name: "小鼓", color: "#7b4126", pattern: "plank" },
  },
  fills: {
    paving: paint("五福梅花台", "warm", deck),
    steps: paint("环台三阶", "marble", steps),
    model: paint("对鼓", "silk", model),
  },
  build() {
    const nodes: Node[] = [
      box("floor", "paving", [-27, 0, -35], [35, 7, 27]),
      box("west", "steps", [-40, 0, 2], [-14, 7, 14], { path: 0 }),
      box("south", "steps", [-6, 0, 15], [6, 7, 36], { path: 1 }),
      box("fan", "steps", [-25, 0, 11], [-11, 7, 25], { path: 2 }),
      box("guard", "model", [-2, 0, -2], [2, 3, 2], {}, [-6, 5, 6]),
      box("key", "beat", [-10, 6, 10]),
      box("resonator", "jasper", [-9, 5, 10]),
      box("pulse", "note", [-9, 6, 10]),
    ]
    for (const [x, z] of [[-35, 2], [-33, 14], [-6, 33], [6, 33]]) {
      nodes.push(at("foot-" + x + "-" + z, lamp, [x, 0, z], { kind: 5 }))
    }
    for (const [x, z] of [[-17, 0], [7, 17], [14, 13], [-13, -14]]) {
      nodes.push(at("corner-" + x, lamp, [x, 5, z], { kind: 0 }))
    }
    return nodes
  },
})
