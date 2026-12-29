import { defineBuilding, type Fills, type Node } from "astra-canvas"
import { tau, disc, box } from "../shapes.ts"

const fills: Fills = {
  dome: {
    name: "彩色穹顶与径向肋梁",
    preview: "tile",
    apply({ local: [x, y, z], params: p }) {
      const u = (Math.atan2(x, z) / tau) * 12
      const r = Math.hypot(x, z)
      if (r > p.r) return
      const edge = Math.floor(p.base + Math.sqrt(Math.max(0, p.r * p.r - r * r)) * 0.9)
      if (y > edge + 1 || y < edge - 1) return
      if (r < p.r * 0.27) return p.tone === 0 ? "night" : "frost"
      if (Math.abs(u - Math.round(u)) < 0.098) return p.tone === 0 ? "brass" : p.tone === 1 ? "frame" : "frost"
      return ["red", "tile", "dawn", "night"][p.tone]
    },
  },
  columns: {
    name: "拱廊",
    preview: "frame",
    apply({ local: [x, y, z], params: p }) {
      const s = Math.hypot(x, z)
      const t = (Math.atan2(x, z) / tau) * 12
      if (s < p.r - 3) return
      if (s < p.r - 1.8) return "night"
      if (y < 2 || y > p.h - 1 || Math.abs(t - Math.round(t)) < 0.17) return p.tone === 0 ? "brass" : "frame"
    },
  },
}
export default defineBuilding({
  name: "天文馆",
  params: { radius: 12, tone: 1, height: 10 },
  fills,
  palette: {
    tile: { name: "天蓝釉", color: "#3e9aa5", pattern: "tile" },
    red: { name: "朱红釉", color: "#b6353a", pattern: "tile" },
    frost: { name: "霜面", color: "#c7e0dc", pattern: "metal" },
    dawn: { name: "荧光玻璃", color: "#a1ded6", pattern: "glass" },
    brass: { name: "黄铜", color: "#b88c49", pattern: "metal" },
    frame: { name: "米色石材", color: "#bab8a3", pattern: "tile" },
    night: { name: "深色天窗", color: "#274860", pattern: "glass" },
  },
  build({ params: p }) {
    const r = Math.max(5, p.radius),
      h = Math.max(4, p.height),
      tone = Math.min(3, Math.max(0, Math.floor(p.tone)))
    const parts: Node[] = [
      disc("steps", 0, r + 1, 1, "frame"),
      disc("gallery", 1, r, h - 1, "columns", { r, h, tone }),
      disc("eaves", h, r + 1, 1, tone === 0 ? "brass" : "frost"),
      disc("roof", h + 1, r, r, "dome", { r, base: h + 1, tone }),
    ]
    if (tone === 0)
      parts.push(disc("turret", h + 0.85 * r, 3, 5, "red"), box("mast", [0, h + r + 4, 0], [1, 9, 1], "brass"))
    return parts
  },
})
