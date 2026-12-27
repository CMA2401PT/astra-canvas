import type { Camera, Part, Fills, Point, Material, Palette, Sample, Building } from "astra-canvas"

// 矢量草图坐标 (u, v) 以左上为零，h 是朝观众一侧的出挑量。
// 装配中一格即一单位。所有 part 的点均处于各自建筑的局部空间，因此整件仍可旋转或平移。
export type Q = readonly [u: number, v: number, h: number]
export type UV = readonly [number, number]
export type Path = (t: number) => Q
export type Shader = (u: number, v: number, h: number, s: Sample) => string | undefined
export const { sin, cos, pow, hypot, PI, abs, min, max, sqrt, round, atan2, floor, exp } = Math
export const tau = 2 * PI
export const rad = PI / 180
export const clamp = (a: number, lo = 0, hi = 1) => max(lo, min(hi, a))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export function smooth(a: number, b: number, x: number) {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
export const sq = (x: number) => x * x
export const bell = (x: number, center: number, w: number) => exp(-sq((x - center) / w))
export const point = ([u, v, h]: Q): Point => [u - 836, h, v - 480]
export const qAdd = (a: Q, b: Q, k = 1): Q => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]
export const qMix = (a: Q, b: Q, k: number): Q => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)]
export const at = (a: number, i: number) => ((i % a) + a) % a
export const sample = <T>(n: number, f: (t: number) => T) => Array.from({ length: n + 1 }, (_, k) => f(k / n))
export const group = (id: string, name: string, children: Part[]): Part => ({ id, name, kind: "group", children })
export function ortho(
  id: string,
  name: string,
  u: number,
  v: number,
  span: number,
  w: number,
  rect: Camera["rect"] = [0, 0, 1, 1],
): Camera {
  return {
    id,
    name,
    eye: point([u, v + 0.0001, span + 700]),
    target: point([u, v, 90]),
    fov: 43,
    ortho: span,
    fitAspect: w / span,
    rect,
  }
}
export function lens(
  id: string,
  name: string,
  o: Q,
  d: Q,
  fov: number,
  rect: Camera["rect"] = [0, 0, 1, 1],
): Camera {
  return { id, name, eye: point(o), target: point(d), fov, rect }
}
export const metal = (name: string, color: string, glow = 0, texture = 0.08): Material => ({
  name,
  color,
  pattern: "metal",
  texture,
  ...(glow > 0 ? { glow } : {}),
})
export const matte = (name: string, color: string, texture = 0.04, glow = 0): Material => ({
  name,
  color,
  texture,
  ...(glow > 0 ? { glow } : {}),
})

// 非均匀控制截面使用区间内保形三次插值，避免发尖或下颌出现超调。
export function contour(keys: readonly (readonly number[])[]) {
  function slope(a: number, b: number, j: number) {
    return (keys[b][j] - keys[a][j]) / (keys[b][0] - keys[a][0])
  }
  const m = keys.map((q, k) =>
    q.map((_, j) => {
      if (!k) return slope(0, 1, j)
      if (k === keys.length - 1) return slope(k - 1, k, j)
      const a = slope(k - 1, k, j),
        b = slope(k, k + 1, j)
      if (a * b <= 0) return 0
      const r = keys[k][0] - keys[k - 1][0],
        s = keys[k + 1][0] - keys[k][0]
      return (3 * (r + s)) / ((2 * s + r) / a + (s + 2 * r) / b)
    }),
  )
  return (x: number) => {
    let a = 0,
      b = keys.length - 1
    while (b > a + 1) {
      const i = (a + b) >> 1
      if (keys[i][0] > x) b = i
      else a = i
    }
    const h = keys[b][0] - keys[a][0],
      t = clamp((x - keys[a][0]) / h),
      s = 1 - t
    return keys[a].slice(1).map((v, i) => {
      const j = i + 1
      return (
        v * s * s * (1 + 2 * t) + keys[b][j] * t * t * (1 + 2 * s) + h * (m[a][j] * s * s * t - m[b][j] * t * t * s)
      )
    })
  }
}
// 等参数的 Catmull–Rom 让三维带状曲线经过每个造型控制点。
export function flow(keys: readonly (readonly number[])[], closed = false) {
  const n = keys.length
  function knot(k: number) {
    return keys[closed ? at(n, k) : clamp(k, 0, n - 1)]
  }
  return (t: number) => {
    const f = (closed ? n : n - 1) * clamp(t)
    const k = floor(f),
      r = f - k
    const a = knot(k - 1),
      b = knot(k),
      c = knot(k + 1),
      d = knot(k + 2)
    return b.map(
      (v, i) =>
        v + r * 0.5 * (c[i] - a[i] + r * (2 * a[i] - 5 * v + 4 * c[i] - d[i] + r * (3 * (v - c[i]) + d[i] - a[i]))),
    )
  }
}
export function curve(keys: readonly Q[], closed = false): Path {
  const f = flow(keys, closed)
  return (t) => {
    const a = f(t)
    return [a[0], a[1], a[2]]
  }
}

// 每一条单独的网面有自己的编辑器 ID。首尾封口用面片，内部留空，保留雕塑外轮廓。
// 封闭曲面沿对角线最多占约 1.73 格厚。限制到法向 1.06 格，
// 让细曲面在轴向仍然连续，窄缝中的凹槽也能保留。
export class Form {
  parts: Part[] = []
  fills: Fills = {}
  ink(id: string, name: string, preview: string, shader: Shader) {
    const key = "paint-" + id
    if (this.fills[key]) throw Error("重复画笔 " + key)
    this.fills[key] = {
      name,
      preview,
      apply(s) {
        if (s.part.kind === "face" && s.distance > 0.53) return
        const [x, y, z] = s.local
        return shader(x + 836, z + 480, y, s)
      },
    }
    return key
  }
  join(id: string, name: string, f: Form) {
    this.parts.push(group(id, name, f.parts))
    for (const [k, v] of Object.entries(f.fills)) {
      if (this.fills[k] && this.fills[k] !== v) throw Error("重复的局部画笔 " + k)
      this.fills[k] = v
    }
  }
  bar(id: string, fill: string, a: Q, b: Q) {
    this.parts.push({
      id,
      fill,
      kind: "box",
      center: point(qMix(a, b, 0.5)),
      size: [abs(a[0] - b[0]), abs(a[2] - b[2]), abs(a[1] - b[1])],
    })
  }
  ball(id: string, fill: string, q: Q, r: Q) {
    this.parts.push({ id, fill, kind: "ellipsoid", center: point(q), radii: [r[0], r[2], r[1]] })
  }
  wire(id: string, fill: string, ps: readonly Q[], r = 0, name?: string) {
    this.parts.push({
      id,
      name,
      fill,
      kind: "line",
      points: ps.map(point),
      ...(r > 0 ? { radius: r, sampling: r < 0.9 ? "touch" : "center" } : {}),
    })
  }
  trace(id: string, fill: string, ps: readonly Q[], r = 0, name?: string) {
    this.wire(id, fill, sample(ps.length * 4, curve(ps)), r, name)
  }
  skin(
    id: string,
    fill: string,
    n: number,
    m: number,
    fn: (t: number, w: number) => Q,
    options: { loop?: boolean; caps?: boolean; name?: string } = {},
  ) {
    const w = m + (options.loop ? 0 : 1),
      points: Point[] = [],
      triangles: [number, number, number][] = []
    for (let j = 0; j <= n; j++) for (let i = 0; i < w; i++) points.push(point(fn(j / n, i / m)))
    for (let j = 0; j < n; j++)
      for (let i = 0; i < m; i++) {
        const a = j * w + i,
          b = j * w + ((i + 1) % w)
        triangles.push([a, b, b + w], [b + w, a + w, a])
      }
    if (options.caps && options.loop) {
      for (const start of [0, n * w])
        for (let i = 1; i < w - 1; i++) {
          if (start === 0) triangles.push([0, i + 1, i])
          else triangles.push([start, start + i, start + i + 1])
        }
    }
    this.parts.push({
      kind: "face",
      id,
      fill,
      points,
      triangles: triangles.filter(([a, b, c]) => {
        const x = points[a],
          y = points[b],
          z = points[c]
        const h = y[0] - x[0],
          i = y[1] - x[1],
          j = y[2] - x[2],
          p = z[0] - x[0],
          q = z[1] - x[1],
          r = z[2] - x[2]
        return sq(i * r - j * q) + sq(j * p - h * r) + sq(h * q - i * p) > 1e-16
      }),
      name: options.name,
    })
  }
  volume(id: string, fill: string, n: number, m: number, fn: (t: number, a: number) => Q, name?: string) {
    this.skin(id, fill, n, m, (t, w) => fn(t, tau * w), { loop: true, caps: true, name })
  }
}
export function sculpture(
  namespace: string,
  name: string,
  form: Form,
  palette: Palette,
  cameras: Camera[],
): Building {
  return {
    name,
    namespace,
    seed: 1815,
    palette,
    fills: form.fills,
    cameras,
    build() {
      return form.parts
    },
  }
}
