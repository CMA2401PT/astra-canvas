import { defineBuilding, type Fills } from "astra-canvas"
import { box } from "../shapes.ts"
const fills: Fills = {
  track: {
    name: "田径场和看台",
    preview: "red",
    apply({ local: [x, y, z] }) {
      const d = Math.hypot(x, Math.max(0, Math.abs(z) - 10))
      if (d > 14) return
      if (d < 8) {
        if (y > 1) return
        if (
          Math.abs(x) < 7 &&
          Math.abs(z) < 14 &&
          (Math.abs(x) > 6 ||
            Math.abs(z) > 13 ||
            Math.floor(z) === 0 ||
            Math.abs(Math.hypot(x, z) - 3) < 0.46 ||
            (Math.abs(z) > 10 && Math.abs(x) < 3 && Math.min(Math.abs(z) - 10, 3 - Math.abs(x)) < 1))
        )
          return "porcelain"
        return Math.floor(z / 4) % 2 ? "turf" : "field"
      }
      if (d < 11) return y < 1 ? (Math.floor(d) === 9 ? "red" : "clay") : undefined
      if (Math.abs(z) < 10 && y > 5 && y < 6) return "porcelain"
      if (y > Math.floor(d - 9)) return
      return Math.floor(d) === 11 ? "red" : "shade"
    },
  },
}
export default defineBuilding({
  name: "西岸运动会馆",
  palette: {
    turf: { name: "条纹草皮", color: "#86ba54", pattern: "leaf" },
    field: { name: "球场草", color: "#6b9f46", pattern: "leaf" },
    red: { name: "塑胶跑道", color: "#cb4a45" },
    clay: { name: "陶红", color: "#ad504a" },
    shade: { name: "观众席", color: "#607d91", pattern: "metal" },
  },
  fills,
  build() {
    return [
      box("grounds", [0, 3, 0], [28, 6, 48], "track"),
      box("hall", [-21, 3, 0], [12, 6, 18], "shade"),
      box("curtain", [-21, 6.5, 0], [12, 1, 18], "porcelain"),
    ]
  },
})
