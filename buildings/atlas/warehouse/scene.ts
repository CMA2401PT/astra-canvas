import { defineBuilding, type Fills } from "astra-canvas"
import { box } from "../shapes.ts"

const fills: Fills = {
  hangar: {
    name: "锯齿形排架厂房",
    preview: "frost",
    apply({ part, params: p, local: [x, y, z] }) {
      if (part.kind !== "box") return
      const a = part.size[0] / 2 - Math.abs(x),
        b = part.size[2] / 2 - Math.abs(z)
      const tooth = Math.floor(x + part.size[0] / 2) % 4
      const top = p.height + Math.floor(tooth / 2)
      const q = Math.floor(y)
      if (q > top) return
      if (q === top) return tooth === 0 ? "roof" : tooth === 3 ? "snow" : p.tone ? "wall" : "frost"
      if (q >= p.height) return "aqua"
      if (Math.min(a, b) > 1.1) return
      if (q % 3 === 2) return "aqua"
      return p.tone ? "brick" : "wall"
    },
  },
}
export default defineBuilding({
  name: "东港机厂",
  params: { width: 14, depth: 15, floors: 3 },
  fills,
  palette: {
    roof: { name: "采光天窗", color: "#7e8890", pattern: "glass" },
    aqua: { name: "工业窗", color: "#527b83", pattern: "glass" },
    frost: { name: "铝板", color: "#bfbeba", pattern: "metal" },
    snow: { name: "白漆", color: "#d7d6cc", pattern: "metal" },
    brick: { name: "红砖", color: "#a35b54", pattern: "brick" },
    wall: { name: "混凝土", color: "#847f78", pattern: "grain" },
  },
  build({ params: p, random }) {
    const height = p.floors * 3
    return [
      box("shed", [0, (height + 2) / 2, 0], [p.width, height + 2, p.depth], "hangar", {
        height,
        tone: random(1) > 0.6 ? 1 : 0,
      }),
    ]
  },
})
