import type { Fills, Point } from "astra-canvas"
import { grain, Joinery, seq, tau } from "@/shared/lib/joinery.ts"

const { abs, cos, floor, hypot, PI, round, sin } = Math
const covers = [
  "rose", "wine", "scarlet", "copper", "sunset", "pear", "oak", "blush",
  "brass", "teal", "jade", "mint", "deep", "indigo", "blue", "sea",
]
const rise = 21
const terrace = 32
const shelfRadius = 93
interface Shelf {
  at: Point
  angle: number
}

function panels(): Shelf[] {
  const bays: Shelf[] = []
  // 书墙沿半圆转过十四道折面，南侧两翼各有三间直排书架。
  for (let i = 2; i >= 0; i--) bays.push({ at: [shelfRadius, 0, 11 + rise * i], angle: PI / 2 })
  for (let i = 0; i < 14; i++) {
    const angle = PI * (0.5 + (i + 0.5) / 14)
    bays.push({ at: [shelfRadius * sin(angle), 0, shelfRadius * cos(angle)], angle })
  }
  for (let i = 0; i < 3; i++) bays.push({ at: [-shelfRadius, 0, 11 + rise * i], angle: -PI / 2 })
  return bays
}

const bays = panels()

/** 按书脊的先后次序找格心。斜书架逐本取整会把两本书挤进同一个格子。 */
function spineCell({ at: [x, , z], angle }: Shelf, slot: number): Point {
  const s = sin(angle), c = cos(angle)
  const u = slot - 9.5
  const a = round(x + u * c), b = round(z - u * s)
  let distance = Infinity
  let cell: Point = [a, 0, b]
  for (let i = a - 1; i <= a + 1; i++) {
    for (let j = b - 1; j <= b + 1; j++) {
      const offset = (i - x) * c - (j - z) * s - u
      const depth = (i - x) * s + (j - z) * c
      const cost = offset * offset + depth * depth
      if (offset > -0.5 && offset <= 0.5 && cost < distance) {
        cell = [i, 0, j]
        distance = cost
      }
    }
  }
  return cell
}

export const stackFills: Fills = {
  volumes: {
    name: "一万本写到太阳的书",
    preview: "rose",
    apply({ local: [, y], params: { slot } }) {
      const row = floor(y - terrace) % rise
      if (row % 4 === 0) return row === 20 ? "brass" : "oak"
      const shelf = 5 * floor((y - terrace) / rise) + floor(row / 4)
      const color = grain(slot, shelf, 240)
      if (row % 4 === 3 && grain(slot, shelf, 64) > 0.77) return "walnut"
      if (row % 4 === 2 && color < 0.25) return color < 0.025 ? "beam" : "gold"
      const book = floor(grain(slot, shelf, 108) * covers.length)
      return covers[book]
    },
  },
  clockFloor: {
    name: "黄铜星芒与贝母嵌条",
    preview: "cream",
    apply({ local: [x, , z] }) {
      const u = z - 20
      const a = Math.atan2(x, u)
      const d = hypot(x, u)
      if (d < 9) return d < 7 ? "teal" : "gold"
      if (d < 50) {
        const point = Math.abs(((a / tau + 1 + 1 / 32) * 16) % 1 - 0.5)
        const tip = round(a * 16 / tau) % 2 === 0 ? 45 : 36
        const edge = tip - point * (tip - 15) * 2.05
        if (abs(d - 20) < 0.65 || abs(d - 33) < 0.72 || abs(d - 47) < 1.1) return "brass"
        if (d < edge) return sin(a * 16) > 0 ? "white" : "gold"
        if (d < 45) return d < 21 ? "teal" : "indigo"
        if (d > 48 && cos(a * 80) > 0.4) return "brass"
        return "night"
      }
      if (d < 52) return "gold"
      if (abs(x) < 9 && u > 0) return abs(x) === 7 ? "gold" : "rose"
      const tile = (floor((x + z) / 7) + floor((x - z) / 7)) % 2
      return tile === 0 ? "sand" : "cream"
    },
  },
  catwalk: {
    name: "环廊、书架下的木地板和镂空栏杆",
    preview: "oak",
    apply({ local: [x, y, z] }) {
      if (z > 64) return
      const r = hypot(x, Math.min(0, z))
      if (r > 96 || r < 80.3) return
      const i = floor(y)
      if (i === -2) return r < 84 ? "walnut" : undefined
      if (i === -1) return r < 82 ? "brass" : r > 91 ? "oak" : "pear"
      if (r >= 81.7) return
      const k = z < 0 ? round(Math.atan2(x, -z) * 82) : z
      if (i === 0) return k % 3 === 0 ? "brass" : undefined
      return abs(k) % 18 === 0 ? "honey" : "oak"
    },
  },
  steps: {
    name: "转身的楼梯",
    preview: "wine",
    apply({ local: [x, y, z], params: { turn } }) {
      // 回折时向厅心移十格，使下层的最后几级与上层的起步并排。
      const p = abs(x), u = turn * z
      const edge = turn < 0 ? 67 : 57
      const landing = abs(z) > 21
      if (!landing && (p < edge || p > edge + 8)) return
      const height = Math.min(rise, Math.max(0, floor((u + 22) / 2)))
      const h = floor(y) - height
      if (h === -2) return "walnut"
      const rail = landing ? p === 57 || abs(z) === 28 : p === edge || p === edge + 8
      if (h === -1) {
        const path = abs(p - edge - 4)
        if (path === 2) return "brass"
        return path < 2 || landing ? "wine" : "pear"
      }
      if (h === 0 && rail) return "oak"
      if (h === 1 && rail) return u % 7 === 0 ? "honey" : "gold"
      // 转角与书廊相接，栏杆的缺口留在同一个标高。
      if (landing && p >= 75 && h >= 0 && h <= 2) return "air"
    },
  },
}

/** 二十间书架，每层五排，每排二十册。书脊按地址逐列绘制，整齐转弯也不会串位。 */
export function stacks(library: Joinery): void {
  const rooms = library.group("stacks", undefined, "书海 · 五层回廊")
  for (const [i, shelf] of bays.entries()) {
    const b = rooms.group("case-" + i, { translate: shelf.at, rotate: shelf.angle * 180 / PI })
    b.box("back", "walnut", [0, 84.5, 1.2], [22, 105, 1.42])
    b.box("frame", "oak", [-10.5, 84.5, -0.9], [1.6, 105, 3.1])
    b.box("rim", "brass", [-10.5, 84.5, -2.4], [1.6, 105, 1.4])
    for (let level = 0; level < 5; level++) {
      const g = b.group("bays-" + level, { translate: [0, terrace + level * rise, 0] })
      g.box("stud", "brass", [-9.9, 6, -7], [1.3, 12, 1.35])
      g.box("pier", "walnut", [-9.9, 3, -7], [2.3, 6, 2.1])
      g.box("shaft", "pear", [-9.9, 10, -7], [1.36, 10, 1.36])
      g.box("capital", "brass", [-9.9, 12.5, -7], [2.6, 1.4, 2.3])
      g.line("arch", "oak", seq(24, t => [10.35 * cos(PI*t), 12.6 + 7.1 * sin(PI*t), -7]), 1.1)
      g.line("gold", "gold", seq(20, t => [10.45 * cos(PI*t), 12.6 + 7 * sin(PI*t), -8.1]))
      g.box("sconce", "honey", [-10, 9.2, -8.3], [1.37, 3.6, 1.52])
      g.box("sill", "brass", [-10, 7, -8.3], [1.7, 1, 1.8])
    }
  }
  // 转角处相邻的橱框局部重叠，最后嵌入书脊才能保住最靠边的书。
  for (const [i, shelf] of bays.entries()) {
    for (let k = 0; k < 20; k++) {
      const [x, , z] = spineCell(shelf, k)
      const slot = i * 20 + k
      rooms.add({
        id: "column-" + slot,
        kind: "box",
        center: [x, 84.5, z],
        size: [1, 105, 1],
        fill: "volumes",
        params: { slot },
      })
    }
  }
  for (let level = 1; level < 5; level++) {
    const storey = rooms.group("gallery-" + level, { translate: [0, terrace + level * rise, 0] })
    storey.box("landing", "catwalk", [0, 0, -16], [195, 4, 162])
  }
  for (const side of [-1, 1]) {
    for (let level = 0; level < 4; level++) {
      const s = rooms.group("stairs-" + side + "-" + level, { translate: [0, terrace + level * rise, 0] })
      s.add({
        id: "stair",
        kind: "box",
        center: [side * 70, 10.5, 0],
        size: [27, 27, 57],
        fill: "steps",
        params: { turn: level % 2 === 0 ? -1 : 1 },
      })
    }
  }
}

/** 把空白的一页留在读者能走到的地方，金线从场中星盘一直落到折页。 */
export function lectern(library: Joinery): void {
  const d = library.group("lectern", { translate: [0, terrace, 20] }, "下一页")
  d.cylinder("base", "deep", [0, 0.5, 0], 8, 1)
  d.cylinder("step", "brass", [0, 1.5, 0], 6.7, 1)
  d.cylinder("feet", "walnut", [0, 2.5, 0], 4.5, 1)
  d.box("bar", "oak", [0, 3.5, 0], [14, 1, 8])
  d.box("rim", "brass", [0, 4.5, 0], [13, 1, 8])
  for (const side of [-1, 1]) {
    const leaf = d.group("leaf-" + side, { scale: [side, 1, 1] })
    leaf.box("binding", "wine", [3, 5.5, 0], [7, 1, 9])
    leaf.box("pages", "vellum", [3, 6.5, 0], [5, 1, 7])
    leaf.box("lip", "white", [2.5, 7.5, 0], [4, 1, 7])
  }
  for (const z of [-2, 0, 2]) d.box("line-" + z, "walnut", [-2, 7.5, z], [z === 2 ? 2 : 4, 1, 1])
  d.line("bookmark", "scarlet", [[0, 6.3, -3], [0, 6.3, 4], [0, 6, 5], [0, 2.5, 6]])
  d.box("ink", "indigo", [6, 6.5, -3], [2, 2, 2])
  d.line("quill", "gold", [[6, 7, -3], [10, 14, -4]])
  d.line("wing", "sea", [[7, 10, -3], [8, 13, -3], [11, 15, -4]], 0.97)
  for (const side of [-1,1]) {
    d.box("light-" + side, "honey", [side*6, 7.5, 3], [1, 3, 1])
    d.box("flame-" + side, "beam", [side*6, 9.5, 3], [1, 1, 1])
  }
  for (const angle of [-120, -76, -42, 48, 76, 120]) {
    const row = library.group("desk-" + angle, { rotate: angle, translate: [0, terrace, 9] })
    row.box("carpet", "wine", [0, 0.47, 46], [22, 1, 7])
    row.box("runner", "rose", [0, 0.47, 46], [19, 1, 5])
    row.box("board", "oak", [0, 2.5, 45], [17, 1, 4])
    for (const x of [-7, -3, 3, 7]) {
      row.box("leg-" + x, "walnut", [x, 1.5, 45], [1.6, 2, 3.4])
      row.box("seat-" + x, "pear", [x, 1.5, 48], [2.3, 1, 2.2])
      row.box("sheet-" + x, "vellum", [x, 3.5, 46], [2, 1, 1.5])
    }
    row.box("burner", "brass", [0, 4.5, 44], [1.35, 3, 1.35])
    row.box("light", "beam", [0, 6.5, 44], [1.52, 2, 1.52])
    row.box("shade", "jade", [0, 7.5, 44], [3, 1, 3])
  }
}
