import type { Leaf, Node, Point, Transform } from "astra-canvas"

export const center: Point = [-100, 150, 472]
export const world = ([x, y, z]: Point): Point => [x + center[0], y + center[1], z + center[2]]
export const blend = (a: Point, b: Point, t: number): Point => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
]

export function part(id: string, name: string, children: Node[], transform?: Transform): Node {
  return { kind: "group", id, name, children, ...(transform && { transform }) }
}

export function face(id: string, fill: string, ...points: Point[]): Leaf {
  return { id, kind: "face", fill, points }
}

export function stitch(id: string, fill: string, points: Point[], radius = 0): Leaf {
  return { id, kind: "line", fill, points, radius }
}

export function gem(id: string, fill: string, center: Point, radius = 0): Leaf {
  return { id, kind: "point", fill, center, radius }
}

export function sheet(id: string, fill: string, m: number, n: number, fn: (u: number, v: number) => Point): Leaf {
  const points: Point[] = [],
    triangles: [number, number, number][] = []
  for (let i = 0; i <= m; i++) {
    for (let j = 0; j <= n; j++) {
      points.push(fn(i / m, j / n))
      if (i === 0 || j === 0) continue
      const a = points.length - 1,
        b = a - n - 1
      triangles.push([a - 1, a, b], [b, b - 1, a - 1])
    }
  }
  return { id, kind: "face", fill, points, triangles }
}
