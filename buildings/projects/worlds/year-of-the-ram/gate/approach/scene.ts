import { defineBuilding, type Node } from "astra-canvas"
import { at, box, paint, signs, type Paint } from "../mason.ts"
import { bronze, garden, stone, wood } from "../paint.ts"
import lamp from "../ornaments/scene.ts"

// 轴线每格最多升起半砖。中央有两次停步回望的机会，侧阶在最后两格追平。
function climb(d: number, side: number) {
  if (side) return Math.max(0, Math.min(d - 13, 28))
  return Math.max(0, Math.min(d - 8, 10)) + Math.max(0, Math.min(d - 20, 8)) + Math.max(0, Math.min(d - 32, 10))
}

const steps: Paint = (u, y, v, { side }) => {
  const x = Math.abs(u), d = -v
  const progress = climb(d, side), half = progress % 2
  const height = Math.ceil(progress / 2), level = y - height
  const edge = (side ? 9 : 15) - x
  if (!edge && level > 0) {
    if (level === 1) return d % 5 ? "rail" : "carved"
    if (level === 2) return half ? "marbleStep" : "marble"
    if (level === 3 && d % 5 === 0) return "sun"
    if (level === 4 && d % 5 === 0) return "pearlStep"
    return
  }
  if (level > 0) return
  if (level < 0) {
    if (level === -1) return edge < 2 ? "grey" : "marble"
    if (edge > 1) return
    if (level === -2) return "carved"
    if (level === -3) return d % 4 ? "gilt" : "ember"
    if (d % 6 <= 1) return "seal"
    return "jasper"
  }
  if (!edge) return "carved"
  if (!half && x === 2 && d % 6 <= 1) return "sun"
  if (edge === 1) return half ? "pearlStep" : d % 5 === 0 ? "ember" : "pearl"
  if (edge === 2 || edge === 4) return half ? "darkStep" : "grey"
  if (edge === 3) {
    if (half) return "giltStep"
    return d % 8 ? "gilt" : "sun"
  }
  const turn = Math.abs(((progress + 4) % 12) - 6)
  const stem = Math.round(turn * 0.5) + (side ? 0 : 1)
  if (x === stem || (!side && x === 9 - stem)) return half ? "pearlStep" : "pearl"
  if (!x && turn === 0) return "sun"
  if (!side && x === 5 && turn === 6) return "ember"
  if (x <= 2 && !side) return half ? "ashStep" : "ash"
  return half ? "marbleStep" : "marble"
}

const avenue: Paint = (u, _y, v, {}, random) => {
  const x = Math.abs(u), d = -v
  if (d < 4 && x > 16 + d) return
  if (x === 16 || d === 4 || d === 12) return x % 5 === 0 ? "ember" : "pearl"
  if (x === 14 || d === 5 || d === 11) return "grey"
  if (x === 13 || d === 6 || d === 10) return "gilt"
  const badge = Math.round(Math.hypot(x - 36, d - 8))
  if (badge === 2) return "turquoise"
  if (badge === 0 || x % 10 === 0 && d === 8) return "sun"
  return x % 5 && random() > 0.3 ? "ash" : "marble"
}

const standard: Paint = (u, y, z, { side }) => {
  const x = u * side, r = Math.abs(x) + Math.abs(z)
  if (y === 0) return r < 3 ? "marble" : undefined
  if (y <= 2 && r < 2) return y === 1 ? "carved" : r ? "pearlStep" : "gilt"
  if (!r) {
    if (y === 3 || y === 10 || y === 14) return "gilt"
    if (y === 13) return "ember"
    return y <= 12 ? "vermilion" : "pin"
  }
  if (z) return
  if (y === 12) return Math.abs(x) === 4 ? "gilt" : "umber"
  if (y === 13 && Math.abs(x) <= 2) return "shelf"
  if (y === 11 && Math.abs(x) <= 2) return "gilt"
  if (y === 10 && Math.abs(x) === 1) return "maple"
}

const stepsGarden: Paint = (u, y, v, {}, random) => {
  const d = -v
  const height = Math.min(14, Math.ceil(climb(d, 1) / 2))
  // 四道花坎错开，阶侧以池水映灯，向上逐级转为枯山水。
  const terrace = Math.max(0, 3 * Math.floor((d - 13) / 6))
  const top = Math.min(height, terrace)
  const r = Math.abs(u)
  if (d >= 40 && y <= 14) return y >= 13 ? "marble" : y === 12 ? "seal" : "jasper"
  if (y > top) {
    if (r >= 4 && y === top + 1) return "marbleStep"
    const wave = Math.abs(Math.sin(d * 0.24 + u * 0.9))
    if (y <= top + 2 + wave * 1.2 && wave > 0.3 && r <= 3 && (y <= top + 2 || random() > 0.22))
      return random(1) < 0.35 ? "flower" : random(2) < 0.2 ? "bloom" : "shrub"
    return
  }
  if (r >= 4) return y === top ? "carved" : "jasper"
  if ((d - 13) % 6 === 0) return y === top ? "marble" : r === 0 && y === top - 1 ? "ember" : "seal"
  if (y === top) return r < 2 && d % 5 === 0 ? "sun" : random() < 0.2 ? "speck" : "moss"
  return
}

export default defineBuilding({
  name: "迎春玉陛",
  namespace: "kaitai-stairs",
  environment: "ink",
  palette: { ...stone, ...wood, ...garden, ...bronze },
  fills: {
    rise: paint("半砖玉陛", "marble", steps),
    avenue: paint("下院横街", "ash", avenue),
    planter: paint("层叠花圃", "moss", stepsGarden),
    standard: paint("迎春灯架", "vermilion", standard),
  },
  build() {
    const nodes: Node[] = [
      box("foot", "avenue", [-60, 0, -12], [60, 0, 0]),
      box("trunk", "rise", [-15, 0, -42], [15, 18, -6], { side: 0 }),
    ]
    for (const s of signs) {
      const id = s < 0 ? "left" : "right"
      nodes.push(
        box(id + "-steps", "rise", [-9, 0, -42], [9, 18, -13], { side: 1 }, [36 * s, 0, 0]),
        box(id + "-terrace", "planter", [-5, 0, -42], [5, 15, -13], {}, [21 * s, 0, 0]),
      )
      for (const d of [2, 19, 30, 42]) {
        const y = Math.ceil(climb(d, 0) / 2)
        nodes.push(at(id + "-post-" + d, lamp, [15 * s, y, -d], { kind: d === 19 || d === 30 ? 0 : 5 }))
      }
      for (const d of [13, 23, 33, 41]) {
        const y = Math.ceil(climb(d, 1) / 2)
        for (const edge of [27, 45]) {
          nodes.push(at(id + "-lamp-" + edge + "-" + d, lamp, [edge * s, y, -d], { kind: 5 }))
        }
      }
      for (const d of [5, 25, 37]) {
        const y = d < 13 ? 0 : Math.max(0, 3 * Math.floor((d - 13) / 6))
        const key = id + "-flag-" + d
        const x = (d < 13 ? 18 : 21) * s
        nodes.push(
          box(key, "standard", [-4, 0, -1], [4, 15, 1], { side: s }, [x, y, -d]),
          at(key + "-tassel", lamp, [x - 3 * s, y + 11, -d], { kind: 2 }),
          at(key + "-cracker", lamp, [x + 4 * s, y + 11, -d + 1], { kind: 4 }),
        )
      }
    }
    return nodes
  },
})
