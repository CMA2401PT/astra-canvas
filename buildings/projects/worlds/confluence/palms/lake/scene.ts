import { defineBuilding, type Fill } from "astra-canvas"
import { pulse, ribbon, tau } from "../forms.ts"
import { waterline, waters } from "../water.ts"

const pool: Fill = {
  name: "水纹与倒影",
  preview: "jade",
  apply({ local: [x, y, z], random }) {
    const warp =
      Math.sin(0.23 * x + 0.7 * Math.sin(z * 0.38)) +
      0.55 * Math.cos(0.08 * x - 0.78 * z) +
      0.44 * Math.sin(1.26 * z + 0.18 * x)
    const salt = random()
    if (y < 157) {
      const level = (y - 134) * 0.086 + 0.23 * warp + 0.24 * salt
      return level < 0 ? "canyon" : level < 1.1 ? "clear" : level < 1.73 ? "jade" : "blue"
    }
    const { back, front } = waterline(x)
    const edge = Math.min(front - z, z - back, 128 - Math.abs(x))
    const shoal = 21.4 + Math.sin(0.19 * x + z * 0.11) * 1.31 + Math.cos(0.18 * z - 0.07 * x) * 2
    const shore = Math.max(
      pulse(edge, 1, 6),
      pulse(Math.hypot(x, z), shoal, 5.6) * (0.39 + 0.27 * Math.sin(0.24 * x - 0.11 * z)),
    )
    if (shore > 0.84 && salt > 0.62) return salt > 0.98 ? "glint" : "mist"
    const ripples = Math.sin(z * 1.46 + 0.9 * warp + 0.03 * x) + 0.42 * warp + 0.37 * salt
    const path = pulse(x, -21 + 8 * Math.sin(z * 0.07), 18)
    if (ripples + path * 0.56 > 2.04) return salt > 0.87 ? "glint" : "mist"
    const depth =
      0.67 * Math.sin(0.067 * z + 0.46 * Math.cos(0.13 * x)) +
      0.58 * Math.sin(0.062 * x + 0.26 * Math.sin(0.15 * z))
    const light = shore * 1.9 + 0.54 * depth + 0.37 * warp + 0.44 * salt + 0.34 * path
    return light > 0.99 ? "aqua" : light > 0.32 ? "blue" : light > -0.45 ? "jade" : "clear"
  },
}

export default defineBuilding({
  name: "掌湖 · 此间的海",
  namespace: "confluence-reservoir",
  palette: waters,
  fills: { pool },
  environment: "coast",
  build() {
    return [
      ribbon(
        "surface",
        "pool",
        11,
        144,
        (t, a) => {
          const x = Math.sin(tau * a) * 128
          const { back, front } = waterline(x)
          const z = Math.cos(tau * a) > 0 ? front : back
          const shrink = 1 - t * 0.986
          return [x * shrink, 157.72 - 47 * (1 - (1 - t) ** 1.83), z * shrink ** (z > 0 ? 1 : 1.42)]
        },
        true,
        true,
      ),
    ]
  },
  cameras: [{ id: "mirror", name: "波心", eye: [0, 291, 191], target: [0, 147, 0], fov: 39, rect: [0, 0, 1, 1] }],
})
