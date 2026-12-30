import type { Node, Point } from "astra-canvas"

// 用格号而非格心排木料。box 的两端都属于构件，梁线穿过格心。
export function box(id: string, fill: string, a: Point, b: Point = a, params?: Record<string, number>): Node {
  const [u, v, w] = a
  const [x, y, z] = b
  return {
    kind: "box",
    id,
    fill,
    params,
    center: [(u + x + 1) / 2, (v + y + 1) / 2, (w + z + 1) / 2],
    size: [1 + Math.abs(x - u), 1 + Math.abs(y - v), 1 + Math.abs(z - w)],
  }
}

export function beam(id: string, fill: string, points: Point[], radius = 0): Node {
  return {
    kind: "line",
    id,
    fill,
    radius,
    points: points.map(([x, y, z]) => [x + 0.5, y + 0.5, z + 0.5]),
  }
}
