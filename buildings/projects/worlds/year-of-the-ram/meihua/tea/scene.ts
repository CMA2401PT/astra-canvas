import { defineBuilding, type Node, type Sample } from "astra-canvas"
import { festival, timber, grove, stone, wares } from "../../bazaar/materials.ts"
import { box, cells, sit } from "../../bazaar/joinery.ts"
import lantern from "../../bazaar/lantern/scene.ts"
import { porcelain } from "../materials.ts"

// 北面留整间窗景，西面一开一合。南背墙上两扇花窗围住一幅菱形挂件。
function room(p: Sample) {
  const [x, y, z] = cells(p)
  const u = Math.abs(x), v = Math.abs(z)
  if (!y) {
    if (u > 12 || v > 8) return
    if (u === 12 || v === 8) return (x + z) % 6 ? "case" : "wick"
    if (u === 10 || v === 6) return "bamboo"
    if (x === 0 || z === 0) return "cedar"
    return "wood"
  }
  const corner = (u === 10 || !x) && v === 6
  if (corner || u === 10 && !z) {
    if (y === 1) return "ring"
    if (y === 2 || y === 7) return "foil"
    return "beam"
  }
  if (y === 8) {
    if (u > 11 || v > 7) return
    if (!x || u % 5 === 0 || v % 3 === 0) return "beam"
    if (v === 1 && u === 6) return "light"
    return "wood"
  }
  if (y === 7 && (v === 6 || u === 10)) return "cedar"
  if (y === 6 && ((v === 6 && (u === 1 || u === 9)) || (u === 10 && v === 5))) return "carve"
  if (z === 6 && u < 10 || x === 10 && v < 6) {
    const d = z === 6 ? u - 5 : Math.abs(v - 3)
    if (y === 1) return "tileGrey"
    if (Math.abs(d) <= 2 && y >= 2 && y <= 6) {
      if (Math.abs(d) === 2 || y === 2 || y === 6) return "beam"
      return y === 4 ? "light" : "paperWindow"
    }
    return "wall"
  }
  if (z === 7 && u < 10 || x === 11 && v < 6) {
    const d = z === 7 ? u - 5 : Math.abs(v - 3)
    if (Math.abs(d) < 2 && y > 2 && y < 6) return "screen"
  }
  if (x === -10 && z > 0 && z < 6) {
    if (y === 1 || y === 2 || y === 6) return "beam"
    if (y < 6) return z % 2 ? "screen" : "wall"
  }
  if (v === 6 && z < 0 && y === 6 && u >= 3 && u <= 7) return u % 2 ? "screen" : "chain"
  if (v === 6 && z < 0 && y === 5 && u === 5) return "pendant"
  if (v === 8 && u >= 9 && u <= 12 && y === 1) return "rail"
}

function tiles(p: Sample) {
  const [x, y, z] = cells(p)
  const u = Math.abs(x), v = Math.abs(z)
  const h = y - 8
  // 马头墙高低共三叠，瓦口半砖压白墙。另把最外一间屋角挑起来。
  const edge = u === 11
  const gable = v <= 3 ? 12 : v <= 6 ? 10 : 7
  const wing = Math.max(0, 1 - Math.max(14 - u, 10 - v) / 5)
  const half = Math.round(2 * (2.4 + 6.2 * (1 - v / 10) ** 1.6 + 3.3 * wing ** 2))
  const height = Math.ceil(half / 2)
  if (v <= 8 && edge && h <= gable) {
    if (h === gable) return "lip"
    if (h === gable - 1) return v === 8 ? "gold" : "tileAsh"
    // 团花只占一小扇山墙，中心透出暖色灯芯。
    const r = v + Math.abs(h - 6)
    if (r < 1) return "wick"
    if (r === 1) return "rattan"
    if (r === 2) return "charcoal"
    return "wall"
  }
  if (u === 10 && v <= 8 && h === gable - 1) return "capGrey"
  if (u === 12 && v <= 8 && h === gable - 1) return "capGrey"
  if (u > 11 && v < 6 || u > 12 && v < 7) return
  if (!v && u < 11 && h === 10) return u === 9 ? "wick" : "lipHalf"
  if (!v && u < 11 && h === 9) return "tileAsh"
  if (h > height) return
  if (h === height) {
    if (u >= 13 && v >= 9) return "tileAsh"
    if (v === 10) return half % 2 ? "lipHalf" : "lip"
    if (u % 3 === 0) return half % 2 ? "tileAsh" : "capGrey"
    return half % 2 ? "flatGrey" : "tileGrey"
  }
  if (h === height - 1) return v === 10 ? "beam" : "tileGrey"
  if (v >= 6 && h === height - 2) return (u + v) % 2 ? "carve" : "cedar"
  if (h === 1 && (u === 10 || v === 6 || u % 5 === 0)) return "beam"
}

const game = [
  ".bw..",
  ".bwww",
  "..bbb",
  "..wb.",
  ".w...",
]

function table(p: Sample) {
  const [x, y, z] = cells(p)
  // 左案横放一壶、两盏、两碟，右边的棋局还没有完。
  if (x < 0) {
    if (z === -4 && x >= -8 && x <= -4) {
      if (y === 1) return x % 2 ? "carve" : "board"
      if (y === 2) return ["candle", "jug", "cake", "jug", "pot"][x + 8]
    }
    if (x === -8 && z === -2 && y === 1) return "seat"
    if (x === -4 && z === -2 && y === 1) return "seat"
    if (z === 4 && x > -9 && x < -2) {
      if (y === 1) return x % 2 ? "crate" : "wood"
      if (y === 2) {
        if (x === -6) return "cake"
        if (x === -4) return "pot"
        if (x === -3) return "floret"
        return "jug"
      }
    }
    if (x === -2 && z === 2 && y === 1) return "seat"
    if (x === -8 && z === 3 && y === 1) return "seat"
  } else {
    if (x >= 3 && x <= 7 && z >= 0 && z <= 4) {
      if (y === 1) return "board"
      const piece = game[z][x - 3]
      if (piece === "b") return "black"
      if (piece === "w") return "white"
    }
    if ((x === 2 || x === 8) && z === 2 && y === 1) return "plank"
    if (x === 8 && z === -3) return y === 1 ? "crate" : "lotus"
    if (x === 8 && z === -2) return y === 1 ? "wood" : "lamp"
  }
}

export default defineBuilding({
  name: "探梅小筑 · 围炉手谈", namespace: "ram-plum-room",
  palette: { ...porcelain, ...festival, ...timber, ...grove, ...stone, ...wares },
  environment: "ink",
  fills: {
    salon: { name: "槅扇与明间", preview: "wall", apply: room },
    tilework: { name: "三叠马头墙", preview: "tileGrey", apply: tiles },
    chess: { name: "茶具与残局", preview: "wood", apply: table },
  },
  build() {
    const parts: Node[] = [
      box("room", "salon", [-12, 0, -8], [12, 8, 8]),
      box("roof", "tilework", [-14, 9, -10], [14, 20, 10]),
      box("chess", "chess", [-8, 1, -4], [8, 2, 4]),
      box("doorframe", "beam", [0, 1, 6], [0, 8, 6]),
    ]
    for (const i of [-1, 1]) {
      parts.push(
        sit("lantern-" + i, lantern, i * 11, 8, -8, 0, { kind: 0 }),
        box("pole-" + i, "beam", [i * 11, 9, -6], [i * 11, 9, -9]),
        box("corner-" + i, "gold", [i * 14, 14, -10], [i * 14, 15, -10]),
        box("feather-" + i, "chain", [i * 14, 12, -10]),
        box("light-" + i, "flame", [i * 14, 11, -10]),
        sit("knot-" + i, lantern, i * 7, 9, 8, 0, { kind: 0 }),
        box("bracket-" + i, "beam", [i * 7, 10, 6], [i * 7, 10, 8]),
        box("blind-" + i, "rattan", [i * 2, 6, 5], [i * 8, 6, 5]),
        box("lamp-" + i, "wick", [i * 2, 5, 5]),
      )
    }
    return parts
  },
  cameras: [
    { id: "garden", name: "马头墙", eye: [-31, 19, -39], target: [0.5, 8, 0.5], fov: 36, rect: [0, 0, 1, 1] },
    { id: "chess", name: "闲敲棋子", eye: [0.5, 4.5, -3.5], target: [5.5, 1.75, 2.5], fov: 50, rect: [0, 0, 1, 1] },
  ],
})
