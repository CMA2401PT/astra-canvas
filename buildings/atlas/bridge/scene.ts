import { defineBuilding, type Node, type Fills } from "astra-canvas"
import { box } from "../shapes.ts"

const fills: Fills = {
  deck: {
    name: "钢桁架桥面",
    preview: "iron",
    apply({ local: [x, y, z], params: p }) {
      const d = Math.min(z, p.span - z),
        h = 1 + Math.min(6, Math.floor(d / 8))
      const outer = Math.abs(x) > 3.8
      if (y < h - 2 || y > h + 2) return
      if (y < h) return outer ? "rust" : "iron"
      if (outer) return "rust"
      if (y > h + 1) return
      return Math.abs(x) < 1 && z % 10 < 6 ? "stripe" : "iron"
    },
  },
}
export default defineBuilding({
  name: "南岬悬索桥",
  params: { span: 376 },
  normalize: ({ span }) => ({ span: Math.max(120, span) }),
  palette: {
    rust: { name: "耐候桥钢", color: "#773c3b", pattern: "metal" },
    iron: { name: "铸铁", color: "#33343c", pattern: "metal" },
    stripe: { name: "白线", color: "#d6bfad" },
    cap: { name: "航标", color: "#ff7658", glow: 0.7 },
  },
  fills,
  build({ params: p }) {
    const span = p.span,
      height = Math.round(span * 0.091) + 8
    const piers = [span * 0.23, span * 0.77]
    const parts: Node[] = [box("span", [0, 5, span / 2], [10, 10, span], "deck", { span })]
    for (const [i, z] of piers.entries()) {
      parts.push(box("foot-" + i, [0, 3, z], [15, 6, 8], "iron"))
      for (const side of [-1, 1]) {
        const a = "pier-" + i + "-" + side
        parts.push(
          box(a, [side * 6, height / 2, z], [2, height, 4], "rust"),
          box(a + "-light", [side * 6, height + 0.5, z], [2, 1, 2], "cap"),
        )
      }
      for (const j of [0, 1])
        parts.push(box("lintel-" + i + "-" + j, [0, height - 2 - j * 7, z], [12, 2, 3], "rust"))
    }
    for (const side of [-1, 1]) {
      const line: [number, number, number][] = []
      const n = Math.round(span / 8)
      for (let i = 0; i <= n; i++) {
        const z = (span * i) / n,
          t = Math.abs(z - span / 2) / span
        const y = t > 0.27 ? height - ((height - 3) * (t - 0.27)) / 0.23 : 11 + (height - 11) * (t / 0.27) ** 2
        line.push([5.5 * side, y, z])
        if (y > 9)
          parts.push(box("cable-" + side + "-" + i, [5.5 * side, (7 + y) / 2, z], [1.42, y - 7, 1.45], "iron"))
      }
      parts.push({ kind: "line", id: "cord-" + side, points: line, radius: 0.94, fill: "rust" })
    }
    return parts
  },
})
