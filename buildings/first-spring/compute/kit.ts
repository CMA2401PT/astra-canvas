import type { Node, Point } from "astra-canvas"

export type Plan = readonly [number, number]
type Params = Record<string, number>
const hypot = Math.hypot

/** Convex profile with a fixed number of stations on each rounded corner.
 * Use matching insets for the slab edge, reveal, glazing and planted rim. */
export function contour(poly: Plan[], radii: number[], inset = 0, steps = 5) {
  const n = poly.length
  const turn = Math.sign(
    poly.reduce((s, [x, z], i) => {
      const [a, b] = poly[(i + 1) % n]
      return s + x * b - z * a
    }, 0),
  )
  const norm = poly.map(([x, z], i) => {
    const [a, b] = poly[(i + 1) % n]
    const k = turn / hypot(b - z, a - x)
    return [(z - b) * k, (a - x) * k] as Plan
  })
  const pivots = poly.map(([x, z], i) => {
    const [u, v] = norm[(i + n - 1) % n],
      [s, t] = norm[i]
    const f = inset / (1 + u * s + v * t)
    return [x + (s + u) * f, z + (v + t) * f] as Plan
  })
  const out: Plan[] = []
  for (let i = 0; i < n; i++) {
    const [x, z] = pivots[i]
    const r = Math.max(0.65, radii[i] - 0.75 * inset)
    function along([a, b]: Plan) {
      const f = Math.min(0.48, r / hypot(a - x, b - z))
      return [(a - x) * f, (b - z) * f]
    }
    const [u, v] = along(pivots[(i + n - 1) % n])
    const [s, t] = along(pivots[(i + 1) % n])
    for (let j = 0; j <= steps; j++) {
      const p = (j / steps) ** 2,
        q = (1 - j / steps) ** 2
      out.push([x + u * q + s * p, z + v * q + t * p])
    }
  }
  return out
}

export const horizontal = (p: Plan[], y: number): Point[] => p.map(([x, z]) => [x, y, z])
export const vertical = (p: Plan[], z: number): Point[] => p.map(([x, y]) => [x, y, z])

/** Every part receives a semantic local address, independent of insertion order. */
export class Assembly {
  nodes: Node[] = []
  id: string
  constructor(id: string) {
    this.id = id
  }
  group(name: string): Node {
    return { kind: "group", id: this.id, name, children: this.nodes }
  }
  box(id: string, fill: string, x: number, y: number, z: number, a: number, b: number, c: number, params?: Params) {
    if (a <= x || b <= y || c <= z) throw new Error(this.id + "-" + id + " 尺寸无效")
    this.nodes.push({
      kind: "box",
      id: this.id + "-" + id,
      fill,
      center: [(x + a) / 2, (y + b) / 2, (z + c) / 2],
      size: [a - x, b - y, c - z],
      params,
    })
  }
  line(id: string, fill: string, points: Point[], radius = 0, params?: Params) {
    this.nodes.push({ kind: "line", id: this.id + "-" + id, points, radius, fill, params })
  }
  disk(
    id: string,
    fill: string,
    x: number,
    y: number,
    z: number,
    radius: number,
    h: number,
    topRadius?: number,
    params?: Params,
  ) {
    this.nodes.push({
      kind: "cylinder",
      id: this.id + "-" + id,
      fill,
      center: [x, y + h / 2, z],
      radius,
      height: h,
      topRadius,
      params,
    })
  }
  ball(id: string, fill: string, center: Point, radii: Point, params?: Params) {
    this.nodes.push({ kind: "ellipsoid", id: this.id + "-" + id, fill, center, radii, params })
  }
  panel(id: string, fill: string, points: Point[], params?: Params) {
    this.nodes.push({ kind: "face", id: this.id + "-" + id, points, fill, params })
  }
  sleeve(id: string, fill: string, a: Point[], b: Point[], params?: Params, closed = true) {
    const n = a.length
    const triangles: [number, number, number][] = []
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const j = (i + 1) % n
      triangles.push([i, j, i + n], [j, j + n, i + n])
    }
    this.nodes.push({ kind: "face", id: this.id + "-" + id, points: [...a, ...b], triangles, fill, params })
  }
}
