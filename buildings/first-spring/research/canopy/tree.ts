import type { Point } from "astra-canvas"
import { Craft, offset, polar, range, tau } from "../craft.ts"

// A pollarded specimen growing out of the central warm spring. Every lateral
// has its own crown and a handful of pendant flower sprays.
export function motherTree(c: Craft, random: (key: string | number) => number) {
  c.disc("basin", [0, 20, 0], 13.25, 1, "spring")
  c.band("rim", [0, 20, 0], 12.5, 13.8, 1, "champagne")
  c.disc("heart", [0, 21, 0], 6.2, 1, "moss")
  c.line(
    "heartwood",
    [
      [0, 21, 0],
      [-1, 25, 1],
      [1, 28, 1],
      [2, 31, -1],
      [2, 35, -2],
    ],
    "bark",
    3.18,
  )
  c.line(
    "leader",
    [
      [2, 34, -2],
      [0, 39, -3],
      [-2, 46, -1],
      [-1, 51, 1],
      [1, 58, 1],
    ],
    "bark",
    2.28,
  )
  for (let i = 0; i < 10; i++) {
    const a = (i * tau) / 10
    const g = c.group("root-" + i, "暖泉根")
    g.line(
      "root",
      [polar(1.9, 27, a), polar(4.5, 23, a), polar(7, 21, a - 0.27), polar(10, 20, a - 0.24)],
      "bark",
      1.34,
    )
    g.bulb("fern", polar(5.6, 22, a + 0.3), [2.4, 1.6, 2.3], "crown", { tone: i % 4 ? 0 : 2 })
    const leaf = polar(10.8, 21, a)
    g.disc("lily", leaf, 1.78, 1, i % 2 ? "grove" : "fern")
    if (i % 2 === 0) g.tile("flower", offset(leaf, 0, 1, 0), "rose")
  }
  for (let i = 0; i < 17; i++) {
    const a = 0.33 + 2.399963 * i
    const g = c.group("bough-" + i, "垂枝樱")
    const u = i / 16,
      y = 37 + 21 * u + random(i) * 2
    const length = 17.1 + 3.1 * random(i + 20) - 12 * u ** 3
    const origin: Point = u < 0.34 ? [2, 32, -1] : u < 0.65 ? [1, 37, -3] : [-1, 44, -2]
    const elbow = polar(0.44 * length, y - 7.3, a + 0.37)
    const mid = polar(0.77 * length, y - 4, a + 0.13)
    const tip = polar(length, y, a)
    g.line("wood", [origin, offset(elbow, 0, -2, 0), elbow, mid], "bark", u < 0.55 ? 1.68 : 1.33)
    g.line("twig", [mid, polar(length * 0.89, y - 1, a + 0.04), tip], "bark", 1.03)
    for (const side of [-1, 1]) {
      const end = polar(length * (0.93 + 0.065 * side), y + 1.5 * side, a + 0.27 * side)
      g.line("fork-" + side, [mid, end], "bark", 0.84)
      g.bulb("tuft-" + side, end, [4.36, 3.15, 4.9], "crown", { tone: 1 })
    }
    g.bulb("shadow", offset(elbow, 0, 4, 0), [5.5, 3.2, 4.8], "crown", { tone: i % 3 === 2 ? 0 : 1 })
    g.bulb("plume", tip, [5.2, 4.1, 5.3], "crown", { tone: 1 })
    for (let k = 0; k < 7; k++) {
      const angle = a + (0.52 * k - 1.8)
      const start = offset(polar(3.6, y, angle), tip[0], 0, tip[2])
      const h = 3 + random(i + "-drop-" + k) * 7
      g.line("cluster-" + k, [start, offset(start, 0, -h * 0.72, 0)], k % 3 ? "sakura" : "rose", 0.91)
      g.line("tip-" + k, [offset(start, 0, -h * 0.72, 0), offset(start, 0, -h, 0)], k % 2 ? "blush" : "rose")
    }
    if (i < 9) {
      const foot = offset(mid, 0, -4.2 - random("light-" + i) * 4, 0)
      g.line("chain", [mid, foot], "fence")
      g.bulb("lantern", foot, [1.38, 1.8, 1.38], "lamp")
      g.tile("tassel", offset(foot, 0, -2, 0), "honey")
    }
  }
  c.bulb("spire", [1, 59, 1], [6, 5, 6], "crown", { tone: 1 })
  for (const side of [-1, 1]) {
    c.line(
      "sap-" + side,
      range(14, (i) => polar(3, 23 + i * 0.56, side + i * 0.165)),
      "ivy",
      0,
      { tone: 4 },
    )
  }
}
