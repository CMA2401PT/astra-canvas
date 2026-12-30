import { defineBuilding, type Point } from "astra-canvas"
import { paint, ceramic, garden, indigo, library, lights } from "../paints.ts"
import { Frame, eye, steps, tau } from "../shape.ts"
import { cascade, trim } from "../reading.ts"
import { plant } from "../tree/scene.ts"

export default defineBuilding({
  name: "初稿门 · 书签桥",
  namespace: "rookery-threshold",
  environment: "coast",
  palette: paint(ceramic, indigo, garden, lights, library),
  fills: trim,
  cameras: [eye("ring", "书签门", [-24, 10, 30], [0, 8, 0], 49)],
  build({ random, seedFor }) {
    const g = new Frame()
    const p = g.group("ribs", "双弧金枝", [0, 0, 0], -43)
    const arc = (r: number, z: number): Point[] =>
      steps(24, (t) => [r * Math.cos(t * Math.PI), 12 + r * Math.sin(t * Math.PI), z])
    for (const s of [-1, 1]) {
      const x = s * 8
      p.disc("stone-" + s, "shell", [x, 0, 0], 1.98, 3, 1.69)
      p.disc("plinth-" + s, "brass", [x, 2, 0], 1.73, 2, 1.3)
      p.disc("column-" + s, "ivory", [x, 4, 0], 1.14, 8)
      p.disc("cap-" + s, "gold", [x, 11, 0], 1.55, 2)
      p.disc("rail-" + s, "gold", [s * 9.76, 0, 0], 0.92, 12)
      p.bulb("light-" + s, "lamp", [x, 11, 1.6], [1.15, 1.26, 1.13])
      p.bulb("crown-" + s, "fern", [s * 9.5, 12, -0.7], [2.5, 2.42, 2.7])
      p.line("vine-" + s, "vines", [
        [s * 10, 13, 0],
        [s * 10, 8, 1],
        [s * 9, 6, 1],
      ])
      // 门前分岔朝西北，花树和垂藤收进交接的两道桥栏之间。
      g.add(
        plant(
          "tree-" + s,
          seedFor("branch" + s),
          s === 1 ? [8, 0, 4] : [-10, 0, 0],
          13,
          s === 1 ? 12 : 11,
          s === 1 ? 1 : 2,
        ),
      )
      const a = s === 1 ? 0.96 : 4.76
      cascade(
        g.group("green-" + s, "桥下垂枝"),
        random,
        [0, 0, 0],
        10.59,
        a - (s === 1 ? 0.43 : 0.21),
        a + (s === 1 ? 0.46 : 0.21),
        6,
      )
    }
    for (const z of [-1.42, 1.42]) {
      p.line("frame-" + z, "gold", arc(8, z))
      p.line("bead-" + z, "brass", arc(9.56, z))
    }
    for (let i = 0; i < 13; i++) {
      const a = (tau * i) / 24,
        x = 8.76 * Math.cos(a),
        y = 12 + 8.76 * Math.sin(a)
      p.line(
        "bail-" + i,
        "rim",
        [
          [x, y, -1.5],
          [x, y, 1.5],
        ],
        0.83,
      )
      if (i % 2 === 0) p.bulb("jewel-" + i, "honey", [x, y, 1.43], [0.88, 1.14, 0.94])
    }
    p.line("pendant", "brass", [
      [0, 17, 0],
      [0, 21, 0],
    ])
    p.bulb("drop", "honey", [0, 16, 0], [1.26, 1.73, 1.26])
    return g.parts
  },
})
