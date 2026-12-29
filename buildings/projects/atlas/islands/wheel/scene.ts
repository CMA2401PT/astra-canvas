import { wheelPlan } from "@/shared/lib/ferris.ts"
import { defineBuilding, type Node, type Point } from "astra-canvas"
import { box, tau } from "../../shapes.ts"

export default defineBuilding({
  name: "滨湖摩天轮",
  namespace: "ferris",
  normalize: wheelPlan,
  params: { radius: 20, cabins: 16 },
  build({ params: { radius: r, cabins } }) {
    const y = r + 5
    const nodes: Node[] = [
      box("platform", [0, 0.5, 0], [r * 2 + 3, 1, 9], "slate"),
      {
        id: "axle",
        kind: "line",
        points: [
          [0, y, -4],
          [0, y, 4],
        ],
        radius: 1.8,
        fill: "gold",
      },
    ]
    for (const side of [-1, 1])
      nodes.push(
        {
          id: "rim" + side,
          kind: "ring",
          radius: r,
          tube: 0.71,
          fill: "silver",
          center: [0, 0, 0],
          transform: { rotate: [90, 0, 0], translate: [0, y, side * 2] },
        },
        {
          id: "leg" + side,
          kind: "line",
          radius: 1,
          fill: "porcelain",
          points: [
            [-r * 0.5, 1, side * 4],
            [0, y, side * 4],
            [r * 0.5, 1, side * 4],
          ],
        },
      )
    for (let i = 0; i < cabins; i++) {
      const a = (tau * i) / cabins
      const x = r * Math.cos(a),
        b = y + r * Math.sin(a)
      const color = ["copper", "orange", "patina", "blush"][i % 4]
      const center: Point = [x, b - 1, 0]
      nodes.push(
        {
          id: "spoke" + i,
          kind: "line",
          points: [
            [0, y, 0],
            [x, b, 0],
          ],
          fill: "porcelain",
        },
        box("cab" + i, center, [3, 3, 4], color),
        box("window" + i, [x, b - 0.7, 0], [3.2, 1.3, 4.2], "slate"),
      )
    }
    return nodes
  },
})
