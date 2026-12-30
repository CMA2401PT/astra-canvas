import { defineBuilding, type Node } from "astra-canvas"
import { box, clamp, sit } from "../joinery.ts"
import { festival, timber } from "../materials.ts"
import lantern from "../lantern/scene.ts"

export default defineBuilding({
  name: "穿街灯 · 悬绳", namespace: "ram-fair-swags",
  palette: { ...timber, ...festival },
  params: { span: 16, rise: 4, kind: 1, gap: 0, step: 5, tone: 0 },
  normalize(p) {
    return {
      span: clamp(p.span, 6, 46), rise: clamp(p.rise, 1, 7), kind: clamp(p.kind, 0, 2),
      gap: clamp(p.gap, 0, 15), step: clamp(p.step, 4, 9), tone: +!!p.tone,
    }
  },
  build({ params }) {
    const { span, rise, kind, gap, step, tone } = params
    const h = (x: number) => Math.round(rise * ((x / span) ** 2 - 1))
    const parts: Node[] = []
    let start = -span
    for (let x = start + 1; x <= span + 1; x++) {
      if (x > span || h(x) !== h(start)) {
        parts.push(box("cord-" + start, "rope", [start, h(start), 0], [x - 1, h(start), 0]))
        if (x <= span) parts.push(box("tie-" + x, "foil", [x > 0 ? x - 1 : x, Math.max(h(x), h(start)), 0]))
        start = x
      }
    }
    for (let x = gap; x <= span - 2; x += step) {
      const shape = kind === 2 && (x - gap) % (2 * step) ? 1 : kind
      for (const pos of x ? [-x, x] : [0]) {
        parts.push(sit("red-" + pos, lantern, pos, h(x) - 1, 0, 0, { kind: shape, tone: +(shape === 1 && !!tone) }))
      }
    }
    return parts
  },
})
