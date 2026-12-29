import { defineBuilding, type Fills, type Palette } from "astra-canvas"
import { box } from "../shapes.ts"

const palette: Palette = {
  smoke: { name: "石板灰", color: "#505868", pattern: "tile" },
  sage: { name: "青灰挂板", color: "#819698", pattern: "metal" },
  clay: { name: "陶褐挂板", color: "#97786e", pattern: "brick" },
  concrete: { name: "清水混凝土", color: "#b1aca1", pattern: "grain" },
  slats: { name: "百叶", color: "#373c49", pattern: "metal" },
  sea: { name: "蓝灰幕墙", color: "#245169", pattern: "glass" },
  jade: { name: "蓝绿反光玻璃", color: "#3d7175", pattern: "glass" },
  azure: { name: "浮法蓝玻璃", color: "#446585", pattern: "glass" },
  light: { name: "夜间照明", color: "#e2c184", glow: 0.15 },
  lime: { name: "空中花园", color: "#729057", pattern: "leaf" },
}
const fills: Fills = {
  offices: {
    name: "窗格和退台屋面",
    preview: "smoke",
    apply({ part, local: [x, y, z], random, params: p }) {
      if (part.kind !== "box") return
      const floor = Math.floor(y),
        step = p.setback && y > p.height - 8 ? 1 : 0
      const a = part.size[0] / 2 - Math.abs(x) - step,
        b = part.size[2] / 2 - Math.abs(z) - step,
        d = Math.min(a, b)
      if (d < 0) return
      if (floor === p.height - 1) {
        if (d < 0.86) return "slats"
        if (d < 1.8) return p.garden ? "lime" : "smoke"
        if (a > 2.5 && b > 2.5) return p.cap ? "concrete" : "sage"
        return p.cap ? "smoke" : p.frame === 2 ? "clay" : "concrete"
      }
      if (floor === p.height - 8 && p.setback && d < 2) return "concrete"
      if (d > 1.12) return
      if (floor % 4 === 0 || Math.max(a, b) < 1.32 || Math.floor(a < b ? z : x) % p.bays === 0)
        return ["smoke", "sage", "clay", "concrete"][p.frame]
      if (random() < 0.055) return "light"
      return ["sea", "jade", "azure"][p.tone]
    },
  },
}
export default defineBuilding({
  name: "栈桥写字楼",
  params: { width: 13, depth: 11, floors: 9 },
  palette,
  fills,
  build({ params: p, random }) {
    const w = Math.max(6, p.width),
      d = Math.max(6, p.depth),
      h = Math.max(9, p.floors * 4 + 1)
    const parts = [
      box("block", [0, h / 2, 0], [w, h, d], "offices", {
        height: h,
        frame: Math.floor(random("frame") * 4),
        bays: random("bays") > 0.4 ? 4 : 6,
        tone: Math.floor(random("tone") * 3),
        setback: Math.min(w, d) > 9 && random("top") < 0.55 ? 1 : 0,
        garden: random("green") < 0.25 ? 1 : 0,
        cap: random("cap") < 0.5 ? 1 : 0,
      }),
    ]
    if (random("plant") < 0.84)
      parts.push(
        box("turbine", [0.6, h + 1, -0.45], [w * 0.35, 2, d * 0.32], random("vent") < 0.5 ? "concrete" : "slats"),
      )
    if (h > 39 && random("radio") < 0.38) parts.push(box("mast", [0.6, h + 3, -0.45], [1.5, 6, 1.5], "sage"))
    return parts
  },
})
