import {
  Form,
  flow,
  clamp,
  abs,
  cos,
  contour,
  hypot,
  min,
  max,
  mix,
  sin,
  smooth,
  sq,
  tau,
  sample,
} from "../atelier.ts"
import { screen, tone } from "./enamel.ts"

// 一根束发或一段犄角给出脊线、左右半宽、厚度、横截面翘起量。
export type Spiral = readonly [u: number, v: number, h: number, r: number, d: number, tilt?: number]
export interface Band {
  t: number
  side: number
  height: number
  width: number
  edge: number
}
export type Wash = (b: Band, u: number, v: number, h: number) => string
export interface Cut {
  name?: string
  spans?: number
  sides?: number
  color?: string
  paint?: Wash
  flute?: number
}
export function sweep(g: Form, id: string, knots: readonly Spiral[], options: Cut = {}) {
  const f = flow(knots.map(([u, v, h, r, d, k = 0]) => [u, v, h, r, d, k]))
  const n = options.spans ?? (knots.length - 1) * 5
  const ribs = sample(n, (t) => {
    const [u, v, h, r, d, tilt] = f(t),
      a = f(t - 0.0003),
      b = f(t + 0.0003)
    const length = hypot(b[0] - a[0], b[1] - a[1]) || 1
    return {
      u,
      v,
      h,
      r: max(0.23, r),
      d: max(0.25, d),
      tilt,
      ux: (b[1] - a[1]) / length,
      uy: (a[0] - b[0]) / length,
    }
  })
  const halves = ribs.slice(1).map((b, i) => {
    const a = ribs[i],
      dx = b.u - a.u,
      dy = b.v - a.v
    return { dx, dy, inv: 1 / max(0.001, dx * dx + dy * dy) }
  })
  // 给每个 16 格的格区列出经过它的相邻截面，求曲面法向纹理时只反查这些截面。
  const cells = new Map<number, number[]>()
  for (let i = 0; i < n; i++) {
    const a = ribs[i],
      b = ribs[i + 1],
      e = max(a.r, b.r) + 2
    for (let u = Math.floor((min(a.u, b.u) - e) / 16); u <= Math.floor((max(a.u, b.u) + e) / 16); u++) {
      for (let v = Math.floor((min(a.v, b.v) - e) / 16); v <= Math.floor((max(a.v, b.v) + e) / 16); v++) {
        const key = u + v * 4096,
          list = cells.get(key)
        if (list) list.push(i)
        else cells.set(key, [i])
      }
    }
  }
  const brush = options.paint
  const mapped = brush
    ? g.ink(id, options.name || "弧面笔触", options.color || "milk", (x, y, h) => {
        const parts = cells.get((x >> 4) + (y >> 4) * 4096)
        if (!parts) return "key"
        let best = 1e18,
          k = 0,
          dt = 0
        for (const i of parts) {
          const a = ribs[i],
            seg = halves[i],
            u = x - a.u,
            v = y - a.v
          const t = clamp((u * seg.dx + v * seg.dy) * seg.inv),
            rd = sq(u - seg.dx * t) + sq(v - seg.dy * t)
          if (rd < best) {
            best = rd
            k = i
            dt = t
          }
        }
        const a = ribs[k],
          b = ribs[k + 1],
          w = mix(a.r, b.r, dt)
        const dx = x - mix(a.u, b.u, dt),
          dy = y - mix(a.v, b.v, dt)
        const l = dx * mix(a.ux, b.ux, dt) + dy * mix(a.uy, b.uy, dt)
        const z = mix(a.h, b.h, dt) + (l / w) * mix(a.tilt, b.tilt, dt)
        return brush(
          { t: (k + dt) / n, side: l / w, height: (h - z) / mix(a.d, b.d, dt), width: w, edge: w - abs(l) },
          x,
          y,
          h,
        )
      })
    : options.color || "cream"
  g.volume(
    id,
    mapped,
    n,
    options.sides ?? 22,
    (t, a) => {
      const r = ribs[Math.round(n * t)]
      const k = sin(a),
        s0 = k * r.r,
        wobble = options.flute ?? 0
      return [
        r.u + s0 * r.ux,
        r.v + s0 * r.uy,
        r.h + r.tilt * k + r.d * cos(a) * (1 + wobble * cos(5 * k * tau + t * 2)),
      ]
    },
    options.name,
  )
}

export type Layer = [v: number, u0: number, u1: number, h: number, thick: number, shear: number]
export function fall(g: Form, id: string, points: Layer[], wash: Wash, name: string, n = 44) {
  const a = points[0][0],
    b = points[points.length - 1][0],
    section = contour(points)
  const paint = g.ink(id, name, "cream", (x, y, h) => {
    const [l, r, c, d, e] = section(y)
    const w = max(0.18, (r - l) * 0.5),
      side = (x - l) / w - 1
    return wash(
      { t: clamp((y - a) / (b - a)), side, height: (h - c - e * side) / d, width: w, edge: min(x - l, r - x) },
      x,
      y,
      h,
    )
  })
  g.volume(
    id,
    paint,
    n,
    38,
    (t, theta) => {
      const v = mix(a, b, t),
        [l, r, h, d, e] = section(v),
        s = sin(theta)
      return [mix(l, r, (1 + s) / 2), v, h + d * cos(theta) + e * s]
    },
    name,
  )
}
interface Glint {
  base?: number
  dark?: number
  pattern?: number
  weight?: number
  highlight?: number
  weave?: number
  mirror?: number
}
export function silver({
  base = 15.75,
  dark = 7.5,
  pattern = 0,
  weight = 1.28,
  highlight = 2.12,
  weave = 0.24,
  mirror = 1,
}: Glint = {}): Wash {
  return ({ t, side, height, width, edge }, u, v) => {
    const s = side * mirror
    if (edge < min(width * 0.62, weight)) return "key"
    const shade = height < -0.11
    const w = sin(t * 5.8 + pattern * 0.7) * 0.29 + 0.12 * cos(t * 7 + pattern * 0.83)
    const n = s + 0.35 - w
    const ridge = cos((n * 8 + pattern) * 2.7 + t * 11)
    const wick = abs(n + 0.19) * width,
      thread = abs(n + 0.08) * width
    const cut1 = max(smooth(0.16, 0.36, t) * smooth(0.81, 0.66, t), smooth(0.84, 1, t))
    const band = 0.3 + 0.7 * sq(sin(t * 7 + pattern))
    let ink = base - 1.14 * sq(s) - max(0, s * 0.83) * 0.55
    if (shade) ink = dark + 0.8 * abs(s)
    if (!shade && t < 0.28) ink -= 2.45 * smooth(0.28, 0, t)
    if (!shade && abs(n) < 0.22) ink += 1.1 * band
    if (wick < 0.67 && width >= 5) ink += highlight
    if (thread < 0.49 && width >= 9 && cut1 > 0.35) ink -= 3.4 * cut1
    if (width > 12 && abs(s - 0.65 - w * 0.53) * width < 0.57) ink -= 2.3 * cut1
    if (height < 0.6 && height > -0.15) ink -= 3.8 * smooth(0.6, -0.15, height)
    if (edge < weight + 1.22) ink -= 3.7
    if (edge < weight * 1.6 + 0.18) ink = min(ink, dark + 3)
    if (height < 0.23 && width < 2.1) return "charcoal"
    if (width < 2.55) ink += 1.15
    if (!shade && ridge > 0.95 && abs(s) > 0.27 && width > 13 && t > 0.17) ink -= 1.18 * band
    if (screen(u + pattern * 0.34, v, weave, 5)) ink -= shade ? 2.1 : 1.16
    return tone(ink)
  }
}
