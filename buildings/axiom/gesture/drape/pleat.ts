import type { Leaf, Node } from "astra-canvas"
import { curve, mix, sat, surface, xyz, type UVH } from "../form.ts"

export type Rail = UVH[]
// 每条色带给出在褶皱始端与末端的横向终点。0–8 是网点浓度，也可用纯色。
export type Band = [number | string, number, number?]

function point(u: number, v: number, h: number) {
  // 衣袖向里退到肩胛后面。最里层与背景之间仍留十格空气。
  const turn = sat((u - 479) / 26)
  return xyz(u, v, Math.max(-47, Math.min(h, 35 - 26 * turn)))
}

const thread = (tone: number | string) => (typeof tone === "number" ? "tone" + tone : tone)

export function stitch(id: string, rail: Rail, tone: number | string, start = 0, end = 1, rise = 0.3): Leaf {
  const n = Math.max(2, Math.ceil((rail.length - 1) * (end - start) * 8))
  const points = Array.from({ length: n + 1 }, (_, i) => {
    const [u, v, h] = curve(rail, (rail.length - 1) * mix(start, end, i / n))
    return point(u, v, h + rise)
  })
  return { id, name: "顺褶滚边", fill: thread(tone), kind: "line", points }
}

export function pleat(id: string, name: string, a: Rail, b: Rail, bow: number, bands: Band[]): Node {
  const steps = 5 * Math.max(a.length - 1, b.length - 1)
  const children = bands.map(([tone, start, end = start], i) => {
    const [, p = 0, q = p] = bands[i - 1] ?? []
    const divisions = Math.max(1, Math.ceil(Math.max(end - q, start - p) * 5))
    return surface(id + "-" + i, name, thread(tone), steps, divisions, (s, t) => {
      const l = curve(a, s * (a.length - 1)),
        r = curve(b, s * (b.length - 1))
      const depth = s * s * (3 - 2 * s)
      const f = mix(mix(p, q, depth), mix(start, end, depth), t)
      const arch = Math.sin(Math.PI * f) * Math.sin(Math.PI * s)
      return point(mix(l[0], r[0], f), mix(l[1], r[1], f), mix(l[2], r[2], f) + bow * arch)
    })
  })
  return { id, name, kind: "group", children }
}
