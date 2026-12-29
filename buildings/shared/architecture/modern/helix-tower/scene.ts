import { defineBuilding, type Fills } from "astra-canvas"
import { colors, disc, arc, TAU, limit } from "../../../lib/harbor-style.ts"

const palette = {
  ...colors("bayIvory", "bayFrost", "bayLead", "bayMarine", "bayBlue", "bayMist", "bayAmber"),
}
const fills: Fills = {
  lattice: {
    name: "缠绕外骨骼",
    preview: "bayIvory",
    apply({ local: [x, y, z], params: p, random }) {
      const r = Math.hypot(x, z),
        v = y / p.height
      const wall = p.radius * (0.87 + 0.13 * Math.cos((v - 0.47) * Math.PI * 2))
      const depth = wall - r
      const phase = (Math.atan2(x, z) / TAU + p.twist * v + 4) * p.bays
      const rib = Math.abs(phase - Math.round(phase)) < 0.15
      if (depth < 0) return
      if (depth < 1.6 && (rib || Math.floor(y) % 5 === 0)) return p.tint ? "bayIvory" : "porcelain"
      if (depth < 1.5 || depth > 2.8) return
      if (Math.floor(y) % 5 === 1) return "bayLead"
      if (random() < 0.04) return "bayAmber"
      return 0.8 * Math.sin(phase * 0.95) + random() > 0.95 ? "bayMist" : "bayBlue"
    },
  },
  crown: {
    name: "冠顶辐条",
    preview: "bayFrost",
    apply({ local: [x, y, z], params: p }) {
      const t = (y - p.height) / p.rise
      const r = p.base * Math.sqrt(1 - t * t),
        depth = r - Math.hypot(x, z)
      if (depth < 0 || depth > 2.5) return
      const phase = (Math.atan2(x, z) / TAU) * p.bays
      if (Math.abs(phase - Math.round(phase)) < 0.13) return "bayIvory"
      return depth < 0.7 ? "bayMist" : "bayMarine"
    },
  },
}
export default defineBuilding({
  name: "白帆旋塔",
  seed: 19,
  palette,
  fills,
  params: { radius: 16, floors: 17, twist: 0.235 },
  build({ params: p, random }) {
    const radius = limit(p.radius, 9, 29),
      height = limit(p.floors, 5, 30) * 5 + 1
    const bays = Math.round(radius * 0.95),
      base = radius * 0.74,
      rise = Math.ceil(radius * 0.55)
    const twist = (random("turn") < 0.5 ? -1 : 1) * p.twist
    return [
      disc("shell", 0, radius, height, "lattice", {
        radius,
        height,
        bays,
        twist,
        tint: random("tone") > 0.4 ? 1 : 0,
      }),
      disc("crown", height, base, rise, "crown", { base, rise, bays, height }),
      arc("cornice", height - 0.5, base, 0.85, "porcelain"),
      disc("roof", height + rise - 1, base * 0.47, 2, "bayLead"),
      disc("lantern", height + rise + 1, base * 0.34, 2, "bayMist"),
      disc("finial", height + rise + 3, 0.82, 6, "porcelain"),
    ]
  },
})
