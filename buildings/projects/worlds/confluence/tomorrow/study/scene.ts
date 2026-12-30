import { defineBuilding, type Point } from "astra-canvas"
import { paint, ceramic, indigo, library, lights, garden } from "../paints.ts"
import { Frame, clamp, eye, radial, steps, tau } from "../shape.ts"
import { desk, reading, trim } from "../reading.ts"

export default defineBuilding({
  name: "浪间阅览席",
  namespace: "rookery-study",
  environment: "coast",
  params: { radius: 11, rise: 16, turn: 0 },
  normalize: (p) => ({ radius: Math.round(clamp(p.radius, 7, 13)), rise: Math.round(clamp(p.rise, 10, 21)) }),
  palette: paint(ceramic, indigo, library, lights, garden, "clear"),
  fills: trim,
  cameras: [eye("shell", "坐听潮声", [-13, 9, 35], [0, 7, 0], 41)],
  build({ params: { radius: r, rise: h, turn } }) {
    const g = new Frame()
    g.disc("floor", "pavement", [0, -1, 0], r + 1.56)
    const j = Math.floor(r * 0.44)
    const y = Math.max(3, Math.round(h * 0.61) - j)
    const back = g.group("library", "背海的书阁", [0, 0, -2])
    reading(back, j, y, Math.max(3, j - 1))
    desk(g.group("table", "拼桌", [0, 0, 2]), 2)
    const cover = g.group("petals", "檐角", [0, 0, 0], turn)
    for (let i = 0; i < 6; i++) {
      const petal = cover.group("bud-" + i, "凉篷")
      const a = ((i - 0.5) * tau) / 6
      const point = (u: number, t: number): Point => {
        const q = t * Math.PI * 0.5
        const rad = (0.025 + 0.975 * Math.cos(q)) * r
        const level = h * (0.43 + 0.57 * Math.sin(q)) + 2.6 * Math.sin(Math.PI * u) * Math.cos(q)
        return radial([0, level, 0], rad, a + (u * tau) / 6)
      }
      const p = point(0, 0)
      petal.line("pier", "rim", [[p[0], 0, p[2]], p], 0.89)
      petal.disc("base", "white", [p[0], 0, p[2]], 1.48, 2, 1.04)
      petal.skin("awning", i % 2 ? "ivory" : "shell", 5, 8, point)
      petal.line(
        "arch",
        "gold",
        steps(10, (u) => point(u, 0)),
      )
      petal.line(
        "rib",
        "brass",
        steps(9, (t) => point(0, t)),
      )
      petal.line(
        "cap",
        "white",
        steps(9, (t) => point(0.5, t)),
      )
      petal.bulb("lamp", "lamp", p, [1.07, 1.06, 1.03])
    }
    g.disc("rose", "gold", [0, h, 0], 1.57)
    g.box("glow", "flame", [0, h - 3, 0], [0, h - 1, 0])
    return g.parts
  },
})
