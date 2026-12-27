import type { Camera, Leaf, Point } from "astra-canvas"

// 两侧共用腕心作局部原点。放样用 (横向、纵向、朝向观者的高度) 排列截面。
export type UVH = readonly [number, number, number]
export const xyz = (u: number, v: number, h: number): Point => [u - 418, h, v - 350]
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const sat = (x: number) => Math.min(1, Math.max(0, x))

export function curve<T extends readonly number[]>(keys: T[], at: number, loop = false): T {
  const n = keys.length
  const index = (i: number) => (loop ? ((i % n) + n) % n : Math.min(n - 1, Math.max(0, i)))
  const k = Math.floor(at)
  const a = keys[index(k - 1)],
    b = keys[index(k)],
    c = keys[index(k + 1)],
    d = keys[index(k + 2)]
  const t = at - k,
    s = 1 - t
  return b.map(
    (q, i) => q + (c[i] - q) * t * t * (3 - 2 * t) + 0.5 * s * t * ((c[i] - a[i]) * s - (d[i] - q) * t),
  ) as unknown as T
}

export function surface(
  id: string,
  name: string,
  fill: string,
  length: number,
  width: number,
  vertex: (along: number, across: number) => Point,
  circular = false,
): Extract<Leaf, { kind: "face" }> {
  const points: Point[] = [],
    triangles: [number, number, number][] = []
  const row = circular ? width : width + 1
  for (let i = 0; i <= length; i++) {
    for (let j = 0; j < row; j++) {
      points.push(vertex(i / length, j / width))
      if (i === 0 || j >= width) continue
      const a = (i - 1) * row + j,
        b = (i - 1) * row + ((j + 1) % row)
      triangles.push([a, a + row, b], [a + row, b + row, b])
    }
  }
  return { kind: "face", id, name, fill, points, triangles }
}

export function top(
  id: string,
  name: string,
  target: Point,
  ortho: number,
  fitAspect: number,
  rect: Camera["rect"],
): Camera {
  const [x, y, z] = target
  return { id, name, target, eye: [x, y + 2000, z + 0.001], ortho, fitAspect, fov: 35, rect }
}
