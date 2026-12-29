import { defineBuilding, type Fills, type Palette } from "astra-canvas"
import { box, colors } from "@/shared/lib/harbor-style.ts"

const palette: Palette = {
  ...colors("bayLawns", "bayWalk", "bayRoad", "bayFrost"),
  bayShore: { name: "浅滩", color: "#6ababd", pattern: "water" },
  bayReef: { name: "环礁", color: "#53acbc", pattern: "water" },
  bayTide: { name: "浅海", color: "#529dbe", pattern: "water" },
  bayOcean: { name: "蓝湾", color: "#488eb9", pattern: "water" },
  bayDeep: { name: "深水", color: "#4387b8", pattern: "water" },
}
// 负值为陆地。堤岸与河口共用同一条等距线，浅水沿这条线分层。
function shore(x: number, z: number) {
  const dx = Math.abs(x) - 150,
    dz = Math.abs(z + 164) - 103
  const core = Math.hypot(Math.max(0, dx), Math.max(0, dz)) + Math.min(0, Math.max(dx, dz)) - 20
  const shoreX = x + 245 + 0.05 * z
  const west = Math.max(Math.abs(shoreX) - 55, z - 103 + shoreX * shoreX * 0.01, -263 - z)
  const east = Math.max(Math.abs(x - 242) - 52, Math.abs(z + 161) - 110)
  const hills = z + 249 + 11 * Math.sin(x / 49) + 4 * Math.sin(x / 15)
  return Math.min(core, west, east, hills)
}
const fills: Fills = {
  ocean: {
    name: "海湾与浅滩",
    preview: "bayOcean",
    apply({ local: [x, , z], params: p, random }) {
      const d = shore(x, z)
      if (d < 0) return
      const crest = 1.9 * Math.sin(z * 0.43 + x * 0.06) + Math.sin(x * 0.18 + z * 0.31) + random() * 0.65
      const r = Math.hypot(x, z - 40) - p.radius
      const zone = Math.min(d, r, Math.hypot(x - 231, z - 112) - 55)
      if (zone < 2 + crest * 0.3) return "bayShore"
      if (zone < 5 + crest * 0.6) return "bayReef"
      if (zone < 10 + crest * 1.1) return "bayTide"
      if (zone > 116 + crest * 2) return "bayDeep"
      return "bayOcean"
    },
  },
  coast: {
    name: "滨海陆台",
    preview: "bayLawns",
    apply({ local: [x, , z] }) {
      const d = shore(x, z)
      if (d > 0) return
      if (d > -2) return "bayFrost"
      if (d > -5) return "bayWalk"
      if (d > -11) return d > -8 && d < -7 && (x + z + 512) % 6 < 3 ? "gold" : "bayRoad"
      if (d > -13) return "bayWalk"
      return "bayLawns"
    },
  },
}
export default defineBuilding({
  name: "湾岸",
  palette,
  fills,
  params: { radius: 54 },
  build({ params }) {
    return [
      box("sea", [0, -0.5, -34], [650, 1, 540], "ocean", { radius: params.radius }),
      box("land", [0, 0.5, -98], [650, 1, 412], "coast"),
    ]
  },
})
