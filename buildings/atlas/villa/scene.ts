import { defineBuilding, type Fills } from "astra-canvas"
import { box } from "../shapes.ts"

const fills: Fills = {
  village: {
    name: "山墙与瓦屋顶",
    preview: "tile",
    apply({ part, local: [x, y, z], params: p }) {
      if (part.kind !== "box") return
      const a = part.size[0] / 2 - Math.abs(x),
        b = part.size[2] / 2 - Math.abs(z)
      const q = Math.floor(y) - p.h
      const roof = Math.floor(Math.min(Math.min(a, b + 1) * 0.76, 3))
      if (q > roof) return
      if (q === roof) return ["brick", "tile", "rust", "slate", "pine"][p.tint]
      if (a > 1.6 && b > 1.6) return
      if (a < 0.47 || b < 0.47) return
      if (Math.floor(y) % 3 === 0 || Math.min(a, b) > 1.36) return "timber"
      if (Math.floor(a < b ? z : x) % 3 === 0) return p.light ? "light" : "glass"
      return p.color ? "plaster" : "sand"
    },
  },
}
export default defineBuilding({
  name: "湖镇洋房",
  params: { width: 10, depth: 9, floors: 2 },
  fills,
  palette: {
    timber: { name: "樟木", color: "#604236", pattern: "plank" },
    plaster: { name: "灰泥", color: "#dedacb", pattern: "grain" },
    sand: { name: "砂岩", color: "#c89869", pattern: "brick" },
    glass: { name: "绿窗", color: "#365a68", pattern: "glass" },
    light: { name: "灯火", color: "#edc98c", glow: 0.18 },
    brick: { name: "土红瓦", color: "#b86550", pattern: "tile" },
    tile: { name: "青瓦", color: "#898c8f", pattern: "tile" },
    rust: { name: "赭红瓦", color: "#af7248", pattern: "tile" },
    slate: { name: "石瓦", color: "#8b817e", pattern: "tile" },
    pine: { name: "墨绿瓦", color: "#537f72", pattern: "tile" },
  },
  build({ params: p, random }) {
    const h = 3 * p.floors
    return [
      box("house", [0, (h + 4) / 2, 0], [p.width, h + 4, p.depth], "village", {
        h,
        color: random(1) > 0.6 ? 1 : 0,
        tint: Math.floor(5 * random(2)),
        light: random(3) > 0.7 ? 1 : 0,
      }),
    ]
  },
})
