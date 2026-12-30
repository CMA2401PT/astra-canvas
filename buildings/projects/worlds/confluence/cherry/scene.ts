import { defineBuilding, type Point } from "astra-canvas"
import { Joinery, clamp } from "../craft.ts"
import { palette } from "./palette.ts"

// A windswept crown. Each fork ends in three differently lit clouds of blossom.
export default defineBuilding({
  name: "常春信箱",
  namespace: "last-cherry",
  palette,
  seed: 37,
  params: { bloom: 1 },
  normalize: ({ bloom }) => ({ bloom: clamp(bloom) }),
  fills: {
    spray: {
      name: "风把花吹向了西方",
      preview: "blush",
      apply({ uvw: [u, v, w], random, params: { bloom } }) {
        const r = Math.hypot(u * 2 - 1, v * 2 - 1, w * 2 - 1)
        if (r > 0.63 + 0.42 * random(4) || random(30) > 0.13 + 0.87 * bloom) return
        return ["berry", "rouge", "blush", "peach", "cream"][
          Math.floor(4.99 * clamp(v * 0.82 + 0.5 * random(12) - 0.11))
        ]
      },
    },
  },
  build({ random, params }) {
    const p = new Joinery()
    for (let i = 0; i < 8; i++) {
      const t = i * 2.4,
        r = 5 + random("heel" + i) * 3
      p.rod(
        "root" + i,
        i % 2 ? "branch" : "bark",
        [
          [0.5, 4, 0.5],
          [Math.cos(t) * 3, 1, Math.sin(t) * 3],
          [r * Math.cos(t), 0.13, r * Math.sin(t)],
        ],
        1.14,
        true,
      )
    }
    const trunk: Point[] = [
      [0.5, 0, 0.5],
      [1.2, 3, 0.5],
      [-1.3, 7, 0.9],
      [-3, 10, 1],
      [-1, 14, -0.4],
      [-1, 20, 0],
    ]
    for (let i = 0; i < 5; i++) {
      p.rod("bole" + i, i % 2 ? "bark" : "branch", trunk.slice(i, i + 2), 2.65 - 0.36 * i)
      p.stone("burl" + i, "branch", trunk[i], [2.45 - 0.32 * i, 2.56 - 0.34 * i, 2.1 - 0.22 * i])
    }
    const forks: Point[] = [
      [-18, 14, 3],
      [-14, 17, -6],
      [-4, 17, 9],
      [4, 17, 2],
      [-8, 19, -11],
      [-12, 20, 4],
      [-5, 23, 2],
      [0, 21, -6],
      [4, 24, 2],
      [-9, 25, -3],
      [-3, 28, 1],
      [-16, 19, 0],
      [-6, 18, 10],
    ]
    for (const [i, [x, y, z]] of forks.entries()) {
      const id = "fork" + i
      const elbow: Point = [x * 0.5 - 2, y - 5, z * 0.48]
      const end: Point = [x, y - 1, z]
      p.rod(id, "branch", [trunk[y > 22 ? 4 : 3], elbow, [x * 0.79, y - 4, z * 0.76], end], 1.01, true)
      for (let j = 0; j < 4; j++) {
        const k = id + "tuft" + j,
          t = i * 1.54 + j * 2.095,
          r = j ? 4.2 : 0
        const tip: Point = [x + Math.cos(t) * r, y + (j ? -2 + random(k) * 3 : 2), z + Math.sin(t) * r]
        p.rod(k + "twig", j % 2 ? "cut" : "branch", [elbow, end, tip], 0.73)
        p.parts.push({
          id: k,
          kind: "ellipsoid",
          center: tip,
          radii: [4.3 + random(k + "w") * 1.9, 2.9 + random(k + "h"), 4.8],
          fill: "spray",
          params: { bloom: params.bloom },
        })
      }
    }
    // Two strings, identical lengths. One for the architect and one for Astra.
    for (const [i, [x, y, z]] of [
      [-9, 13, 4],
      [0, 16, 7],
    ].entries()) {
      p.beam("knot" + i, "thread", [x, y - 7, z], [x, y, z])
      p.beam("bead" + i, "bell", [x, y - 6, z])
      p.beam("slip" + i, "silk", [x, y - 9, z], [x, y - 8, z])
    }
    return p.parts
  },
})
