import { defineBuilding } from "astra-canvas"
import { grain } from "../craft.ts"
import { palette } from "./palette.ts"

// One cylinder. The negative space, the arc of the hedge and the petal beds are
// functions of radius and azimuth. The same seed preserves the patchwork at any size.
export default defineBuilding({
  name: "从一个圆开始",
  namespace: "five-petals",
  palette,
  seed: 2304,
  params: { radius: 8.6, petals: 5, bloom: 1 },
  fills: {
    plant: {
      name: "花与留白",
      preview: "coral",
      apply({ local: [X, Y, Z], params }) {
        const x = X - 0.5,
          z = Z - 0.5,
          y = Math.floor(Y)
        const d = Math.hypot(x, z) / params.radius
        const a = Math.atan2(z, x)
        const petal = 0.5 + 0.5 * Math.cos(params.petals * (a + 0.37 * d))
        const seed = grain(Math.floor(X), Math.floor(Z), 404)
        const edge = d > 0.89
        const hedge = d > 0.69 && d <= 0.89 && petal > 0.12
        const soil = d < 0.65 && d > 0.18 && petal > 0.18
        if (y < -1) return "soil"
        if (y === -1) return edge ? "border" : seed < 0.54 ? "mow" : "sod"
        if (d < 0.17) return y === 0 ? "gold" : "air"
        if (hedge) {
          if (y > 0 && petal < 0.7) return "air"
          return y === 1 && seed < 0.29 ? "petal" : y === 0 ? "yew" : "hedge"
        }
        if (y > 0 || !soil || seed > 0.96 * params.bloom) return "air"
        if (d < 0.34) return seed < 0.65 ? "pollen" : "aster"
        return ["coral", "azure", "pollen", "lilac", "aster"][Math.floor((a / (2 * Math.PI) + 0.55) * 5 + 0.3) % 5]
      },
    },
  },
  build({ params }) {
    return [
      {
        id: "bed",
        kind: "cylinder",
        center: [0.5, 0, 0.5],
        radius: params.radius,
        height: 4,
        fill: "plant",
        params: { radius: params.radius, petals: params.petals, bloom: params.bloom },
      },
    ]
  },
  cameras: [{ id: "petals", name: "晨露", eye: [6, 19, 18], target: [0.5, 0, 0.5], rect: [0, 0, 1, 1], fov: 43 }],
})
