import type { Fill, Point } from "astra-canvas"
import { Joinery, seq, tau } from "@/shared/lib/joinery.ts"
import { lantern, roses } from "./ornament.ts"

const roofY = (a: number): number => 66.8 - .94 * a - .009 * a ** 2

// 雨槽的边线随坡度收窄，红瓦在两块之间交缝。老虎窗挑在机房上方。
const shingles: Fill = {
  name: "朱陶平瓦", preview: "coral",
  apply({ local: [x, y, z], random }) {
    const a = Math.abs(x)
    const slope = roofY(a) - y
    if (slope < 0 || slope > 2.6) return
    const border = Math.min(z - 118, 186 - z)
    if (border < 1) return slope < 1.2 ? "gold" : "bronze"
    if (border < 3 || a <= 1) return "wine"
    if (slope > 1.8) return "keel"
    if (Math.floor(z) % 9 === 0) return "copper"
    const hue = random(11)
    return hue < .17 ? "persimmon" : hue < .23 ? "coral" : "rose"
  },
}

// 十二瓣铅玻璃在正门上方合成一轮太阳，半圆以下的竖条保留通往海边的开口。
const glazing: Fill = {
  name: "日轮花窗", preview: "mint",
  apply({ local: [x, y], uvw: [, , depth], random }) {
    const a = Math.abs(x), b = y - 30.5
    if (y > roofY(a) - 1) return
    const r = Math.hypot(a, Math.max(0, b))
    if (r >= 13.4) {
      if (r < 14.5) return "keel"
      if (r < 15.6) return "paper"
      if (y < 18) return "ash"
      if (y > 48 && Math.abs(y - 52.5) <= 5 && a <= 5) return "iron"
      return random(2) > .92 ? "vellum" : "cream"
    }
    if (depth > .54) return
    if (b < 0) {
      if (a <= 4 && y < 24) return
      if (a === 5 || a === 12 || y < 17 || y > 29) return "bronze"
      if (a === 9 || Math.floor(y) % 6 === 3) return "ink"
      return y < 22 ? "sun" : a > 9 ? "mint" : "lake"
    }
    const t = Math.atan2(b, x)
    if (r < 3.5) return "flame"
    if (r < 4.4) return "gold"
    if (r < 5.5) return "ink"
    if (r < 8.6) return Math.abs(Math.sin(t * 8)) < .38 ? "gold" : "sun"
    if (r < 9.5 || Math.abs(Math.sin(t * 12)) * r < 5.4) return "iron"
    if (r > 12.5) return "edge"
    const petal = Math.floor(12 * t / Math.PI)
    return petal % 3 === 1 ? "ruby" : r < 11 ? "mint" : "lake"
  },
}

const lettering = [
  "###..###.#####.###",
  "#..#.#.#...#...#..",
  "#..#.#.#...#...###",
  "#..#.#.#...#.....#",
  "##...###...#...###",
]
const sign: Fill = {
  name: "旧金字漆牌", preview: "green",
  apply({ uvw: [u, v] }) {
    return lettering[Math.floor((1 - v) * 5)][Math.floor(u * 18)] === "#" ? "edge" : "ink"
  },
}

// 墙面挑出的钟盘朝着港口，指针停在天色将亮的时候。
function clock(g: Joinery, z: number): void {
  const y = 53.5
  g.box("sill", "stone", [0, 47.6, z], [13, 1.52, 3])
  const face = g.group("face", { translate: [0, y, z + 1], rotate: [90, 0, 0] })
  face.cylinder("back", "bronze", [0, 0, 0], 6.1, 2.22)
  face.cylinder("ivory", "paper", [0, 1.25, 0], 4.36, 1.51)
  face.ring("rim", "gold", [0, 1.33, 0], 5.02, .87)
  for (let i = 0; i < 12; i++) {
    const a = i * tau / 12
    face.oval("tick-" + i, "copper", [4 * Math.cos(a), 2.1, 4 * Math.sin(a)], [.83, .83, .83])
  }
  face.line("hands", "ink", [[0, 2.34, 2.4], [0, 2.34, 0], [2.42, 2.34, -2.42]], .83)
  face.oval("knob", "gold", [0, 2.83, 0], [1, 1, 1])
}

function porch(g: Joinery): void {
  for (const s of [-1, 1]) {
    const pier = g.group("jamb-" + s)
    const x = s * 16
    pier.box("base", "shade", [x, 14, 183], [5.51, 4, 5.7])
    pier.box("plinth", "stone", [x, 16.5, 183], [5.4, 2.1, 5.41])
    pier.box("flute", "stone", [x, 29.5, 183], [4.3, 25, 4.3])
    pier.box("reed", "paper", [x, 29.5, 185], [1.46, 25, 1.76])
    pier.box("reed-l", "cream", [x + s, 29.5, 185], [1.3, 25, 1.41])
    pier.box("capital", "cream", [x, 41.25, 183], [5.4, 2.21, 5.43])
    pier.box("gold", "gold", [x, 40, 183], [5.34, 1, 5.3])
    pier.box("post", "keel", [s * 5, 19.75, 185], [1.83, 10, 6])
    pier.box("brass", "gold", [s * 5, 19.75, 188], [1.1, 9.6, 1.23])
    pier.box("jewel", "green", [s * 5, 16.5, 187.5], [3, 3, 3])
    pier.line("bracket", "iron", [[s * 8, 26, 184], [s * 8, 30, 189], [s * 8, 30, 183]], .96)
    pier.line("stem", "bronze", [[x, 28, 184], [x, 30, 187], [x, 30, 190]], .94)
    lantern(pier.group("lamp"), x, 27, 190)
    roses(pier.group("box"), 10 * s, 16.5, 185.5, 6, 4.1)
  }
  const arch = (r: number, z: number): Point[] => seq(28, t =>
    [r * Math.cos(t * Math.PI), 30.5 + r * Math.sin(t * Math.PI), z])
  g.line("shadow", "bronze", arch(13.6, 184.4), 1.13)
  g.line("stone", "paper", arch(15, 184.6), .94)
  g.line("bead", "gold", arch(14.1, 185.08), .79)
  g.box("keystone", "cream", [0, 45, 184.7], [3.42, 4, 3])
  g.box("keystone-top", "gold", [0, 46.6, 185], [4.52, 1, 3])
  g.box("lintel", "bronze", [0, 24, 185], [22, 2, 6])
  g.box("board", "gold", [0, 26.5, 188], [22, 7.09, 2.41])
  g.box("frame", "green", [0, 26.5, 189], [20, 7, 1.47])
  g.box("sign", "sign", [0, 26.5, 190], [18, 5, 1])
  g.box("roof", "bronze", [0, 30.5, 187], [23, 1, 7])
  g.box("rim", "edge", [0, 30.5, 190], [23, 1, 1])
  clock(g.group("clock"), 184.5)
}

// 小斜顶横搭在老虎窗上，朝向两侧机房。
function dormer(g: Joinery): void {
  g.box("sill", "stone", [0, 49, 0], [9, 1.2, 4])
  g.box("frame", "keel", [0, 52.3, 0], [7, 6.1, 2])
  g.box("glass", "sun", [0, 52.3, .88], [5, 6.1, 1.4])
  g.box("mullion", "bronze", [0, 52.6, 1.38], [1.16, 6, 1.2])
  g.box("cross", "bronze", [0, 53.3, 1.38], [5, 1.13, 1.2])
  g.face("pediment", "cream", [[-4, 55, .62], [0, 59, .62], [4, 55, .62]], 1.93)
  for (const s of [-1, 1]) {
    g.box("return-" + s, "cream", [s * 3, 52, -2.68], [1.8, 6, 5.5])
    g.face("tile-" + s, "rose", [[0, 59, 2], [s * 5, 54, 2], [s * 5, 54, -8], [0, 59, -8]], 1.74)
    g.line("verge-" + s, "gold", [[s * 5, 54, 2.5], [0, 59, 2.5]], .94)
  }
}

export function facade(g: Joinery): void {
  const home = g.group("house", { translate: [15.5, 0, 0] })
  home.box("south", "glazing", [0, 39.5, 182.5], [37, 55, 3])
  home.box("north", "glazing", [0, 39.5, 122.5], [37, 55, 3], { translate: [0, 0, 245], rotate: 180 })
  for (const s of [-1, 1]) {
    const side = home.group("side-" + s, { translate: [18 * s, 0, 152.5], rotate: s * 90 })
    side.add({
      id: "wall", kind: "box", fill: "windows", center: [0, 28.5, 0], size: [61, 33, 2.45],
      params: { h: 33, n: 5, pitch: 12.2, salt: s },
    })
    for (const y of [17, 25, 42]) side.box("sill-" + y, "stone", [0, y + .5, 0], [61, 1.2, 4])
    for (let i = 0; i <= 5; i++)
      side.box("pier-" + i, "cream", [i * 12.2 - 30.5, 28.5, 0], [2.27, 33, 3.89])
    side.box("gutter", "copper", [0, 43, 2.4], [67, 2.31, 2.29])
    side.box("eaves", "gold", [0, 43.3, 3.41], [67, 1.19, 1.1])
  }
  home.box("roof", "shingles", [0, 54, 152], [43, 28, 68])
  for (const side of [-1, 1]) {
    const roof = home.group("roof-" + side)
    for (const [i, z] of [132, 152, 172].entries())
      dormer(roof.group("dormer-" + i, { translate: [14 * side, 0, z], rotate: side * 90 }))
    const verge = (y: number, z: number): Point[] => seq(15, t => [21 * t * side, roofY(21 * t) + y, z])
    roof.line("lip", "bronze", verge(-.96, 185.5), 1.75)
    roof.line("tile", "coral", verge(.16, 186.44), 1.12)
    roof.line("ornament", "gold", verge(-1.1, 187), .86)
    roof.line("cornice", "paper", verge(-3.13, 184.1), 1.36)
    roof.line("return", "copper", verge(-1.5, 118.5), 1.49)
  }
  home.box("ridge", "wine", [0, 66.5, 152], [3.14, 2.2, 69])
  home.box("edge", "coral", [0, 67.7, 152], [1.59, 1.27, 69])
  for (const z of [120, 184]) {
    home.cylinder("socket-" + z, "green", [0, 68.25, z], 2.26, 3.21, 1.48)
    home.cylinder("rod-" + z, "gold", [0, 71.5, z], 1.1, 7, .41)
    home.oval("tip-" + z, "gold", [0, 72.6, z], [1.29, 1.23, 1.31])
  }
  porch(home.group("porch"))
}

export const frontFills = { glazing, shingles, sign }
