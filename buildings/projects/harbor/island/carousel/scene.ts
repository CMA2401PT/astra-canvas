import { defineBuilding, type Fills, type Node } from "astra-canvas"
import { disc, colors, TAU, polar, limit } from "@/shared/lib/harbor-style.ts"

const fills: Fills = {
  awning: {
    name: "马戏团篷顶",
    preview: "bayCoral",
    apply({ local: [x, , z], params: p }) {
      return Math.sin(Math.atan2(x, z) * 9) > 0 ? "bayIvory" : p.tone ? "bayCoral" : "bayTurq"
    },
  },
}
export default defineBuilding({
  name: "旋转木马",
  params: { radius: 10, tone: 1 },
  palette: colors("bayIvory", "bayCoral", "bayTurq", "bayAmber"),
  fills,
  build({ params: p }) {
    const radius = limit(p.radius, 6, 24)
    const parts: Node[] = [
      disc("platform", 0, radius, 1, "bayIvory"),
      disc("lantern", 1, 3, 5, "bayAmber"),
      {
        kind: "cylinder",
        id: "tent",
        center: [0, 9, 0],
        radius: radius + 1,
        topRadius: 1,
        height: 6,
        fill: "awning",
        params: { tone: p.tone },
      },
      disc("tip", 12, 1, 3, "gold"),
    ]
    for (let k = 0; k < 12; k++)
      parts.push({
        kind: "cylinder",
        id: "rod-" + k,
        center: polar((k * TAU) / 12, radius - 1, 3.5),
        radius: 0.9,
        height: 5,
        fill: "bayCoral",
      })
    return parts
  },
})
