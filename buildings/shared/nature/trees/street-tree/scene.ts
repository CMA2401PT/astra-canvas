import { defineBuilding, type Fills, type Palette } from "astra-canvas"
import { box, limit } from "../../../lib/harbor-style.ts"

const palette: Palette = {
  bayPink: { name: "绯樱", color: "#f58ba8", texture: 0.15, pattern: "leaf" },
  bayBlush: { name: "淡樱", color: "#ffd5db", texture: 0.12, pattern: "leaf" },
  bayDark: { name: "深樱", color: "#c5567c", texture: 0.16, pattern: "leaf" },
  bayCanopy: { name: "榕叶", color: "#38835c", texture: 0.24, pattern: "leaf" },
  baySun: { name: "嫩芽", color: "#8bb558", texture: 0.24, pattern: "leaf" },
  bayFir: { name: "杉叶", color: "#23574e", texture: 0.24, pattern: "leaf" },
}
const fills: Fills = {
  canopy: {
    name: "重瓣与层叶",
    preview: "bayPink",
    apply({ params: p, uvw: [u, v, w], local: [x, y, z], random }) {
      const x0 = x - 0.5,
        z0 = z - 0.5
      const h = v * p.height,
        t = (v - 0.64) / 0.36
      const radial = Math.hypot(2 * u - 1, 2 * w - 1)
      if (v < 0.7 && Math.abs(x0) < 0.56 && Math.abs(z0) < 0.56) return "wood"
      if (
        v < 0.52 &&
        h > 2 &&
        Math.abs(radial - (v - 0.23) * 2.2) < 0.15 &&
        (Math.abs(x0) < 0.55 || Math.abs(z0) < 0.55)
      )
        return "wood"
      const edge = 0.105 * Math.sin(x + z + y + p.angle) * Math.cos(x - z)
      if (radial ** 2 + t * t > 0.92 + edge + 0.32 * random()) return
      const shade = 0.55 * t + random(1)
      if (p.blossom > 0.5) return shade > 0.96 ? "bayBlush" : shade < 0.15 ? "bayDark" : "bayPink"
      return shade > 0.85 ? "baySun" : shade > 0.23 ? "bayCanopy" : "bayFir"
    },
  },
}
export default defineBuilding({
  name: "滨水行道树",
  seed: 23,
  params: { height: 10, width: 9, blossom: 1 },
  palette,
  fills,
  build({ params: p, random }) {
    const h = limit(p.height, 6, 21),
      w = limit(p.width / 2, 2, 9) * 2 - 1
    return [
      box("crown", [0.5, h / 2, 0.5], [w, h, w], "canopy", {
        height: h,
        angle: random(1) * 6,
        blossom: p.blossom,
      }),
    ]
  },
})
