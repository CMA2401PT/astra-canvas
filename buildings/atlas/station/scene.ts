import { defineBuilding, type Fills, type Node } from "astra-canvas"
import { box } from "../shapes.ts"
const fills: Fills = {
  vault: {
    name: "拱形采光棚",
    preview: "glass",
    apply({ local: [x, y, z], part, params: p }) {
      if (part.kind !== "box") return
      const d = Math.abs(z),
        u = x + part.size[0] / 2
      const roof = 4 + Math.floor(Math.sqrt(Math.max(0, 100 - d * d)) * 0.64)
      if (y > roof + 1) return
      const post = u % p.pitch < 1.4
      if (y > roof) return post ? "frame" : d > 8 ? "tile" : p.solar ? "solar" : "glass"
      if (d > 8.8 && post) return "post"
      if (y < 1) return d < 7 && d > 4 ? "post" : "frame"
      if (d > 9 && y < 2) return "frame"
    },
  },
}
export default defineBuilding({
  name: "天幕车站",
  params: { width: 132, halls: 3, solar: 0 },
  fills,
  palette: {
    glass: { name: "青色天幕", color: "#47c5cd", pattern: "glass" },
    solar: { name: "光伏板", color: "#434f6a", pattern: "glass" },
    frame: { name: "框架", color: "#92a2b3", pattern: "metal" },
    post: { name: "钢柱", color: "#484254" },
    tile: { name: "天沟釉面", color: "#367781", pattern: "tile" },
  },
  build({ params: p }) {
    const n = Math.max(1, Math.round(p.halls)),
      w = p.width / n
    const parts: Node[] = []
    for (let i = 0; i < n; i++) {
      parts.push(
        box("vault-" + i, [(i - (n - 1) / 2) * w, 5.5, 0], [w - 2, 11, 20], "vault", {
          pitch: (w - 2) / 4,
          solar: p.solar,
        }),
      )
    }
    return parts
  },
})
