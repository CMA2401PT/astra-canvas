import { defineBuilding, type Node } from "astra-canvas"
import { disc, tau } from "../../shapes.ts"
import { radial } from "../site.ts"

export default defineBuilding({
  name: "玫瑰泉广场",
  namespace: "rosette",
  params: { rise: 12 },
  palette: {
    rose: { name: "蔷薇砂岩", color: "#b76a72", pattern: "brick", texture: 0.17 },
    pearl: { name: "珠白", color: "#ffdfc7", pattern: "tile", texture: 0.2 },
    aqua: { name: "翡翠池", color: "#9ce3df", pattern: "water", texture: 0.08 },
    spray: { name: "水花", color: "#d9f8ff", pattern: "glass", opacity: 0.74, glow: 0.18 },
  },
  fills: {
    paving: {
      name: "玫瑰嵌花",
      preview: "rose",
      apply({ local: [x, , z] }) {
        const r = Math.hypot(x, z),
          a = Math.atan2(x, z)
        if (r > 25 || r < 18) return "pearl"
        if (r < 19 || r > 23) return "rose"
        return Math.cos(24 * a) > 0.82 ? "pearl" : "blush"
      },
    },
  },
  build({ params: { rise } }) {
    const nodes: Node[] = [
      disc("court", 0, 27, 1, "paving"),
      disc("pool", 1, 19, 1, "rose"),
      disc("mirror", 2, 17, 1, "aqua"),
      { id: "rim", kind: "ring", center: [0, 3, 0], radius: 18, tube: 0.82, fill: "pearl" },
      disc("pedestal", 3, 4, 2, "slate"),
      disc("bell", 5, 3, 1, "rose"),
      {
        id: "jet",
        kind: "line",
        points: [
          [0, 6, 0],
          [0, 6 + rise, 0],
        ],
        radius: 0.85,
        fill: "spray",
      },
    ]
    for (let i = 0; i < 12; i++) {
      const a = (tau * i) / 12
      const arc = Array.from({ length: 8 }, (_, k) => {
        const t = k / 7
        return radial(a, 6 - 3 * t + rise * (i % 2 ? 0.47 : 0.76) * 4 * t * (1 - t), 1 + t * (i % 2 ? 11 : 14))
      })
      nodes.push({ id: "stream" + i, kind: "line", points: arc, fill: "spray" })
    }
    return nodes
  },
})
