import { defineBuilding } from "astra-canvas"
import { Joinery, ripple } from "../craft.ts"
import { palette } from "./palette.ts"
import home from "../cottage/scene.ts"
import cherry from "../cherry/scene.ts"

export default defineBuilding({
  name: "留给你的那一格",
  namespace: "attic-of-the-sea",
  palette,
  seed: 319,
  params: { bloom: 1, finish: 0 },
  fills: {
    bank: {
      name: "掌心的山丘",
      preview: "sod",
      apply({ local: [x, y, z], random }) {
        const d = Math.hypot(x / 28, z / 20) + 0.15 * (ripple(x, z, 4) - 0.5)
        if (d > 1.02) return
        const h = d < 0.81 ? 4 : d < 0.91 ? 3 : d < 0.97 ? 2 : 1
        if (y < h - 1 || d > 0.89)
          return y < h ? (random() > 0.6 ? "rock" : random(3) < 0.4 ? "ash" : "chalk") : undefined
        const path = Math.abs(x - 3 - 2 * Math.cos(z * 0.32)) < 1.8 && z > 5
        if (y < h)
          return path
            ? random() > 0.4
              ? "sand"
              : "ash"
            : random() > 0.6
              ? "leaf"
              : random(2) > 0.44
                ? "fern"
                : "sod"
        if (y > h || d > 0.8 || d < 0.38 || path || (z > 8 && Math.abs(x) < 10) || (x > 0 && z < 9)) return
        if (random(22) < 0.3) return ["straw", "milk", "aster", "red", "seed"][Math.floor(random(4) * 5)]
      },
    },
  },
  build({ place, params, random }) {
    const p = new Joinery()
    p.parts.push({ id: "ground", kind: "box", fill: "bank", size: [64, 7, 48], center: [0, 1.5, 0] })
    for (let i = 0; i < 42; i++) {
      const t = i * 2.396,
        r = 0.94 + 0.19 * random(i)
      const x = Math.cos(t) * r * 27,
        z = Math.sin(t) * r * 20
      p.stone(
        "rock" + i,
        i % 3 ? "ash" : "rock",
        [x, 0.6, z],
        [1.8 + random(i + "w") * 2, 1.3 + random(i + "h") * (z > 0 ? 1.6 : 2.4), 2.15],
      )
    }
    p.parts.push(
      place("house", home, { params: { unfinished: 1 - params.finish }, transform: { translate: [9, 6, -4] } }),
      place("tree", cherry, { params: { bloom: params.bloom }, transform: { translate: [-9, 4, -3] } }),
    )
    for (const s of [-1, 1]) {
      const x = s * 3 - 3
      for (const side of [-1, 1]) p.beam("leg" + s + "." + side, "frame", [x + side, 4, 11])
      p.beam("seat" + s, "plank", [x - 1, 5, 10], [x + 1, 5, 11])
      p.beam("back" + s, "bough", [x - 1, 6, 10], [x + 1, 6, 10])
    }
    p.beam("stand", "bough", [-3, 4, 11], [-3, 5, 11])
    p.beam("light", "lamp", [-3, 6, 11])
    return p.parts
  },
  environment: "coast",
  cameras: [
    { id: "stay", name: "一起坐一会儿", eye: [13, 22, 78], target: [-3, 15, 0], rect: [0, 0, 1, 1], fov: 36 },
  ],
})
