import type { Point, Leaf } from "astra-canvas"

export const tau = Math.PI * 2
export const add = (a: Point, b: Point, scale = 1): Point => [
  a[0] + scale * b[0],
  a[1] + scale * b[1],
  a[2] + scale * b[2],
]
export const delta = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
export const dot = (a: Point, b: Point) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const cross = (a: Point, b: Point): Point => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
]
export const unit = (a: Point): Point => {
  const n = Math.hypot(...a)
  return [a[0] / n, a[1] / n, a[2] / n]
}
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const sat = (n: number) => Math.min(1, Math.max(0, n))
export const pulse = (x: number, c: number, w: number) => Math.exp(-(((x - c) / w) ** 2))
export const spow = (x: number, p: number) => Math.sign(x) * Math.abs(x) ** p
export type Surface = Extract<Leaf, { kind: "face" }>

export function curve<S extends readonly number[]>(nodes: S[], i: number): S {
  const k = Math.min(nodes.length - 2, Math.max(0, Math.floor(i)))
  const a = nodes[Math.max(0, k - 1)],
    b = nodes[k],
    c = nodes[k + 1],
    d = nodes[Math.min(nodes.length - 1, k + 2)]
  const t = sat(i - k),
    f = 1 - t
  return b.map(
    (q, j) =>
      q * (1 - t * t * (3 - 2 * t)) +
      c[j] * t * t * (3 - 2 * t) +
      0.5 * t * f * ((c[j] - a[j]) * f + (b[j] - d[j]) * t),
  ) as unknown as S
}

export function ribbon(
  id: string,
  fill: string,
  steps: number,
  sides: number,
  pointAt: (t: number, a: number) => Point,
  closed = false,
  cap = false,
): Surface {
  const points: Point[] = [],
    triangles: [number, number, number][] = []
  const n = closed ? sides : sides + 1
  for (let i = 0; i <= steps; i++) {
    for (let j = 0; j < n; j++) {
      points.push(pointAt(i / steps, j / sides))
      if (i < 1 || j === sides) continue
      const a = (i - 1) * n + j,
        b = (i - 1) * n + ((j + 1) % n)
      triangles.push([a, b, a + n], [b, b + n, a + n])
    }
  }
  if (cap) {
    for (const row of [0, steps * n]) {
      const center = points.reduce<Point>((v, p, i) => (i >= row && i < row + n ? add(v, p, 1 / n) : v), [0, 0, 0])
      const c = points.push(center) - 1
      for (let j = 0; j < n; j++) {
        const a = row + j,
          b = row + ((j + 1) % n)
        triangles.push(row ? [a, b, c] : [b, a, c])
      }
    }
  }
  return { kind: "face", id, fill, points, triangles }
}

export type Bone = [x: number, y: number, z: number, r: number, d: number]

// 沿骨轴取一组正交基。U 近似横跨指面，V 朝向指背。
export function base(center: Point, tangent: Point, hint: Point) {
  const T = unit(tangent)
  const V = unit(cross(hint, T)),
    U = cross(T, V)
  const p = (s: number, v: number, d = 0) => add(add(add(center, U, s), V, v), T, d)
  return { center, T, V, U, p }
}

export function frame(path: Bone[], hint: Point, t: number) {
  const [x, y, z, w, d] = curve(path, t)
  const [x0, y0, z0] = curve(path, t - 0.24),
    [x1, y1, z1] = curve(path, t + 0.24)
  const f = base([x, y, z], [x1 - x0, y1 - y0, z1 - z0], hint)
  function round(a: number, bump = 0, exp = 1) {
    return f.p((w + bump) * spow(Math.cos(a), exp), (d + bump) * spow(Math.sin(a), exp))
  }
  return { ...f, w, d, round }
}

export const path = (steps: number, pointAt: (s: number) => Point) =>
  Array.from({ length: steps + 1 }, (_, i) => pointAt(i / steps))
export const cord = (id: string, fill: string, points: Point[], radius = 0): Leaf => ({
  kind: "line",
  id,
  fill,
  points,
  radius,
})
export const dotAt = (id: string, fill: string, center: Point, radius = 0.92): Leaf => ({
  kind: "point",
  id,
  fill,
  center,
  radius,
})
