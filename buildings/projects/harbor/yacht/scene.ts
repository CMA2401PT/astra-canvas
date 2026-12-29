import { defineBuilding, patch, loft, type Node } from "astra-canvas"
import { box, colors, limit } from "@/shared/lib/harbor-style.ts"

export default defineBuilding({
  name: "迎风号",
  seed: 11,
  params: { length: 21, height: 19, reef: 0 },
  palette: {
    bayWake: { name: "水痕", color: "#81bcd4", pattern: "water" },
    ...colors("bayIvory", "bayFrost", "bayOak", "bayBlue", "bayCoral", "bayLead"),
  },
  build({ params: p, random }) {
    const w = limit(p.length, 12, 36),
      h = limit(p.height, 10, 30),
      b = w * 0.17
    const profile = (r: number) =>
      [
        [0.52 * r, 0],
        [0.09 * r, b],
        [-0.4 * r, b * 0.86],
        [-0.48 * r, 0],
        [-0.4 * r, -b * 0.86],
        [0.09 * r, -b],
      ] as const
    const parts: Node[] = [
      {
        id: "hull",
        fill: "porcelain",
        ...loft([
          { y: 0, profile: profile(w * 0.81) },
          { y: 3, profile: profile(w) },
        ]),
      },
      box("deck", [-0.05 * w, 3.5, 0], [0.7 * w, 1, b * 1.49], "bayOak"),
      box("cabin", [-0.17 * w, 4.5, 0], [0.34 * w, 2, 1.3 * b], "bayBlue"),
      box("roof", [-0.17 * w, 6, 0], [0.38 * w, 1, 1.45 * b], "bayIvory"),
    ]
    for (const side of [-1, 1]) {
      parts.push({
        kind: "line",
        id: "wake-" + side,
        points: [
          [-w * 0.18, -0.5, side * b],
          [-w * 0.56, -0.5, side * b * 1.16],
          [-w * 0.85, -0.5, side * b * 1.75],
        ],
        radius: 0.55,
        fill: "bayWake",
      })
    }
    if (p.reef > 0) {
      parts.push(
        box("bridge", [-2, 7, 0], [0.21 * w, 2, b], "bayLead"),
        box("bridge-cap", [-2, 8.5, 0], [0.26 * w, 1, b * 1.4], "porcelain"),
      )
      return parts
    }
    const a = random("color") > 0.4 ? "bayIvory" : "bayFrost"
    parts.push(
      box("mast", [0.5, 4 + h / 2, 0.5], [1, h, 1], "bayLead"),
      box("flag", [-1.5, h + 4, 0.5], [3, 2, 1], "bayCoral"),
      {
        id: "mainsail",
        fill: a,
        ...patch(
          [
            [
              [-0.36 * w, 7, 0.5],
              [-0.19 * w, 6, b * 0.8],
              [0, 7, 0.5],
            ],
            [
              [-0.23 * w, 11, b * 0.5],
              [-0.13 * w, 12, b * 1.15],
              [0, 11, 0.5],
            ],
            [
              [0, h + 3, 0.5],
              [0, h + 3, 0.5],
              [0, h + 3, 0.5],
            ],
          ],
          { steps: 6 },
        ),
      },
      {
        id: "jib",
        fill: "porcelain",
        ...patch(
          [
            [
              [1, 4, 0.5],
              [w * 0.24, 4, b * 0.85],
              [w * 0.47, 4, 0.5],
            ],
            [
              [1, h + 1, 0.5],
              [1, h + 1, 0.5],
              [1, h + 1, 0.5],
            ],
          ],
          { steps: 5 },
        ),
      },
    )
    return parts
  },
})
