import { defineBuilding, type Point } from "astra-canvas"
import { Detail, assembly } from "../../works.ts"

export default defineBuilding({
  name: "越冬鹤",
  namespace: "spring-crane",
  params: { stroke: 0.6, span: 17, bank: 0, small: 0 },
  normalize: ({ span, small, bank, stroke }) => ({
    span: 2 * Math.max(3, Math.floor(span / 2)) + 1,
    small: Number(small > 0.5),
    bank,
    stroke,
  }),
  palette: {
    wing: { name: "覆羽", color: "#fffcf2", texture: 0.09 },
    silver: { name: "次级飞羽", color: "#d5e4ef", texture: 0.18 },
    tip: { name: "黑羽", color: "#222940", texture: 0.15 },
    bill: { name: "喙", color: "#ff9c28" },
    crown: { name: "朱顶", color: "#ee442c" },
  },
  build({ params }) {
    const c = new Detail(),
      n = (params.span - 1) / 2,
      small = params.small > 0.5
    c.box("breast", "wing", [0.5, 0.5, 0.5], [1.46, 1, small ? 3 : 5])
    if (!small) {
      c.box("belly", "silver", [0.5, -0.5, 0.5], [1, 1, 3])
      c.tube(
        "neck",
        "tip",
        [
          [0.5, 0.5, -1.5],
          [0.5, 0.5, -2.5],
          [0.5, 1.5, -3.5],
          [0.5, 1.5, -4.5],
        ],
        0.89,
      )
      c.box("cheek", "wing", [0.5, 1.5, -4.5], [1.44, 1, 1.44])
      c.box("red", "crown", [0.5, 2.5, -4.5], [1.44, 1, 1.44])
      c.box("bill", "bill", [0.5, 1.5, -5.5], [1.44, 1, 1.44])
      c.box("legs", "tip", [0.5, 0.5, 3.5], [1.48, 1, 2.48])
    }
    for (const s of [-1, 1]) {
      const wing = new Detail()
      const arm: Point[] = [],
        flight: Point[] = []
      for (let i = 0; i <= n; i++) {
        const t = i / n
        const y = Math.round(
          params.stroke * t * n * 0.52 +
            Math.sin(t * Math.PI) * (small ? 0.78 : 1.7) +
            params.bank * s * t * n * 0.28,
        )
        const z = Math.round((t - 0.44) ** 2 * n * 0.77 - 0.56)
        arm.push([0.5 + s * i, y + 0.5, z + 0.5])
        if (!small && i < n - 1) flight.push([0.5 + s * i, y + 0.5, z + 1.5])
      }
      wing.tube("bone", "wing", arm, 0.89)
      if (!small) {
        wing.tube("silk", "silver", flight)
        wing.tube("fan", "tip", flight.slice(Math.max(0, flight.length - 2)))
        wing.tube("tip", "tip", arm.slice(n - 1))
      }
      c.add("wing" + s, wing)
    }
    return [assembly("soar", c.list)]
  },
})
