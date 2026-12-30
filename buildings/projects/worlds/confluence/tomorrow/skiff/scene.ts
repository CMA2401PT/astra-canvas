import { defineBuilding } from "astra-canvas"
import { paint, ceramic, library, lights, indigo } from "../paints.ts"
import { Frame, eye, steps } from "../shape.ts"

export default defineBuilding({
  name: "借书船 · 风翻过一页",
  namespace: "rookery-skiff",
  palette: paint(ceramic, library, lights, indigo, "mist shallow"),
  environment: "coast",
  cameras: [eye("port", "归帆", [23, 12, 27], [0, 3, 0], 42)],
  build() {
    const g = new Frame()
    const s = g.group("barge", "借书船", [0, 0, 0], 24)
    for (let x = -11; x <= 11; x++) {
      const w = 3.5 - 0.022 * x * x,
        y = Math.round((Math.abs(x) / 11) ** 3 * 2)
      s.box("keel-" + x, "walnut", [x, -1, -w + 0.58], [x, y, w - 0.58])
      s.box("beam-" + x, "maple", [x, y, -w], [x, y, w])
    }
    for (const d of [-1, 1]) {
      const rail = steps(22, (t) => {
        const x = 22 * t - 11
        return [x, 0.8 + (Math.abs(x) / 11) ** 3 * 2, d * (3.57 - 0.022 * x * x)]
      })
      s.line("side-" + d, "beam", rail, 0.92)
      s.line(
        "tape-" + d,
        "rim",
        rail.map(([x, y, z]) => [x, y + 0.7, z]),
      )
      for (const k of [-5, 4]) {
        s.disc("support-" + k + "-" + d, "brass", [k, 1, d * 2.45], 0.82, 4)
      }
      s.line("pole-" + d, "beam", [
        [d * 9, 1, 0],
        [d * 9, 4, 0],
      ])
      s.bulb("lamp-" + d, "honey", [d * 9, 3, 0], [0.92, 1.31, 0.92])
      s.line(
        "wake-" + d,
        "mist",
        steps(9, (t) => [-3 - 14 * t, -0.92, d * (3.6 + t * 3)]),
      )
      s.line(
        "second-" + d,
        "shallow",
        steps(5, (t) => [-8 - 13 * t, -0.87, d * (2.1 + t * 3)]),
      )
    }
    s.skin("top", "ivory", 1, 8, (u, v) => [-6 + 11 * u, 5.42 + 0.89 * Math.sin(v * Math.PI), v * 7 - 3.5])
    for (const x of [-6, -1, 5])
      s.line(
        "rim" + x,
        "rim",
        steps(8, (t) => [x, 5.42 + 0.89 * Math.sin(Math.PI * t), 7 * t - 3.5]),
      )
    s.box("shelf", "pages", [-4, 1, -2], [2, 2, -2])
    s.box("seat", "maple", [-4, 1, 1], [2, 1, 1])
    s.box("chest", "leather", [3, 1, -1], [4, 2, 1])
    s.line(
      "oar",
      "beam",
      [
        [6, 2, 0],
        [4, 1, 3],
        [2, -1, 6],
      ],
      0.93,
    )
    return g.parts
  },
})
