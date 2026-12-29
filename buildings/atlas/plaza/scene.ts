import { defineBuilding, type Fills, type Node } from "astra-canvas"
import { box } from "../shapes.ts"
import sapling from "../sapling/scene.ts"
import rotunda from "../rotunda/scene.ts"
const fills: Fills = {
  square: {
    name: "轴线与倒影池",
    preview: "lake",
    apply({ local: [x, , z], params: p, random }) {
      const east = p.temple > 0
      const r = Math.hypot(x, z)
      const edge = east
        ? Math.min(26 - Math.abs(x), 30 - Math.abs(z))
        : Math.min(37 - Math.abs(x), 32 - Math.abs(z))
      if (edge < 1) return "stone"
      if (Math.abs(x) < 2.5 || Math.abs(z) < 2) return "shell"
      if (east) return r < 19 ? "stone" : "lake"
      if (edge < 4 || r < 12) return "stone"
      if (r < 15) return "lake"
      return random() > 0.95 ? "blossom" : "lawn"
    },
  },
}
export default defineBuilding({
  name: "双星广场",
  params: { temple: 0 },
  palette: {
    lake: { name: "广场水池", color: "#5ebac0", pattern: "water" },
    lawn: { name: "花圃", color: "#7a9856", pattern: "leaf" },
    shell: { name: "白玉石", color: "#ebdbb0" },
    stone: { name: "铺砖", color: "#a7a298", pattern: "tile" },
    blossom: { name: "落花", color: "#ffa2b5", pattern: "leaf" },
  },
  fills,
  build({ params: p, place }) {
    const temple = p.temple > 0
    const parts: Node[] = [
      box("garden", [0, 0.5, 0], temple ? [52, 1, 60] : [74, 1, 64], "square", { temple: p.temple }),
    ]
    if (temple) {
      parts.push(
        place("court", rotunda, {
          params: { radius: 14, tone: 0, height: 12 },
          transform: { translate: [0, 1, 0] },
        }),
      )
    } else {
      for (const side of [-1, 1])
        for (let i = 0; i < 5; i++) {
          const x = side * (8 + 6 * i)
          parts.push(
            place("tree-" + side + "-" + i, sapling, {
              params: { radius: 3.5, height: 8, pink: i % 2 === 0 ? 1 : 0 },
              transform: { translate: [x, 1, 26] },
            }),
          )
        }
      for (const [i, [x, z, r, t, h]] of [
        [-5, -22, 12, 1, 11],
        [-24, 19, 7, 3, 7],
        [-13, 7, 8, 2, 8],
        [17, 4, 8, 2, 8],
        [33, 2, 6, 3, 6],
      ].entries()) {
        parts.push(
          place("hall-" + i, rotunda, {
            params: { radius: r, tone: t, height: h },
            transform: { translate: [x, 1, z] },
          }),
        )
      }
    }
    return parts
  },
})
