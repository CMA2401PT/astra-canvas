import { add, clamp01, projectedRadius, sub, type Point } from "../geometry/math.ts"
import { lowerPoint, roadStationEdges, roadStations, type RoadStation } from "../geometry/road.ts"
import type { RoadShape } from "../geometry/types.ts"
import type { Primitive } from "./primitives.ts"

// 每片顶面向下挤出三棱柱。投影到 XZ 后，重心坐标 u 横跨断面、v 沿道路，
// 因而能同时插值高度、里程与横向偏移，不必逐格扫描整条路径。
function prism(a: Point, b: Point, c: Point, from: RoadStation, to: RoadStation, road: RoadShape): Primitive {
  const ab = sub(b, a),
    ac = sub(c, a)
  const det = ab[0] * ac[2] - ab[2] * ac[0]
  const du: Point = [ac[2] / det, 0, -ac[0] / det]
  const dv: Point = [-ab[2] / det, 0, ab[0] / det]
  const sum = add(du, dv)
  const depthAxis: Point = [dv[0] * ac[1], -1, dv[2] * ac[1]]
  const forward = from.along < to.along
  const half = road.width / 2
  const x0 = forward ? -Math.min(half, from.left) : Math.min(half, from.right)
  const x1 = forward ? Math.min(half, from.right) : -Math.min(half, from.left)
  const x2 = forward ? -Math.min(half, to.left) : Math.min(half, to.right)
  const { thickness } = road
  const project = (p: Point, g: Point) => (p[0] - a[0]) * g[0] + (p[2] - a[2]) * g[2]
  const depth = (p: Point) => a[1] - p[1] + ac[1] * project(p, dv)
  const offset = (p: Point) => x0 + (x1 - x0) * project(p, du) + (x2 - x0) * project(p, dv)
  return {
    vertices: [a, b, c].map((p) => lowerPoint(p, thickness / 2)),
    pad: [0, thickness / 2, 0],
    hit(p, h) {
      const u = project(p, du),
        v = project(p, dv)
      if (u < -projectedRadius(du, h) || v < -projectedRadius(dv, h) || u + v > 1 + projectedRadius(sum, h))
        return false
      const pad = projectedRadius(depthAxis, h)
      const d = depth(p)
      return d >= -pad && d <= thickness + pad
    },
    along: (p) => from.along + (to.along - from.along) * clamp01(project(p, dv)),
    distance: (p) => Math.abs(offset(p)),
    road: (p) => ({ offset: offset(p), depth: depth(p) }),
  }
}

export function roadPrimitives(road: RoadShape): Primitive[] {
  const rows = roadStations(road)
  const shapes: Primitive[] = []
  for (let i = 1; i < rows.length; i++) {
    const a = rows[i - 1],
      b = rows[i]
    const [l0, r0] = roadStationEdges(a),
      [l1, r1] = roadStationEdges(b)
    shapes.push(prism(l0, r0, l1, a, b, road), prism(r1, l1, r0, b, a, road))
  }
  return shapes
}
