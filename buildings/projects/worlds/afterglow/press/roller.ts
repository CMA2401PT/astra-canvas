import type { Fill, Point } from "astra-canvas"
import { Joinery, clamp, seq } from "@/shared/lib/joinery.ts"

// 从滚筒到收纸端，沿 +Z 方向先经过题字，再经过几行正文和落款。
// 题字与发黄的纸边共用一张曲面，坡度变化时不会有字钉悬在纸面上。
const sunrise = [
  ".#####.....#...",
  ".#...#..#..#..#",
  ".#...#..#..#..#",
  ".#####..#######",
  ".#...#.....#...",
  ".#...#..#..#..#",
  ".#...#..#..#..#",
  ".#####..#######",
  "........#.....#",
]
const signature = [
  "###.#.#.###",
  "..#.#.#.#.#",
  "###.###.#.#",
  "#.....#.#.#",
  "###...#.###",
]

const printed: Fill = {
  name: "落在纸上的日出", preview: "chalk",
  apply({ local: [x, y, z], params: p }) {
    const paper = p.main ? 9 : 7
    const column = Math.round(x)
    const a = Math.abs(column)
    const row = Math.floor(z)
    const t = clamp((z - 2) / (p.main ? 17 : 15))
    const slope = p.main ? 13 : 10
    const top = p.exit - slope * t * t * (3 - 2 * t)
    const thickness = top - y
    if (thickness > 1.42 + 2 * t * (1 - t) || thickness < 0) return
    if (a >= paper) return "vellum"
    if (a === paper - 1) return row % 6 === 1 ? "copper" : "paper"
    const type = p.main ? sunrise : signature
    const line = row - (p.main ? 5 : 6)
    if (type[line]?.[column + (p.main ? 7 : 5)] === "#") return "ebony"
    if (row === 2 || row === (p.main ? 15 : 12)) return "copper"
    if (row === 3 && a < paper - 3) return "shade"
    if (row >= 17 && row < 25) {
      if (column >= paper - 4 && row >= 21) return a === paper - 3 && row === 22 ? "paper" : "red"
      if (row % 2 === 1 && column < paper - 4 && (column + row * 2) % 9 !== 0) return "shade"
    }
    return thickness > 1.22 ? "paper" : "chalk"
  },
}

// 轮圈与齿尖分成内外两层。轮辐向轮缘弯折，肋缝一直透到机身。
const gear: Fill = {
  name: "透空飞轮", preview: "gold",
  apply({ local: [x, y, z], params: p }) {
    const r = Math.hypot(x, y)
    const t = Math.atan2(y, x) + p.phase
    if (r > p.r + 1.03) return
    if (r > p.r - .12) {
      if (Math.cos(t * p.teeth) < -.17) return
      return z > 0 ? "edge" : "copper"
    }
    if (r > p.r - 1.67 || r <= 1.8) return z > 0 ? "gold" : "bronze"
    if (r > p.r - 2.21 && p.r > 6.3) return "copper"
    if (Math.abs(Math.sin((t - .062 * r) * 3)) * r < 1.94) return z > 0 ? "gold" : "copper"
  },
}

function wheel(g: Joinery, r: number, phase: number): void {
  const width = 2 * r + 3.51
  g.add({
    id: "flywheel", kind: "box", fill: "gear", center: [0, 0, 0], size: [width, width, 2.6],
    params: { r, teeth: r > 6 ? 17 : 11, phase },
  })
  const cap = g.group("cap", { rotate: [90, 0, 0] })
  cap.cylinder("hub", "iron", [0, 0, 0], 2.04, 4.66)
  cap.cylinder("key", "gold", [0, 2.31, 0], 1.16, 1.33)
}

// 三根压辊共用两只铸铁轴座，筒身穿过腹板，外圈的黄铜箍压住辊芯。
function roller(g: Joinery, width: number, radius: number, material: string): void {
  g.cylinder("axle", "dusk", [0, 0, 0], 1.31, width + 11.35)
  g.cylinder("drum", material, [0, 0, 0], radius, width)
  for (const s of [-1, 1]) {
    const end = s * width * .5
    g.cylinder("shoulder-" + s, "bronze", [0, end, 0], radius + .6, 1.2)
    g.cylinder("ring-" + s, "gold", [0, end + .89 * s, 0], radius + .22, 1.21)
    g.cylinder("bearing-" + s, "copper", [0, end + 4.04 * s, 0], radius * .66, 2.55)
    g.cylinder("end-" + s, "gold", [0, end + 5.45 * s, 0], 1.19, 1.46)
  }
}

function chassis(g: Joinery, main: boolean, side: number, w: number, exit: number): void {
  const x = side * (w + 3.52)
  const ledge = exit + 4
  g.box("foot", "ink", [x, 13.5, -.5], [5.88, 3, 32])
  g.box("sole", "gold", [x, 15.53, -.5], [5.83, 1.14, 31])
  g.box("block", "iron", [x, 17, -4], [4.55, 2.95, 23])
  g.box("return", "ink", [x, 17.58, 11], [4.39, 4.28, 7])
  g.box("column", "ebony", [x, (ledge + 17) / 2, -3.5], [4.63, ledge - 17, 6])
  g.box("glint", "dusk", [x, (ledge + 17) / 2, -.57], [3.47, ledge - 17, 1.92])
  g.box("spine", "copper", [x, (ledge + 17) / 2, .46], [1.33, ledge - 17, 1.14])
  g.box("head", "ink", [x, ledge, -3.6], [5.74, 4.43, 7.2])
  g.box("collar", "gold", [x, ledge + 1.57, -3.6], [5.74, 1.12, 7.2])
  g.line("heel", "iron", [[x, 17, -15], [x, exit, -15], [x, exit + 4, -11], [x, ledge, -4]], 2.17)
  g.line("flash", "copper", [[x + side * 1.73, 17, -15], [x + side * 1.73, exit, -15],
    [x + side * 1.73, exit + 4, -11], [x + side * 1.73, ledge, -4]], 1.18)
  g.line("slide", "ink", [[x, exit - 4, -3], [x, 18, 13]], 2.27)
  g.line("edge", "dusk", [[x + 1.6 * side, exit - 3, -3], [x + side * 1.62, 19, 13]], 1.24)
  g.line("hose", "copper", [[x, 19, 11], [x + 3.5 * side, 19.5, 9], [x + 3.5 * side, 22, 4],
    [x + 3.5 * side, exit + 2, 1], [x, exit + 1, -2]], 1, true)
  g.cylinder("nut", "gold", [x, ledge + 3.01, -3.6], 2.18, 2.21)
  g.cylinder("bar", "ink", [x, ledge + 5.06, -3.6], .84, 3.22)
  g.cylinder("cap", "gold", [x, ledge + 6.3, -3.6], 2.54, 1.14)
  const big = main ? side < 0 : side > 0
  const r = big ? (main ? 7.24 : 6.58) : 4.48
  const y = big ? exit - 4.2 : exit + .55
  const axis = x + side * (big ? 3.28 : 1.6)
  g.line("boss", "iron", [[x, y, -1], [axis, y, 4], [axis, y, 11]], 1.86)
  g.line("stanchion", "ink", [[x, 16, 10], [axis, y, 8]], 1.76)
  wheel(g.group("drive", { translate: [axis, y, 12.5] }), r, big ? .17 : .51)
  if (!big) {
    const pilot = g.group("governor", { translate: [x + 1.2 * side, y - 9.1, 12.6] })
    wheel(pilot, 3.61, .32)
    pilot.box("pin", "bronze", [0, 0, -3], [2.3, 2.4, 6])
  }
}

// 纸卷从后侧木架送入，绕过墨辊，在亮铜压辊下盖印，最后落在向码头伸出的斜托上。
function machine(g: Joinery, main: boolean): void {
  const w = main ? 9 : 7
  const exit = main ? 31 : 27, out = main ? 18 : 17
  const drum = (name: string, y: number, z: number, radius: number, fill: string): void => {
    roller(g.group(name, { translate: [0, y, z], rotate: [0, 0, 90] }), 2 * w + 1, radius, fill)
  }
  g.box("base", "ink", [0, 13, -2.5], [2 * w + 9, 2, 26])
  g.box("bed", "iron", [0, 15.23, -3.5], [2 * w + 8, 2.51, 25])
  for (const side of [-1, 1]) chassis(g.group("side-" + side), main, side, w, exit)
  drum("in", exit - 3, -14.5, main ? 5.7 : 4.65, "vellum")
  drum("ink", exit + 3.8, -11, 2.03, "ebony")
  drum("below", exit - 3.8, -1.5, 2.89, "ink")
  drum("bronze", exit + 3.28, -1.5, 3.53, "gold")
  for (const s of [-1, 1]) {
    const mount = g.group("mount-" + s, { translate: [s * (w - .88), exit + 3.28, -1.5], rotate: [0, 0, 90] })
    mount.cylinder("rim", "copper", [0, 0, 0], 3.74, 1.21)
    mount.cylinder("clip", "iron", [0, s * .86, 0], 3.69, 1.08)
  }
  g.box("reflection", "edge", [0, exit + 4.43, 1.86], [2 * w - 5, 1.3, .82])
  g.box("platen", "iron", [0, exit + 7.35, -4.5], [w * 2 + 8, 2.97, 6.12])
  g.box("stripe", "gold", [0, exit + 7.18, -1.4], [w * 2 + 6, 1.08, 1.19])
  for (let x = -w; x <= w; x += 3)
    g.oval("rivet-" + x, "gold", [x, exit + 7.83, -.43], [.82, .82, 1.4])
  g.box("leaf", "paper", [0, exit - .3, -7.53], [2 * w - 1, 1.33, 15.21])
  for (const side of [-1, 1]) {
    const grip = g.group("grip-" + side)
    const x = side * (w + 1)
    grip.line("brace", "iron", [[x, 13, 13], [x, out - 2.16, 25.53], [x, out - 2, 12]], 1.43)
    grip.line("rack", "keel", [[x, exit - 2, -2], [x, exit - 2, 3], [x, out - 2.3, 18], [x, out - 2.3, 25]], 1.31)
    grip.line("lip", "gold", [[x, exit - .85, -1], [x, exit - .85, 3], [x, out - 1.23, 18], [x, out - 1.23, 25]], .78)
    grip.box("table", "ink", [x, 13.7, 25], [3.17, 3.48, 5.47])
    grip.box("strip", "bronze", [x, 15.25, 25], [3.21, 1, 5.56])
    grip.box("rail", "bronze", [x, 12.5, 20.46], [2.32, 1, 18.3])
    grip.box("peg", "gold", [x, 13.53, 29], [2.31, 1.34, 2.3])
  }
  drum("out", out - 2.42, 25, 2.1, "bronze")
  const route = (side: number): Point[] => seq(24, u => {
    const z = u * 25
    const t = clamp((z - 2) / (main ? 17 : 15))
    return [side * w, exit - 2.26 - (exit - out) * t * t * (3 - 2 * t), z]
  })
  g.strip("tray", "dusk", route(-1), route(1), 1.1)
  g.add({
    id: "print", kind: "box", fill: "printed", center: [0, (exit + out) / 2 - 1, 12.5],
    size: [w * 2 + 1, exit - out + 4, 25], params: { main: +main, exit },
  })
}

export function presses(g: Joinery): void {
  machine(g.group("west", { translate: [-28.5, 0, 161] }), true)
  machine(g.group("east", { translate: [56.5, 0, 151] }), false)
}

export const rollerFills = { gear, printed }
