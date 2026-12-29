import { defineBuilding } from "astra-canvas"
import { Detail, assembly } from "../../works.ts"
import { cells } from "../enamel.ts"

export default defineBuilding({
  name: "双轴追日架",
  namespace: "spring-panel",
  palette: cells,
  params: { width: 23, depth: 15, tilt: 32, rise: 9, foot: 3 },
  normalize: ({ width, depth, tilt, rise, foot }) => ({
    width: Math.max(5, width),
    depth: Math.max(3, depth),
    tilt,
    rise: Math.max(4, rise),
    foot: Math.max(0, foot),
  }),
  fills: {
    grid: {
      name: "低反射光伏栅格",
      preview: "sea",
      apply({ local: [x, y, z], params: { w, d }, random }) {
        const a = x + w / 2,
          b = z + d / 2
        const edge = Math.min(a, w - a, b, d - b)
        if (edge < 0.86) return Math.abs(x) < 0.8 && z > 0 ? "amber" : "steel"
        if (y < -0.64) return "carbon"
        const p = ((a - 1) * 4) / (w - 2),
          q = ((b - 1) * 3) / (d - 2)
        if (Math.abs(p - Math.round(p)) < 0.098 || Math.abs(q - Math.round(q)) < 0.097)
          return random() < 0.09 ? "flash" : "trace"
        const t = (x * 0.45 + z) / d + 0.15 * random()
        return t < -0.24 ? "ink" : t < 0.12 ? "cobalt" : "sea"
      },
    },
  },
  build({ params }) {
    const m = new Detail(),
      p = new Detail()
    const w = params.width,
      d = params.depth,
      h = params.rise
    m.post("pad", "dark", 0, -params.foot, 0, 2.8, params.foot + 1.5)
    m.post("joint", "gilt", 0, 1, 0, 2.7, 1)
    m.post("shaft", "chalk", 0, 2, 0, 1.6, h - 3)
    m.post("pin", "teal", 0, h - 3, 0, 2, 1)
    for (const a of [-1, 1]) {
      m.tube(
        "spar" + a,
        "blueSteel",
        [
          [0, h - 6, 0],
          [a * w * 0.31, h - 1, 0],
        ],
        0.95,
      )
      m.box("rotor" + a, "amber", [a * w * 0.3, h - 1, 0], [2, 2.2, 2.1])
      p.box("rib" + a, "carbon", [a * w * 0.32, -1, 0], [1.2, 1, d - 0.5])
    }
    m.box("crossbar", "steel", [0, h - 1, 0], [w * 0.92, 1.5, 1.5])
    p.list.push({
      id: "cell",
      kind: "box",
      center: [0, 0, 0],
      size: [w, 1.68, d],
      fill: "grid",
      params: { w, d },
    })
    return [
      assembly("base", m.list),
      assembly("face", p.list, { translate: [0, h + 0.5, 0], rotate: [params.tilt, 0, 0] }),
    ]
  },
})
