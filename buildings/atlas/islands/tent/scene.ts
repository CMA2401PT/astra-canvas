import { defineBuilding, loft, regular, type Node } from "astra-canvas"
import { disc, tau } from "../../shapes.ts"
import { radial } from "../site.ts"

export default defineBuilding({
  name: "条纹旋转亭",
  namespace: "carnival",
  params: { radius: 10, tone: 0 },
  palette: {
    violet: { name: "紫帘", color: "#793786", pattern: "plank", texture: 0.12 },
    cyan: { name: "蓝帘", color: "#358fc3", pattern: "plank", texture: 0.12 },
    rose: { name: "红帘", color: "#d04c58", pattern: "plank", texture: 0.12 },
    apricot: { name: "橙帘", color: "#df8137", pattern: "plank", texture: 0.12 },
  },
  fills: {
    cloth: {
      name: "彩绸条纹",
      preview: "violet",
      apply({ local: [x, , z], params }) {
        const palette = ["violet", "cyan", "rose", "apricot"]
        return Math.cos(Math.atan2(x, z) * 8) < 0 ? "porcelain" : palette[Math.abs(Math.round(params.tone)) % 4]
      },
    },
  },
  build({ params: { radius: r, tone } }) {
    const h = 3 + r * 0.33
    const cover = loft(
      [
        { y: h, profile: regular(24, r) },
        { y: h + r * 0.14, profile: regular(24, r * 0.86) },
        { y: h + r * 0.6, profile: regular(24, 0.45) },
      ],
      { solid: false },
    )
    const nodes: Node[] = [
      disc("stage", 0, r, 1, "brass"),
      disc("pole", 1, 0.95, h, "gold"),
      { id: "canvas", ...cover, fill: "cloth", params: { tone } },
      { id: "ball", kind: "point", center: [0, h + r * 0.6, 0], radius: 1, fill: "gold" },
    ]
    for (let i = 0; i < 8; i++) {
      const a = (tau * i) / 8
      nodes.push({
        id: "rod" + i,
        kind: "line",
        points: [radial(a, 1, 0.72 * r), radial(a, h + r * 0.2, 0.72 * r)],
        fill: "gold",
      })
    }
    return nodes
  },
})
