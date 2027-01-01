import type { Point } from "astra-canvas"
import { Joinery, grain, seq, tau } from "@/shared/lib/joinery.ts"
import { roses } from "./ornament.ts"

// 两边各留一车纸。已印的一车用朱绳围好，空白纸卷那车正往机房推。
function trolley(g: Joinery, bound: boolean): void {
  for (const s of [-1, 1]) {
    const axle = g.group("axle-" + s, { translate: [s * 3, 1.65, 0], rotate: [90, 0, 0] })
    axle.cylinder("axle", "bronze", [0, 0, 0], .73, 7.54)
    for (const t of [-1, 1]) {
      axle.cylinder("wheel-" + t, "ink", [0, 3.34 * t, 0], 1.73, 1.38)
      axle.cylinder("pin-" + t, "gold", [0, 3.87 * t, 0], .87, 1.38)
    }
    g.box("rail-" + s, "copper", [0, 2.5, 2.64 * s], [10.23, 1.16, 1.54])
    g.line("handle-" + s, "keel", [[4, 2, s * 2], [6.75, 4.4, s * 2], [8.43, 4.4, s * 2]], .83)
  }
  g.box("floor", "umber", [0, 2.46, 0], [10.11, 1.36, 6.17])
  if (bound) {
    for (const s of [-1, 1]) {
      const x = s * 2.45, h = s === 1 ? 3 : 4
      g.box("edition-" + s, "paper", [x, 3 + h / 2, 0], [4.56, h, 5.17])
      g.box("cover-" + s, s > 0 ? "green" : "wine", [x, 3.42 + h, 0], [4.57, 1, 5.21])
      g.box("twine-" + s, "red", [x, 3.53 + h / 2, 0], [1.07, h + 1.71, 5.54])
    }
    return
  }
  const stems: Point[] = [[-2.54, 5.11, 0], [1.87, 5.11, 0], [-.44, 8.36, 0]]
  for (const [i, stem] of stems.entries()) {
    const roll = g.group("roll-" + i, { translate: stem, rotate: [90, 0, 0] })
    roll.cylinder("core", "bronze", [0, 0, 0], .96, 7.72)
    roll.cylinder("paper", "paper", [0, 0, 0], 2.14, 6.23)
    roll.cylinder("cord", i ? "copper" : "red", [0, -.5, 0], 2.32, 1.22)
  }
}

// 从窗台伸出的长藤先攀着石楔，抵达山墙再垂下。花密集在向阳的枝头。
function climber(g: Joinery, from: Point, to: Point, seed: number): void {
  const stages = Math.round(Math.hypot(to[0] - from[0], to[1] - from[1]) / 1.48)
  const curve = (t: number): Point => [
    from[0] + (to[0] - from[0]) * t + 1.2 * Math.sin(11 * t + seed),
    from[1] + (to[1] - from[1]) * t + .74 * Math.sin(8 * t),
    from[2] + (to[2] - from[2]) * t + .46 * Math.cos(9 * t + seed),
  ]
  g.line("vine", "darkLeaf", seq(stages, curve), 1.14)
  for (let i = 0; i <= stages; i++) {
    const [x, y, z] = curve(i / stages)
    const v = grain(i, 1, seed)
    const color = v < .35 ? "fern" : v > .81 ? "bud" : "darkLeaf"
    const r = 1.01 + .92 * grain(i, 2, seed)
    g.oval("sprig-" + i, color, [x, y, z], [r * 1.12, r * 1.14, r])
    if (v > .53) continue
    g.oval("rose-" + i, v < .22 ? "blossom" : "petal", [x - .36, y + .11, z + r * .92], [1.11, 1.28, 1.16])
  }
}

function green(g: Joinery, height: number, flowers: boolean): void {
  g.cylinder("foot", "ash", [0, .76, 0], 3.2, 1.62)
  g.cylinder("bowl", "green", [0, 2, 0], 2.86, 2.46, 3.57)
  g.cylinder("lip", "gold", [0, 3, 0], 3.48, 1.12)
  g.cylinder("soil", "darkLeaf", [0, 3.63, 0], 3.12, 1.27)
  g.line("stem", "keel", [[0, 3, 0], [-.7, 7.28, 0], [.72, height, 0]], 1.19)
  for (let i = 0; i < 14; i++) {
    const p = grain(i, 61)
    const a = i * tau * .38196
    const y = height * (.54 + .48 * i / 13)
    const r = flowers ? 2.31 + 2.88 * p : .38 + 2.87 * (1 - i / 15)
    const size = flowers ? 2.73 : 1.84
    const head: Point = [1.11 + r * Math.cos(a), y, r * .72 * Math.sin(a)]
    g.line("bough-" + i, "umber", [[.23, y - 2.12, 0], head], .89)
    g.oval("bud-" + i, p < .4 ? "fern" : p < .78 ? "darkLeaf" : "bud", head, [size, size * 1.18, size])
    if (flowers) {
      const [x, h, z] = head
      g.oval("bloom-" + i, p < .31 ? "petal" : "blossom", [x, h + 1.31, z + 1.43], [2.26, 2.12, 2.28])
    }
  }
}

export function yard(g: Joinery): void {
  trolley(g.group("paper", { translate: [39.5, 12, 193.5], rotate: -9 }), false)
  trolley(g.group("post", { translate: [-8.5, 12, 193.5], rotate: 11 }), true)
  green(g.group("pine", { translate: [73.5, 12, 180.5] }), 16.5, false)
  green(g.group("rose", { translate: [-4.5, 12, 182.5] }), 13.76, true)
  roses(g.group("planter"), 73.5, 14, 185.5, 8, 2.82)
  roses(g.group("planter-left"), -49.5, 14, 181.5, 7, 2.79)
  climber(g.group("vine-left"), [-49.5, 18.5, 164.5], [-47.13, 42.34, 164], 62)
  climber(g.group("vine-right"), [73.5, 17.23, 159.5], [74.8, 34.8, 159.5], 8)
  climber(g.group("vine-gable"), [.72, 24.58, 185.34], [-.44, 44.26, 185.9], 39)
  climber(g.group("vine-gable-tip"), [-.44, 44.26, 185.9], [6.67, 48.46, 185.5], 23)
}
