import type { Fill, Point } from "astra-canvas"
import { Joinery, seq, tau } from "@/shared/lib/joinery.ts"
import { roses } from "./ornament.ts"

// 圆窗塔的背后嵌进正房。贴着边缘立双层窗，给东面留出一条能走到机身边的窄巷。
export const oriel: Fill = {
  name: "铜顶玻璃亭", preview: "cream",
  apply({ local: [x, y, z] }) {
    const a = Math.atan2(z, x)
    const r = Math.hypot(x, z)
    if (r < 3.94) return
    if (y < 17) return "stone"
    if (y < 21 || y > 28 && y < 32 || y > 39) return r < 4.5 ? "stone" : "cream"
    if (Math.abs(Math.sin(3 * a + .73)) * r < 2.26) return "bronze"
    if (r > 4.89) return
    if (Math.floor(y) === 25 || Math.floor(y) === 36) return "copper"
    return y > 28 ? "sun" : "lake"
  },
}

function pavilion(g: Joinery): void {
  g.cylinder("base", "ash", [0, 14, 0], 5.68, 4.2, 5.11)
  g.cylinder("tower", "oriel", [0, 28.5, 0], 5.19, 26.7)
  for (const y of [17, 29, 40]) {
    const fascia = g.group("frieze-" + y)
    fascia.cylinder("bed", "stone", [0, y, 0], 5.73, 2.17, 6.17)
    fascia.cylinder("rim", "gold", [0, y + 1, 0], 6.24, 1.14)
  }
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI - .73) / 3
    const at = (r: number, y: number): Point => [r * Math.cos(a), y, r * Math.sin(a)]
    g.line("pillar-" + i, "cream", [at(5.21, 18.3), at(5.21, 28.4)], .93)
    g.line("reed-" + i, "copper", [at(5.31, 31.4), at(5.31, 40.4)], .91)
  }
  g.cylinder("cap", "bronze", [0, 42.5, 0], 6.95, 2.32)
  g.cylinder("onion", "green", [0, 45.36, 0], 7.47, 4.62, 5.33)
  g.cylinder("steeple", "jade", [0, 52.2, 0], 5.33, 9.28, 1.18)
  g.cylinder("wrap", "gold", [0, 56, 0], 1.75, 1.79)
  for (let i = 0; i < 8; i++) {
    const a = i * tau / 8
    const point = (r: number, y: number): Point => [r * Math.cos(a), y, r * Math.sin(a)]
    g.line("rib-" + i, i % 2 ? "green" : "gold",
      [point(7.12, 43.3), point(5.26, 47.68), point(1.02, 56)], .77)
  }
  g.cylinder("rod", "gold", [0, 58, 0], .82, 6.78)
  g.oval("knob", "edge", [0, 58.8, 0], [1.63, 1.57, 1.63])
  roses(g.group("roses"), .66, 30.55, 5.14, 7, 7.81)
}

// 东厂的排风窗突出拱面。六根叶片的斜率各异，从码头能看到轮外的铜圈。
function ventilator(g: Joinery): void {
  g.face("end", "cream", [[-10, 44, 0], [0, 56, 0], [10, 44, 0]], 2.11)
  g.box("base", "keel", [0, 44, 0], [17.32, 2.19, 4.48])
  g.box("bead", "gold", [0, 43.55, 1.83], [18.13, 1.22, 1.18])
  for (const s of [-1, 1]) {
    const side = g.group("side-" + s)
    side.face("roof", "rose", [[0, 56, 2], [s * 11, 44, 2], [s * 11, 44, -12], [0, 56, -12]], 1.8)
    side.face("back", "bronze", [[0, 56, -12], [s * 11, 44, -12], [0, 44, -12]], 1.44)
    side.line("gutters", "wine", [[s * 11, 44, -13], [s * 11, 44, 2]], 1.25)
    for (let k = 0; k < 4; k++)
      side.line("eave-" + k, k ? "persimmon" : "coral", [[0, 56.4, 2 - k * 4], [s * 11, 44, 2 - k * 4]], 1.12)
    side.line("verge", "gold", [[0, 56.5, 2.73], [s * 11, 44.5, 2.73]], .82)
  }
  g.box("ridge", "wine", [0, 56.1, -5], [2.31, 1.83, 15.44])
  g.cylinder("socket", "gold", [0, 57.5, 0], 1.55, 3.2, .86)
  const face = g.group("fan", { translate: [0, 48.5, 1.73], rotate: [90, 0, 0] })
  face.cylinder("porthole", "ink", [0, 0, 0], 4.33, 2.24)
  face.ring("rim", "copper", [0, 1.27, 0], 4.07, .97)
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3
    face.line("vane-" + i, "gold", [[0, 1.45, 0], [3.22 * Math.cos(a), 1.45, 3.22 * Math.sin(a)]], .66)
  }
  face.cylinder("hub", "flame", [0, 2.1, 0], 1.08, 1.16)
}

function pennant(g: Joinery): void {
  const cloth = (h: number): Point[] => seq(18, t => [
    11.37 * t, 71.44 + 1.55 * Math.sin(6.27 * t) + h * (1 - .57 * t), 1.34 * Math.sin(8.63 * t),
  ])
  g.strip("flag", "red", cloth(2.37), cloth(-2.37), 1.11)
  g.line("trim", "coral", cloth(2.42), .77)
  g.cylinder("rod", "bronze", [0, 71, 0], .73, 9.11)
  g.oval("tip", "gold", [0, 75.94, 0], [1.47, 1.39, 1.42])
}

export function finials(g: Joinery): void {
  pavilion(g.group("oriel", { translate: [35.5, 0, 179.5] }))
  ventilator(g.group("stove", { translate: [56.5, 0, 158.5] }))
  pennant(g.group("flag", { translate: [15.5, 0, 184.5] }))
}
