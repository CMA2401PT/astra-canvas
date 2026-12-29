import { defineBuilding, type Fills } from "astra-canvas"
import { box } from "../shapes.ts"
const fills: Fills = {
  tree: {
    name: "林冠和分枝",
    preview: "leaf",
    apply({ local: [x, y, z], params: p, random }) {
      const ratio = y / p.height,
        r = Math.hypot(x, z)
      if (y < p.height * 0.7 && r < Math.max(1, p.radius * 0.16)) return "wood"
      if (
        ratio < 0.65 &&
        ratio > 0.22 &&
        Math.abs(r - (ratio - 0.22) * p.radius * 1.7) < 0.8 &&
        Math.min(Math.abs(x), Math.abs(z)) < 0.75
      )
        return "wood"
      const t = (ratio - 0.65) / 0.35
      const d = t * t + (r / p.radius) ** 2
      if (d > 0.86 + random() * 0.38 + 0.08 * Math.cos(x + z)) return
      const light = random(2) + t * 0.38
      if (p.pink) return light > 0.62 ? "petal" : "rose"
      return light > 0.91 ? "sun" : light < 0.1 ? "shade" : p.tone ? "leaf" : "pine"
    },
  },
}
export default defineBuilding({
  name: "街心树",
  seed: 33,
  params: { radius: 3, height: 8, pink: 0 },
  fills,
  palette: {
    petal: { name: "樱雪", color: "#ffdae3", pattern: "leaf" },
    rose: { name: "山樱", color: "#e992b6", pattern: "leaf" },
    leaf: { name: "榕树", color: "#49723b", pattern: "leaf" },
    sun: { name: "木犀", color: "#88a44e", pattern: "leaf" },
    pine: { name: "松树", color: "#34604a", pattern: "leaf" },
    shade: { name: "叶阴", color: "#2c5032", pattern: "leaf" },
  },
  build({ params: p, random }) {
    const r = Math.max(1.5, p.radius),
      h = Math.max(5, Math.round(p.height))
    return [
      box("tree", [0, h / 2, 0], [r * 2, h, r * 2], "tree", {
        radius: r,
        height: h,
        pink: p.pink,
        tone: random(2) > 0.48 ? 1 : 0,
      }),
    ]
  },
})
