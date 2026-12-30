import { defineBuilding, place, type Point } from "astra-canvas"
import { paint, garden } from "../paints.ts"
import { clamp, eye, Frame, radial, shift, tau } from "../shape.ts"

const colors = [
  ["pine", "leaf", "newLeaf"],
  ["plum", "violet", "lilac"],
  ["mauve", "blush", "dawn"],
  ["shadow", "pine", "leaf"],
]

const tree = defineBuilding({
  name: "垂枝花园 · 藤花、桃树、柏与夏荫",
  namespace: "rookery-tree",
  params: { height: 14, width: 17, kind: 1 },
  normalize: (p) => ({
    height: Math.round(clamp(p.height, 6, 32)),
    width: Math.round(clamp(p.width, 4, 32)),
    kind: Math.round(clamp(p.kind, 0, 3)),
  }),
  palette: paint(garden, "bark limb"),
  fills: {
    leaflets: {
      name: "明暗树冠",
      preview: "lilac",
      apply({ uvw: [u, v, w], params: { kind }, random }) {
        const d = (2 * u - 1) ** 2 + (2 * v - 1) ** 2 + (2 * w - 1) ** 2
        if (d > 0.57 + random() * 0.6) return
        const q = v + (random(1) - 0.5) * 0.7
        return colors[kind][q > 0.72 ? 2 : q > 0.29 ? 1 : 0]
      },
    },
  },
  cameras: [eye("flower", "花冠", [-10, 10, 27], [0, 7, 0], 39)],
  build({ params: { width, height: h, kind }, random }) {
    const t = new Frame(),
      r = width * 0.5
    const a = random("heading") * tau
    const stem = radial([0, h * 0.28, 0], Math.min(1, r * 0.12), a)
    const bud = radial([0, h * 0.69, 0], r * 0.15, a - 0.43)
    if (kind === 3) {
      // 剪成细长火焰形的意大利柏。
      t.line(
        "root",
        "bark",
        [
          [0, 0, 0],
          [0, h * 0.85, 0],
        ],
        0.95,
      )
      for (let i = 0; i < 5; i++) {
        const y = (0.34 + i * 0.137) * h,
          size = (0.94 - i * i * 0.035) * r
        t.bulb("torch-" + i, "leaflets", [0, y, 0], [size, h * (i === 4 ? 0.107 : 0.2), size], { kind })
      }
      return t.parts
    }
    t.line("trunk", "bark", [[0, 0, 0], stem, bud], h > 15 ? 1.26 : 0.9)
    if (h > 11) t.disc("root", "bark", [0, 0, 0], Math.max(h * 0.115, 1.65), 3, 0.7)
    const arms = h >= 16 ? 9 : h >= 10 ? 6 : 4
    for (let j = 0; j <= arms; j++) {
      const id = "b" + j,
        turn = a + j * 2.4,
        top = j === arms
      const reach = top ? r * 0.14 : r * (0.43 + random(id + "spread") * 0.24)
      const half = Math.max(1.5, (top ? 0.49 : 0.34 + random(id + "width") * 0.13) * r)
      const dy = Math.max(1.38, Math.min(half * 0.72, h * 0.17))
      const y = top ? h - dy - 0.5 : h * (0.49 + (j / arms) * 0.26 + random(id + "high") * 0.12)
      const base = radial([0, y, 0], reach, turn)
      if (!top) {
        const middle = radial([0, y * 0.67, 0], reach * 0.56, turn + 0.27)
        t.line(id + "-branch", "limb", [stem, middle, base], 0.9)
        t.line(id + "-twig", "bark", [middle, radial([0, y - 0.4, 0], reach * 0.84, turn + 0.48)])
      }
      t.bulb(id + "-crown", "leaflets", base, [half, dy, half * 0.91], { kind })
      if (kind === 1 && !top) {
        for (let u = 0; u < 3; u++) {
          const edge = radial(shift(base, 0, -dy * 0.17), half * 0.57, turn + u * 1.93)
          const fall = 1 + Math.round(random(id + "drop" + u) * Math.min(5, h * 0.23))
          t.line(id + "-drop" + u, u === 1 ? "plum" : "violet", [edge, shift(edge, 0, -fall)])
        }
      }
    }
    return t.parts
  },
})
export default tree

export function plant(id: string, seed: number, translate: Point, height: number, width: number, kind: number) {
  return place(id, tree, { seed, transform: { translate }, params: { height, width, kind } })
}
