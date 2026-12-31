import type { Fill, Material, Point } from "astra-canvas"
import { clamp, Joinery, offset, pigment, seq, swatch, tau } from "../craft.ts"

const { chalk, stone, ash, heart, lacquer, bronze, gold, flame, ink, azure } = pigment
export const colors = {
  chalk, stone, ash, heart, lacquer, bronze, gold, flame, ink, azure,
  snow: swatch("银发 · 晨光", "#fff0d5", .08, "grain", .14),
  moon: swatch("银发 · 月白", "#dfd9df", .09, "grain"),
  silver: swatch("银发 · 薄云", "#bbbaca", .09, "grain"),
  pearl: swatch("银发 · 暗面", "#898ca9", .12, "grain"),
  shadow: swatch("银发 · 深处", "#535373", .12, "grain"),
  clay: swatch("陶肤", "#edac82", .04),
  blush: swatch("颊上", "#cd8062", .04),
  shell: swatch("瓷面", "#ffcf9e", .05),
  bisque: swatch("瓷手", "#ffe5bb", .06, "metal"),
  tea: swatch("暗棕", "#492530", .01),
  rose: swatch("胭脂", "#b34c43", .04),
  iris: swatch("海蓝", "#1d697c", .04),
  steel: swatch("月蓝金属", "#5f596b", .17, "metal"),
  onyx: swatch("深蓝皮革", "#191a2b", .16, "grain"),
  cordovan: swatch("小牛皮", "#49343b", .25, "grain"),
  indigo: swatch("大衣 · 深靛", "#192039", .24, "grain"),
  navy: swatch("大衣 · 群青", "#26375b", .21, "grain"),
  tide: swatch("大衣 · 藏青亮面", "#324e79", .19, "grain"),
  lining: swatch("大衣 · 里衬", "#101932", .16, "grain"),
  silk: swatch("围巾 · 朱砂", "#e33424", .17, "grain", .09),
  scarlet: swatch("围巾 · 亮边", "#ff6841", .17, "grain", .11),
  wine: swatch("围巾 · 翻褶", "#9c1d2d", .19, "grain"),
  braid: swatch("盘金线", "#ffc37b", .16, "metal", .12),
  thread: swatch("旧金线", "#be844b", .15, "metal"),
} satisfies Record<string, Material>
export type Dye = keyof typeof colors

// 瓷片接缝和金线常常细于一格。保留连续的原型，体素只染线穿过的格心。
// 球头用椭球本身校验；在极细的线上，可以单独设定格心离轴的容差。
function finish(key: Dye): Fill {
  return {
    name: "细工 · " + colors[key].name, preview: key,
    apply({ part, local, params, distance }) {
      if (part.kind === "ellipsoid") {
        if (part.radii.reduce((d, r, i) => d + ((local[i] - part.center[i]) / r) ** 2, 0) <= 1) return key
      } else if (part.kind === "line" && distance < (params.reach ?? part.radius ?? 0)) return key
    }
  }
}
export const stitches = Object.fromEntries((Object.keys(colors) as Dye[]).map(d => ["stitch-" + d, finish(d)]))
export function bead(g: Joinery, id: string, key: Dye, center: Point, radii: Point) {
  g.add({ id, kind: "ellipsoid", center, radii, fill: "stitch-" + key, sampling: "touch" })
}
export function thread(g: Joinery, id: string, key: Dye, points: Point[], radius: number, reach = radius) {
  g.add({ id, kind: "line", points, radius, fill: "stitch-" + key, sampling: "touch", params: { reach: (key === "braid" || key === "thread") && reach < .27 ? reach * .17 : reach } })
}
export const mul = ([x, y, z]: Point, v: number): Point => [x * v, y * v, z * v]
const unit = (p: Point) => mul(p, 1 / Math.max(1e-8, Math.hypot(...p)))
const cross = ([x, y, z]: Point, [i, j, k]: Point): Point => [y * k - z * j, z * i - x * k, x * j - y * i]

// 对称相邻割线会让极短的接头过冲。把每侧切线限制在该段长度的 1.5 倍。
export function spline<T extends readonly number[]>(knots: readonly T[], t: number): number[] {
  const v = clamp(t) * (knots.length - 1)
  const i = Math.min(Math.floor(v), knots.length - 2), u = v - i
  const a = knots[Math.max(0, i - 1)], b = knots[i], c = knots[i + 1], d = knots[Math.min(i + 2, knots.length - 1)]
  return b.map((x, k) => {
    const y = c[k], span = Math.abs(y - x) * 1.5
    const l = clamp((y - a[k]) / 2, -span, span), r = clamp((d[k] - x) / 2, -span, span)
    return x + u * (l + u * ((3 - 2 * u) * (y - x) + (u - 2) * l + (u - 1) * r))
  })
}
// 风中的缎带和发束按弦长的平方根分配切线；急弯处两侧仍有同一条切线。
export function cord(knots: readonly Knot[], t: number) {
  const value = clamp(t) * (knots.length - 1)
  const i = Math.min(Math.floor(value), knots.length - 2), u = value - i
  const a = knots[i - 1], b = knots[i], c = knots[i + 1], d = knots[i + 2]
  const dt = (p: Knot, q: Knot) => Math.sqrt(Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]))
  const span = dt(b, c), left = a && dt(a, b), right = d && dt(c, d)
  const at = spline(knots, t)
  for (let j = 0; j < 3; j++) {
    const delta = c[j] - b[j]
    const l = left ? ((b[j] - a[j]) * span ** 2 / left + delta * left) / (left + span) : delta
    const r = right ? ((d[j] - c[j]) * span ** 2 / right + delta * right) / (right + span) : delta
    at[j] = b[j] + u * (l + u * ((3 - 2 * u) * delta + (u - 2) * l + (u - 1) * r))
  }
  return at
}

export type Section = (t: number, angle: number) => Point

// 同一函数同时裁出布面、缝线和衣缘。环的逆时针顺序从行进方向看。
export function weave(g: Joinery, id: string, dye: Dye, ranges: number, sides: number, at: Section) {
  const points: Point[] = [], triangles: [number, number, number][] = []
  for (let i = 0; i <= ranges; ++i) {
    for (let j = 0; j < sides; ++j) {
      const a = i * sides + j, b = i * sides + (j + 1) % sides
      points.push(at(i / ranges, tau * j / sides))
      if (i < ranges) triangles.push([a, a + sides, b], [b, a + sides, b + sides])
    }
  }
  for (const end of [0, ranges * sides]) {
    const k = points.length
    points.push(mul(points.slice(end, end + sides).reduce(offset), 1 / sides))
    for (let j = 0; j < sides; ++j) {
      const a = end + j, b = end + (j + 1) % sides
      triangles.push(end ? [k, b, a] : [k, a, b])
    }
  }
  g.add({ id, fill: dye, kind: "face", points, triangles, solid: true })
  return at
}
export type Knot = readonly [number, number, number, number, number]
export function sweep(
  g: Joinery, id: string, dye: Dye, knots: readonly Knot[],
  { ref = [0, 0, 1] as Point, detail = 4, sides = 18, ripple = 0, twist = 0 } = {},
) {
  const at = (t: number, a: number): Point => {
    const [x, y, z, w, r] = cord(knots, t)
    const p = cord(knots, t - .002), q = cord(knots, t + .002)
    const dir = unit([q[0] - p[0], q[1] - p[1], q[2] - p[2]])
    const m = unit(cross(dir, ref)), n = cross(m, dir)
    const f = 1 + ripple * (Math.sin(5 * a + 12 * t) + .6 * Math.cos(7 * a - 9 * t))
    const angle = twist * Math.sin(2.1 * tau * t), c = Math.cos(angle), s = Math.sin(angle)
    const u = w * f * Math.cos(a), v = r * f * Math.sin(a)
    return offset([x, y, z], offset(mul(m, u * c - v * s), mul(n, u * s + v * c)))
  }
  return weave(g, id, dye, (knots.length - 1) * detail, sides, at)
}
export const rim = (at: Section, t: number, n = 16) => seq(n, u => at(t, tau * u))
export const seam = (at: Section, a: number, n = 14) => seq(n, t => at(t, a))
