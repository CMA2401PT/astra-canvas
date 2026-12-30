import { defineBuilding, type Node, type Point } from "astra-canvas"
import { gilding, oval, stroke, view } from "../style.ts"

// 托住奔蹄的一段向内略收，两只后足上的金环不与月轮相接。
function drift(t: number) {
  return t >= 0 ? 0 : 34 * t * t * (1 - t * t)
}
export default defineBuilding({
  name: "流金 · 望舒",
  namespace: "ram-ascendant-moon",
  environment: "ink",
  params: { rise: 36, depth: -12, radius: 87, shift: 4 },
  palette: gilding,
  fills: {
    aureole: {
      name: "金轮镶珠",
      preview: "gilt",
      apply({ local: [x, y], distance, params: { radius, shift } }) {
        const u = x - shift - (x < shift ? drift(y / 81) : 0)
        const angle = Math.atan2(y / 81, u / radius)
        const t = (angle * 24) / Math.PI
        const r = Math.hypot(u / radius, y / 81) * 81
        const by = Math.abs(t - Math.round(t))
        if (Math.abs(r - 81) > 1.38) return by < 0.13 ? "amber" : "gilt"
        if (by < 0.08) return "gilt"
        if (Math.abs(r - 81) < 0.83 && distance > 0.85) return by < 0.38 ? "blaze" : "amber"
        return "amber"
      },
    },
  },
  build({ params: { rise, depth, radius, shift } }) {
    const at = (a: number): Point => [
      shift + radius * Math.cos(a) + (Math.cos(a) < 0 ? drift(Math.sin(a)) : 0),
      81 * Math.sin(a),
      depth + rise * Math.sin(a),
    ]
    const pts = Array.from({ length: 121 }, (_, i) => at((Math.PI * i) / 60))
    const nodes: Node[] = [{ ...stroke("wheel", "aureole", pts, 1.96), params: { radius, shift } }]
    for (let i = 0; i < 24; i++) {
      const p = at((i * Math.PI) / 12)
      nodes.push(oval("socket-" + i, "gilt", p, [2.58, 2.58, 2.2]), oval("pearl-" + i, "blaze", p, [1.59, 1.59, 2.86]))
    }
    return nodes
  },
  cameras: [
    view("moon", "辉光", [0, 0, 400], [0, 0, 0], 186),
    view("pavement", "人间", [0, -134, 200], [0, 0, 0], undefined, 44),
  ],
})
