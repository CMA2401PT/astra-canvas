import { defineBuilding, type Node, type Sample } from "astra-canvas"
import { box, cells, sit } from "../joinery.ts"
import { festival, lotus, stone, tiles, timber } from "../materials.ts"
import roof from "../roof/scene.ts"
import lantern from "../lantern/scene.ts"

// 从西南角拾级。绕灯芯一周半，在东北角分两次出梯，看河与看月。
function tread(x: number, z: number) {
  if (x < -3) return z > 3 ? 0 : z < -3 ? 8 : 4 - z
  if (x > 3) return z < -3 ? 16 : z > 3 ? 24 : 20 + z
  return z < -3 ? 12 + x : 28 - x
}

function winding(s: Sample) {
  const [x, y, z] = cells(s)
  const u = Math.abs(x), v = Math.abs(z), r = Math.max(u, v)
  if (r < 4) {
    if (r < 3) return
    if (u === v || !(u * v)) return y % 4 === 0 ? "gold" : "plum"
    return y % 3 === 0 ? "wood" : "light"
  }
  const start = tread(x, z)
  for (const step of [start, start + 32]) {
    if (step > 48 || step === 0) continue
    const top = Math.ceil(step / 2)
    if (y === top) return step % 2 ? "plank" : "wood"
    if (y === top - 1 && y > 0) return "case"
    if (r === 5 && (u === 5 && v === 5) && y < top && y > top - 5) return "beam"
  }
}

const fu = [
  ".#...#####.",
  "..#........",
  ".....#####.",
  "####.#...#.",
  "...#.#####.",
  "..#........",
  ".##..#####.",
  "#.#.##.#.#.",
  "..##.#####.",
  "..#..#.#.#.",
  "..#..#####.",
]

function shade(s: Sample) {
  const [x, y, z] = cells(s)
  const u = Math.abs(x), v = Math.abs(z)
  const k = Math.abs(y - 16)
  const r = Math.max(u, v)
  // 上下收一格，腰身折八面。朝南北挂福，两侧留出发亮的梅花窗。
  const extent = k >= 6 ? 9 : 10
  const edge = Math.min(extent - r, extent + 6 - u - v)
  if (edge < 0 || edge > 1) return
  const t = u + v - r
  if (k >= 6) return k === 7 ? (edge ? "beam" : t % 3 ? "gold" : "light") : "plum"
  if (edge) return t % 2 ? "flame" : "light"
  if (v === 10 && u <= 5) return fu[21 - y][5 + Math.sign(z) * x] === "#" ? "light" : "crimson"
  if (u === 10 && v <= 5) {
    const angle = Math.atan2(y - 16, z), radius = Math.hypot(k, v)
    if (radius < 1.1) return "gold"
    if (radius < 3.3 + Math.cos(5 * angle)) return "silk"
    return k === 5 ? "brocade" : "scarlet"
  }
  if (t === 6) return k % 3 ? "gold" : "light"
  return (k === 5 || t === 8) ? "scarlet" : "glaze"
}

function tower(s: Sample) {
  const [x, y, z] = cells(s)
  const u = Math.abs(x), v = Math.abs(z)
  const r = Math.max(u, v)
  const edge = Math.min(13 - r, 21 - u - v)
  const pillar = (u === 9 && v === 5) || (u === 5 && v === 9)
  const t = r === u ? v : u
  if (edge < 0) return
  if (y === 0) {
    if (!edge) return "slate"
    if (r < 6) return "wood"
    if (r === 6 || edge === 2) return "bamboo"
    return (x + z) % 8 === 0 ? "wick" : "stone"
  }
  if (y === 8 || y === 24) {
    if (r < 4) return y === 24 ? (u === v ? "gold" : "brocade") : undefined
    if (r <= 5 && tread(x, z) >= 10 && tread(x, z) <= 15) return
    if (r === 6 || edge === 1) return "bamboo"
    return edge ? "cedar" : "beam"
  }
  if (y === 31) {
    if (r === 10 || t % 4 === 0) return "beam"
    if (r === 8 && t % 3 === 0) return "light"
    return "carve"
  }
  if (y > 8 && y < 24) return
  if (y >= 25 && !r) return y <= 26 ? "beam" : y === 27 ? "gold" : y === 28 ? "flame" : "chain"
  const h = y < 8 ? y : y - 24
  if (!edge && y === 25) return t % 4 ? "rail" : "gold"
  if (!edge && y === 26 && t % 4 === 0) return "lamp"
  if (pillar) return h === 1 ? "ring" : h === 2 || h === 5 ? "gold" : "jamb"
  if (h === 6 && r === 9) return t === 4 || t === 6 ? "gold" : "plum"
  if (h >= 6 && (u === 5 || v === 5) && r > 5) return "beam"
  if (h === 7 && edge <= 1) return r % 2 ? "jamb" : "gold"
  if (h === 5 && r === 9 && t === 0) return "wick"
  if (h === 4 && r === 9 && t === 0) return "tassel"
  if (y === 25 && r === 6 && !(z === -6 && x >= 4) && !(x === 6 && z <= -4)) return "rail"
}

// 谜面贴在 z=12；四张告示牌共享一面整墙。答案踏板在 z=16。
function stage(s: Sample) {
  const [x, y, z] = cells(s)
  const u = Math.abs(x)
  if (y === 0 && z >= 12 && z <= 19) {
    const d = Math.min(u, Math.abs(u - 4))
    if (d < 2 && Math.abs(z - 16) <= 1) {
      const color = x < -2 ? "crimson" : x > 2 ? "turquoise" : "gold"
      // 踏板会强充能脚下的砖，四邻用恒亮灯，避免误触可切换铜灯。
      return d === Math.abs(z - 16) ? color : "light"
    }
    if (u === 7 || z === 19) return "bamboo"
    return "teal"
  }
  if (z > 13 || y < 1) return
  if (z === 11) {
    if (u === 7) return y === 1 ? "stone" : y === 5 ? "gold" : "crimson"
    if (y === 1 || y === 6) return "beam"
    if (y === 5) return u % 3 === 0 ? "light" : "foil"
    if (u === 6 || u === 5) return y % 2 === 1 ? "wick" : "brocade"
    return y === 2 ? "case" : y === 3 ? "plum" : "ink"
  }
  if (z === 12) {
    if (y === 4) return u <= 2 ? "light" : "gold"
    if (u === 7 && y <= 2) return "stone"
    if (u === 7 && y === 3) return "lamp"
    if (y === 6) return u % 3 ? "jamb" : "gold"
  }
  if (z === 13 && y === 7) return "ridge"
}

// 谜台背面是双层剪纸。前片剪空露出后面的金灯，尾和鳍都接回绯纸。
const carp = [
  "      ++++     * ",
  "  ++++#++#+   ++ ",
  " ++++#++#++# +++ ",
  "++@+##+#+#++++#  ",
  " ++++#++#+#++ ++ ",
  "  ++++#+#++    ++",
  " *    +++     *  ",
]

function windowPaper(s: Sample) {
  const [x, y, z] = cells(s)
  if (Math.abs(x) === 9 || !y || y === 8) return y === 0 ? "beam" : "gold"
  if (z === -11) return "light"
  const cut = carp[7 - y][8 - x]
  if (cut === "@") return "ink"
  if (cut === "+") return "scarlet"
  if (cut === "#") return "gold"
  if (cut === "*") return "turquoise"
  return
}

export default defineBuilding({
  name: "走马灯台 · 猜灯谜", namespace: "ram-fair-riddle", environment: "ink",
  palette: { ...timber, ...stone, ...festival, ...lotus, ...tiles },
  fills: {
    shell: { name: "福字与梅花灯衣", preview: "crimson", apply: shade },
    stage: { name: "谜面与三色踏石", preview: "teal", apply: stage },
    fish: { name: "连年有余", preview: "scarlet", apply: windowPaper },
    frame: { name: "八方框柱", preview: "jamb", apply: tower },
    steps: { name: "旋梯", preview: "wood", apply: winding },
  },
  build() {
    const parts: Node[] = [
      box("pillars", "frame", [-13, 0, -13], [13, 31, 13]),
      box("steps", "steps", [-5, 1, -5], [5, 24, 5]),
      box("shape", "shell", [-10, 9, -10], [10, 23, 10]),
      box("papercut", "fish", [-9, 0, -12], [9, 8, -11]),
      box("riddles", "stage", [-7, 0, 11], [7, 7, 19]),
      sit("lower", roof, 0, 7, 0, 0, { a: 16, b: 16, rise: 5, wing: 3, oct: 7, skirt: 1, tone: 1 }),
      sit("waist", roof, 0, 23, 0, 0, { a: 16, b: 16, rise: 6, wing: 3, oct: 7, skirt: 1 }),
      sit("cap", roof, 0, 31, 0, 0, { a: 15, b: 15, rise: 9, wing: 4, oct: 7, tone: 1 }),
    ]
    for (const i of [-1, 1]) for (const j of [-1, 1]) {
      const id = i + "-" + j
      for (const e of [0, 1]) {
        const x = i * (e ? 12 : 9), z = j * (e ? 9 : 12)
        parts.push(
          box("eaves-" + id + e, "plum", [x, 19, z], [x, 23, z]),
          sit("knot-" + id + e, lantern, x, 19, z, e * 90, { kind: 2 }),
          sit("fringe-" + id + e, lantern, x, 30, z, e * 90, { kind: 0 }),
        )
      }
    }
    return parts
  },
  cameras: [
    { id: "main", name: "福满灯楼", eye: [26, 18, 57], target: [0, 20, 0], fov: 46, rect: [0, 0, 1, 1] },
    { id: "riddle", name: "谜面", eye: [0.5, 2.62, 22.5], target: [0.5, 2.3, 12], fov: 58, rect: [0, 0, 1, 1] },
    { id: "gallery", name: "上月台", eye: [10.5, 26.62, -2.5], target: [0, 26.62, 1], fov: 73, rect: [0, 0, 1, 1] },
    { id: "floor", name: "旋梯", eye: [8, 4, 8], target: [-2, 4, 0], fov: 66, rect: [0, 0, 1, 1] },
  ],
})
