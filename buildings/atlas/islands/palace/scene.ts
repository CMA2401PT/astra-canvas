import { defineBuilding, type Node } from "astra-canvas"
import { disc, tau, box } from "../../shapes.ts"
import { radial } from "../site.ts"
import spire from "../spire/scene.ts"

export default defineBuilding({
  name: "月桂城堡",
  namespace: "laurel",
  params: { height: 34 },
  palette: {
    pink: { name: "蔷薇石", color: "#d79aba", pattern: "brick", texture: 0.22 },
    sand: { name: "杏色石", color: "#ebcfae", pattern: "tile", texture: 0.15 },
    lawn: { name: "月桂草", color: "#869a56", texture: 0.18 },
    aqua: { name: "薄荷池", color: "#9adec8", pattern: "water", texture: 0.12 },
  },
  fills: {
    court: {
      name: "花瓣庭院",
      preview: "sand",
      apply({ local: [x, , z] }) {
        const r = Math.hypot(x, z)
        if (r > 37 || r < 21 || Math.abs(x) < 4 || Math.abs(z) < 4) return "sand"
        return r < 25 ? "pink" : "lawn"
      },
    },
  },
  build({ place, params: { height } }) {
    const nodes: Node[] = [
      disc("terrace", 0, 43, 1, "court"),
      disc("platform", 1, 21, 2, "pink"),
      { id: "edge", kind: "ring", center: [0, 1, 0], radius: 42, tube: 1, fill: "porcelain" },
      { id: "coping", kind: "ring", center: [0, 2, 0], radius: 21, tube: 0.9, fill: "marble" },
      box("gate", [0, 7, 17], [16, 11, 6], "pink"),
      box("door", [0, 5, 20], [6, 8, 2], "bronze"),
      place("keep", spire, { params: { radius: 9, height }, transform: { translate: [0, 3, 0] } }),
      box("causeway", [0, 2, 31], [7, 1, 24], "marble"),
    ]
    for (let i = 0; i < 8; i++) {
      const a = ((i + 0.5) * tau) / 8
      nodes.push(
        { id: "pool" + i, kind: "cylinder", center: radial(a, 1.5, 30), radius: 6.5, height: 1, fill: "aqua" },
        { id: "rim" + i, kind: "ring", center: radial(a, 2, 30), radius: 6.5, tube: 0.68, fill: "porcelain" },
        place("spire" + i, spire, {
          params: { radius: i % 2 ? 5 : 4, height: 14 + 3 * (i % 3) },
          transform: { translate: radial(a, 3, 15) },
        }),
      )
    }
    return nodes
  },
})
