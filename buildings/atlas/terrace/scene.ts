import { defineBuilding, type Fills } from "astra-canvas"
import { box } from "../shapes.ts"

const fills: Fills = {
  apartment: {
    name: "转角落地窗与露台",
    preview: "ceramic",
    apply({ part, params: p, local: [x, y, z], random }) {
      if (part.kind !== "box") return
      const a = part.size[0] / 2 - Math.abs(x),
        b = part.size[2] / 2 - Math.abs(z),
        d = Math.min(a, b, (a + b - p.chamfer) * 0.71)
      if (d < 0) return
      if (y > p.h - 1) {
        if (d < 1) return p.pale ? "ceramic" : "zinc"
        if (d < 2) return "deep"
        return p.pool ? "pool" : p.pale ? "zinc" : "ceramic"
      }
      if (d > 1.65) return
      if (Math.floor(y) % 3 === 0) return p.pale ? "ceramic" : "zinc"
      if (d < 0.5) return
      if (Math.floor(a < b ? z : x) % 4 === 0) return "deep"
      if (random() < 0.08) return "amber"
      return p.pool ? "glass" : "ocean"
    },
  },
}
export default defineBuilding({
  name: "折角公寓",
  params: { width: 13, depth: 10, floors: 10 },
  fills,
  palette: {
    zinc: { name: "锌板", color: "#697486", pattern: "metal" },
    ceramic: { name: "米白板", color: "#c7c1ab", pattern: "tile" },
    deep: { name: "窗框", color: "#323749" },
    pool: { name: "顶层水池", color: "#58acaa", pattern: "water" },
    glass: { name: "绿玻璃", color: "#477e80", pattern: "glass" },
    ocean: { name: "钴蓝玻璃", color: "#325570", pattern: "glass" },
    amber: { name: "廊灯", color: "#ffc18d", glow: 0.15 },
  },
  build({ params: p, random }) {
    const h = 3 * p.floors + 1
    const parts = [
      box("block", [0, h / 2, 0], [p.width, h, p.depth], "apartment", {
        h,
        pale: random("color") > 0.55 ? 1 : 0,
        pool: random("pool") < 0.45 ? 1 : 0,
        chamfer: random("cut") > 0.45 ? 2.5 : 1.5,
      }),
    ]
    if (random("plant") < 0.5)
      parts.push(
        box(
          "roof",
          [0.3, h + 0.5, -0.1],
          [p.width * 0.42, 1, p.depth * 0.38],
          random("vent") < 0.5 ? "zinc" : "deep",
        ),
      )
    return parts
  },
})
