import { defineBuilding, type Point } from "astra-canvas"
import { paint, ceramic, lights } from "../paints.ts"
import { Frame, eye, profile, radial, steps, tau } from "../shape.ts"

// 上下尖的琥珀种子，十二片不同明度的刻面围住一枚发光内核。
export default defineBuilding({
  name: "灯种 · 尚未画上的一笔",
  namespace: "rookery-lightseed",
  palette: paint(ceramic, lights, "peach"),
  params: { radius: 9, rise: 27 },
  normalize: ({ radius, rise }) => ({
    radius: Math.max(5, Math.min(10, radius)),
    rise: Math.max(15, Math.min(30, rise)),
  }),
  environment: "ink",
  cameras: [eye("heart", "垂珠", [-14, 6, 47], [0, 0, 0], 49)],
  build({ params: { radius: r, rise: h } }) {
    const g = new Frame()
    const size = profile([0.025, 0.42, 0.81, 0.98, 1, 0.9, 0.69, 0.35, 0.025])
    const at = (a: number, t: number, x = 0): Point => radial([0, h * (t - 0.5), 0], r * size(t) + x, a)
    g.bulb("pip", "flame", [0, 0, 0], [0.69 * r, h * 0.34, 0.69 * r])
    for (let k = 0; k < 12; k++) {
      const a = (k * tau) / 12
      const color = ["honey", "ember", "honey", "lamp"][k % 4]
      g.skin("face-" + k, color, 1, 12, (u, t) => at(a + (u * tau) / 12, t))
      if (k % 2 === 0) {
        for (const s of [-1, 1]) {
          g.line(
            "fillet-" + k + "-" + s,
            s < 0 ? "gold" : "brass",
            steps(16, (t) => at(a + s * 0.47 * Math.sin(t * Math.PI * 2), t, 0.68)),
          )
        }
      }
    }
    for (const s of [-1, 1]) {
      const y = s * h * 0.5
      g.disc("cap-" + s, "brass", [0, y - 1, 0], 1.71, 3)
      g.disc("band-" + s, "gold", [0, y - 2 * s, 0], 2.34)
      g.bulb("bail-" + s, "lamp", [0, y + 1.55 * s, 0], [1.32, 1.94, 1.32])
    }
    return g.parts
  },
})
