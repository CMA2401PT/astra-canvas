import { defineBuilding, type Fills, type Part } from "astra-canvas"
import { colors, box, limit } from "../../../lib/harbor-style.ts"

const palette = {
  ...colors(
    "bayIvory",
    "bayFrost",
    "bayZinc",
    "bayLead",
    "bayBlue",
    "bayMist",
    "bayPool",
    "bayTurq",
    "bayJade",
    "bayMint",
    "bayAmber",
    "bayWalk",
  ),
}
const fills: Fills = {
  ribbon: {
    name: "环窗与层叠露台",
    preview: "bayPool",
    apply({ local: [x, y, z], part, params: p, random }) {
      if (part.kind !== "box") return
      const dx = part.size[0] / 2 - Math.abs(x),
        dz = part.size[2] / 2 - Math.abs(z)
      const inset = Math.min(dx, dz, (dx + dz - 3) * 0.7)
      if (inset < 0) return
      const row = Math.floor(y),
        top = row === p.h - 1
      if (top) return inset < 1.4 ? "bayIvory" : inset < 2.7 ? "leaf" : "bayWalk"
      if (row % 4 === 0 && inset < 3) return p.tone ? "bayIvory" : "bayFrost"
      if (inset < 0.8 && row % 4 === 1) return p.tone ? "bayMint" : "bayZinc"
      if (inset < 1.4 || inset > 2.9) return
      const u = Math.floor(dx < dz ? z : x)
      if (u % 4 === 0) return "bayLead"
      if (random() > 0.965) return "bayAmber"
      return p.tone ? (random() > 0.55 ? "bayTurq" : "bayPool") : random() > 0.55 ? "bayBlue" : "bayMist"
    },
  },
}

export default defineBuilding({
  name: "潮汐公寓",
  seed: 71,
  palette,
  fills,
  params: { width: 26, depth: 22, floors: 13 },
  build({ params: p, random }) {
    const w = limit(p.width, 15, 50),
      d = limit(p.depth, 15, 50),
      h = 4 * limit(p.floors, 3, 28) + 1
    const tone = random("mirror") < 0.56 ? 1 : 0
    const parts: Part[] = [
      box("tower", [0, h / 2, 0], [w, h, d], "ribbon", { h, tone }),
      box("sky-garden", [0, h + 2, 0], [w - 9, 4, d - 9], "bayJade"),
      box("roof", [0, h + 4.5, 0], [w - 7, 1, d - 7], "bayIvory"),
      box("vent", [1, h + 5.5, 1], [5, 1, 3], "bayFrost"),
    ]
    if (random("mast") < 0.45) parts.push(box("mast", [-2.5, h + 7.5, -1.5], [1, 5, 1], "bayZinc"))
    return parts
  },
})
