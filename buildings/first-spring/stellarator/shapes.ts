import type { Group, Leaf, Part, Point, Transform } from "astra-canvas"

export const PI = Math.PI,
  TAU = 2 * PI
export const sin = Math.sin,
  cos = Math.cos
export const polar = (angle: number, r: number, y: number, tangent = 0): Point => [
  r * sin(angle) + tangent * cos(angle),
  y,
  r * cos(angle) - tangent * sin(angle),
]
export const arc = (i: number, n: number) => (TAU * i) / n
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const plus = (p: Point, q: Point, k = 1): Point => [p[0] + k * q[0], p[1] + k * q[1], p[2] + k * q[2]]
export const normal = (p: Point): Point => {
  const n = Math.hypot(...p)
  return [p[0] / n, p[1] / n, p[2] / n]
}
export const cross = (p: Point, q: Point): Point => [
  p[1] * q[2] - p[2] * q[1],
  p[2] * q[0] - p[0] * q[2],
  p[0] * q[1] - p[1] * q[0],
]
export function samples(n: number, at: (t: number) => Point): Point[] {
  return Array.from({ length: n + 1 }, (_, i) => at(i / n))
}

// 只铺曲面的外壳。薄面采样逐三角形裁剪，环心和线圈之间的空气不占预算。
export function skin(n: number, m: number, at: (u: number, v: number) => Point) {
  const points: Point[] = [],
    triangles: [number, number, number][] = []
  for (let i = 0; i <= n; i++) {
    for (let j = 0; j <= m; j++) {
      const k = points.push(at(i / n, j / m)) - 1
      if (i && j) triangles.push([k - m - 2, k - 1, k], [k - m - 2, k, k - m - 1])
    }
  }
  return { kind: "face" as const, points, triangles }
}

// 在分组之前补全局部门牌，便于在大地图中按功能查询单个部件。
export class Assembly {
  id: string
  node: Group
  children: Part[]
  constructor(id: string, name: string, transform?: Transform) {
    this.id = id
    this.children = []
    this.node = { id, name, kind: "group", transform, children: this.children }
  }
  group(key: string, name: string, transform?: Transform) {
    const group = new Assembly(this.id + "-" + key, name, transform)
    this.children.push(group.node)
    return group
  }
  add(part: Leaf) {
    part.id = this.id + "-" + part.id
    this.children.push(part)
    return part
  }
  line(id: string, fill: string, points: Point[], radius = 0) {
    return this.add({ id, kind: "line", fill, points, radius })
  }
  skin(id: string, fill: string, n: number, m: number, at: (u: number, v: number) => Point) {
    return this.add({ id, fill, ...skin(n, m, at) })
  }
  box(id: string, fill: string, center: Point, size: Point) {
    return this.add({ id, kind: "box", fill, center, size })
  }
  disc(id: string, fill: string, x: number, z: number, y0: number, y1: number, r: number, r1 = r) {
    return this.add({
      id,
      kind: "cylinder",
      fill,
      center: [x, (y0 + y1) / 2, z],
      height: y1 - y0,
      radius: r,
      topRadius: r1,
    })
  }
  oval(id: string, fill: string, center: Point, radii: Point) {
    return this.add({ id, kind: "ellipsoid", fill, center, radii })
  }
  arc(id: string, fill: string, r: number, y: number, radius: number, a0 = 0, a1 = TAU) {
    const steps = Math.max(6, Math.ceil((a1 - a0) * Math.sqrt(r)))
    return this.line(
      id,
      fill,
      samples(steps, (t) => polar(lerp(a0, a1, t), r, y)),
      radius,
    )
  }
}
