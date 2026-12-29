import { wheelPlan } from "@/shared/lib/ferris.ts"
import { defineBuilding, type Node } from "astra-canvas"
import { arc, box, colors, TAU } from "@/shared/lib/harbor-style.ts"

export default defineBuilding({
  name: "星盘摩天轮",
  seed: 21,
  normalize: wheelPlan,
  params: { radius: 18, cabins: 12 },
  palette: colors("bayIvory", "bayCoral", "bayTurq", "bayAmber", "bayLight", "bayBlue", "bayLead", "bayMint"),
  build({ params: { radius: r, cabins: n }, random }) {
    const h = r + 5
    const parts: Node[] = [
      box("plinth", [0, 1, 0], [r * 1.6, 2, 15], "bayIvory"),
      box("axle", [0, h, 0], [4, 4, 12], "bayLead"),
      { kind: "ellipsoid", id: "boss", center: [0, h, 0], radii: [4, 4, 4], fill: "bayCoral" },
    ]
    for (const side of [-1, 1]) {
      parts.push(
        {
          ...arc("rim-" + side, 0, r, 1, "bayIvory"),
          transform: { translate: [0, h, side * 2], rotate: [90, 0, 0] },
        },
        {
          kind: "line",
          id: "frame-" + side,
          points: [
            [-r * 0.58, 2, side * 6],
            [0, h, side * 5],
            [r * 0.58, 2, side * 6],
          ],
          radius: 1.4,
          fill: "bayTurq",
        },
      )
    }
    const colorsByIndex = ["bayCoral", "bayMint", "bayAmber", "bayBlue"]
    const base = Math.floor(random(1) * colorsByIndex.length)
    for (let i = 0; i < n; i++) {
      const a = (i * TAU) / n,
        x = Math.sin(a) * r,
        y = h + Math.cos(a) * r
      parts.push(
        {
          kind: "line",
          id: "spoke-" + i,
          points: [
            [0, h, 0],
            [x, y, 0],
          ],
          radius: 0.79,
          fill: "bayIvory",
        },
        box("cab-" + i, [x, y - 1, 0], [3, 2, 4], colorsByIndex[(base + i) % colorsByIndex.length]),
        box("glass-" + i, [x, y + 0.5, 0], [3, 1, 4], "bayBlue"),
        box("roof-" + i, [x, y + 1.5, 0], [3, 1, 4], "bayLight"),
      )
    }
    return parts
  },
})
