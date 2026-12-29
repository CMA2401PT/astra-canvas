import { defineBuilding, type Fills } from "astra-canvas"
import { disc, tau } from "../shapes.ts"

const fills: Fills = {
  flutes: {
    name: "旋窗石肋",
    preview: "stone",
    apply({ local: [x, y, z], params: p, random }) {
      const t = y / p.h
      const d = p.r * (0.93 + 0.068 * Math.sin(t * Math.PI)) - Math.hypot(x, z)
      const phase = (Math.atan2(x, z) / tau + p.turn * t) * 9
      if (d < 0 || d > 1.95) return
      if (Math.floor(y) % 4 === 0 || Math.abs(phase - Math.round(phase)) < 0.17) return "stone"
      if (d < 0.7) return
      return random() > 0.96 ? "light" : "blue"
    },
  },
  crown: {
    name: "铜皮攒尖顶",
    preview: "brass",
    apply({ local: [x, , z] }) {
      const a = (Math.atan2(x, z) / tau) * 9
      return Math.abs(a - Math.round(a)) < 0.22 ? "brass" : "blue"
    },
  },
}
export default defineBuilding({
  name: "灯塔公寓",
  params: { width: 12, depth: 12, floors: 13 },
  fills,
  palette: {
    light: { name: "窗灯", color: "#fcdba4", glow: 0.22 },
    blue: { name: "深海镜", color: "#1a4569", pattern: "glass" },
    brass: { name: "暖铜", color: "#b5945b", pattern: "metal" },
    stone: { name: "骨白石", color: "#e4dbc8", pattern: "tile" },
  },
  build({ params: p, random }) {
    const r = Math.min(p.width, p.depth) / 2,
      h = Math.round(p.floors * 4) + 1
    return [
      disc("shell", 0, r, h, "flutes", { h, r, turn: random(1) < 0.5 ? 0.18 : -0.18 }),
      disc("eaves", h, r, 1, "stone"),
      {
        kind: "cylinder",
        id: "cap",
        center: [0, h + r * 0.5 + 1, 0],
        radius: r * 0.91,
        topRadius: r * 0.3,
        height: r,
        fill: "crown",
      },
      disc("lantern", h + r + 1, 1.3, 2, "brass"),
      disc("needle", h + r + 3, 0.88, 5, "stone"),
    ]
  },
})
