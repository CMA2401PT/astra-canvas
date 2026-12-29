import { defineBuilding, type Node } from "astra-canvas"
import { box, disc } from "../shapes.ts"
export default defineBuilding({
  name: "小艇码头",
  params: { mast: 1 },
  palette: {
    hull: { name: "船体", color: "#e2e5e4", pattern: "metal" },
    deck: { name: "甲板", color: "#b28b63", pattern: "plank" },
    canopy: { name: "蓝篷", color: "#27618e" },
    frame: { name: "桅杆", color: "#353e48" },
  },
  build({ params: p }) {
    const parts: Node[] = [
      { id: "keel", kind: "ellipsoid", center: [0, 1, 0], radii: [2.3, 1.1, 6], fill: "hull" },
      box("deck", [0, 2, 0], [3, 1, 8], "deck"),
      box("bridge", [0, 2.5, 0], [3, 2, 4], "canopy"),
      box("top", [0, 4, 0], [3.5, 1, 4], "hull"),
    ]
    if (p.mast > 0)
      parts.push(disc("mast", 3, 0.83, 10, "frame"), {
        kind: "face",
        id: "sail",
        points: [
          [0, 12, 0],
          [0, 5, 0],
          [0.3, 4, 5],
        ],
        thickness: 1,
        fill: "hull",
      })
    return parts
  },
})
