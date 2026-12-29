import { defineBuilding, type Node, type Fills } from "astra-canvas"
import { colors, box, limit } from "@/shared/lib/harbor-style.ts"

const fills: Fills = {
  road: {
    name: "双线桥面",
    preview: "bayRoad",
    apply({ local: [x, y, z], params: p }) {
      const edge = Math.abs(x) > 4
      const surface = Math.floor(2 + 3.8 * (1 - ((z * 2) / p.length) ** 2))
      if (y < surface - 1 || y > surface + 2) return
      if (y < surface) return edge ? "bayIvory" : "bayLead"
      if (edge) return "bayFrost"
      if (y > surface + 1) return
      if (Math.floor(x) === 0 && Math.abs(z) % 6 < 3) return "gold"
      return "bayRoad"
    },
  },
}
export default defineBuilding({
  name: "双向跨水桥",
  params: { length: 54 },
  palette: colors("bayRoad", "bayLead", "bayFrost", "bayIvory", "bayLight"),
  fills,
  build({ params: p }) {
    const length = limit(p.length, 20, 180)
    const parts: Node[] = [box("deck", [0, 4, 0], [10, 8, length], "road", { length })]
    const spans = Math.ceil(length / 15)
    for (let i = 1; i < spans; i++) {
      const z = Math.round(length * (i / spans - 0.5)),
        h = Math.floor(2 + 3.8 * (1 - ((z * 2) / length) ** 2))
      parts.push(box("pier-" + i, [0, h / 2, z], [6, h, 2], "bayLead"))
      for (const dir of [-1, 1]) {
        const id = "post-" + i + "-" + dir
        parts.push(
          box(id, [dir * 4.5, h + 3, z + 0.5], [1, 4, 1], "bayLead"),
          box(id + "-lamp", [dir * 4.5, h + 5.5, z + 0.5], [1, 1, 1], "bayLight"),
        )
      }
    }
    return parts
  },
})
