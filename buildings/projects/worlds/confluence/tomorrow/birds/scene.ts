import { defineBuilding, type Point } from "astra-canvas"
import { Frame, clamp, eye, steps } from "../shape.ts"
import { paint, lights } from "../paints.ts"

export default defineBuilding({
  name: "衔光 · 一群归鸟",
  namespace: "rookery-birds",
  environment: "ink",
  seed: 713,
  params: { count: 8 },
  normalize: (p) => ({ count: Math.round(clamp(p.count, 0, 8)) }),
  palette: paint(lights, "gold ivory"),
  cameras: [eye("flock", "巡翼", [109, 123, 104], [108, 104, -14], 52)],
  build({ params: { count } }) {
    const g = new Frame()
    // 每行是胸骨位置、半翼展、扑翼行程、向侧面倾斜量与航向。
    const path: Point[] = [
      [69, 66, -14],
      [86, 76, -20],
      [98, 87, -14],
      [110, 94, -26],
      [125, 103, -19],
      [141, 116, -15],
      [147, 127, -24],
      [134, 131, -31],
    ]
    const strokes = [
      [4, 0.72, 0.18, 38],
      [5, -0.08, 0.18, 29],
      [6, 0.26, -0.22, 47],
      [4, 1, 0.26, 30],
      [5, 0.2, 0.52, 27],
      [7, 0.55, -0.2, 37],
      [5, -0.11, -0.4, 98],
      [4, 0.61, 0.38, 157],
    ]
    for (let i = 0; i < count; i++) {
      const [span, lift, roll, heading] = strokes[i]
      const q = g.group("lightbird-" + i, "第" + (i + 1) + "只衔光燕", path[i], heading)
      q.line(
        "body",
        "lamp",
        [
          [-2, 0, 0],
          [2, 0.1, 0],
        ],
        0.81,
      )
      q.line("bill", "gold", [
        [1, 0.25, 0],
        [3, 0.23, 0],
      ])
      for (const side of [-1, 1]) {
        const point = (t: number): Point => [
          0.5 - 2 * t * t,
          span * (t * (lift + roll * side) + 0.31 * Math.sin(Math.PI * t)),
          span * side * t,
        ]
        q.line("wing-" + side, "flame", steps(span, point), 0.8)
        q.line(
          "quill-" + side,
          "honey",
          steps(3, (t) => {
            const [x, y, z] = point(0.68 * t)
            return [x - 1, y - 0.12, z]
          }),
        )
        q.line("tail-" + side, "honey", [
          [-1.6, 0, 0],
          [-3.5, 1, 1.45 * side],
        ])
      }
    }
    return g.parts
  },
})
