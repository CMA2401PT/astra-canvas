import { add, dot, map3, point, positive, sub, type Point } from "./math.ts"
import type { JunctionShape, MeshForm, RoadShape } from "./types.ts"

function heading([x, , z]: Point, label: string): Point {
  const length = Math.hypot(x, z)
  if (!(length > 1e-8)) throw Error(label)
  return [x / length, 0, z / length]
}

export interface RoadStation {
  center: Point
  across: Point
  left: number
  right: number
  along: number
}

export function junctionBox(p: JunctionShape) {
  const [x, y, z] = point(p.center, "路口中心")
  const width = positive(p.width, "路口宽度"),
    h = positive(p.thickness, "路口厚度")
  return { kind: "box" as const, center: [x, y - h / 2, z] as Point, size: [width, h, width] as Point }
}

// 平面走向与纵坡分别做 Hermite 插值。横断面在 XZ 内旋转，不随坡度侧倾。
// 同一对控制点总是细分成相同段数，移动端点后沿线笔触仍可重放。
export function roadStations(road: RoadShape): RoadStation[] {
  const half = positive(road.width, "道路宽度") / 2
  positive(road.thickness, "道路厚度")
  const points = road.points.map((p) => point(p, "道路控制点"))
  if (points.length < 2) throw Error("道路至少需要两个点")
  const spans = points.slice(1).map((b, i) => {
    const d = sub(b, points[i])
    const axis = heading(d, "道路相邻控制点在水平面上不能重合")
    const length = Math.hypot(d[0], d[2])
    return { axis, length, slope: d[1] / length }
  })
  const directions = points.map((_, i) => {
    const a = spans[i - 1],
      b = spans[i]
    if (a && b) return heading(add(a.axis, b.axis), "道路不能原地掉头，请在转弯处加点")
    const port = a ? road.end : road.start
    if (!port) return (a ?? b).axis
    const axis = heading(port.direction, "路口方向无效")
    return a ? map3((j) => -axis[j]) : axis
  })
  const grades = points.map((_, i) => {
    const a = spans[i - 1]?.slope,
      b = spans[i]?.slope
    if (a === undefined) return road.start ? 0 : b
    if (b === undefined) return road.end ? 0 : a
    // 相邻坡度同号时取调和平均，在坡顶、谷底及平路接缝处取零，防止高度过冲。
    return a * b > 0 ? (2 * a * b) / (a + b) : 0
  })

  const result: RoadStation[] = []
  function append(center: Point, axis: Point, radius = half) {
    const across: Point = [axis[2], 0, -axis[0]]
    const prev = result.at(-1)
    const next: RoadStation = { center, across, left: radius, right: radius, along: 0 }
    if (prev) {
      const d = sub(center, prev.center)
      next.along = prev.along + Math.hypot(...d)
      // 急弯半径小于半路宽时，只收窄内侧至相邻断面的交点之前，避免路面反折。
      const forward: Point = [-prev.across[2], 0, prev.across[0]]
      const sin = dot(forward, across)
      const l = dot(d, axis),
        r = dot(d, forward)
      if (l <= 0 || r <= 0) throw Error("道路转弯过急，请在路口外侧增加过渡点")
      if (sin) {
        const side = sin > 0 ? "left" : "right"
        prev[side] = Math.min(prev[side], (0.999 * l) / Math.abs(sin))
        next[side] = Math.min(next[side], (0.999 * r) / Math.abs(sin))
      }
    }
    result.push(next)
  }

  append(points[0], directions[0])
  for (const [i, span] of spans.entries()) {
    const last = i === spans.length - 1
    const start = !i && road.start,
      end = last && road.end
    if (start || end || (road.smooth !== false && spans.length > 1)) {
      // 在吸附端留一小段平直路面，贴合完整的路口边缘，避免急弯从接缝处收窄。
      const lead = Math.min(1, span.length / 8)
      const from = start ? add(points[i], directions[i], lead) : points[i]
      const to = end ? add(points[i + 1], directions[i + 1], -lead) : points[i + 1]
      if (start) append(from, directions[i])
      const d = sub(to, from)
      const axis = heading(d, "路口之间需要预留转弯空间")
      const length = Math.hypot(d[0], d[2])
      // 弦长为参数。圆弧端部的切线长度按弦与切线夹角修正。
      const tangent = (k: number): Point => {
        const [x, , z] = directions[k]
        const scale = (2 * length) / (1 + Math.max(0, dot(axis, directions[k])))
        return [scale * x, length * grades[k], scale * z]
      }
      const a = tangent(i),
        b = tangent(i + 1)
      const steps = 16
      for (let j = 1; j < steps; j++) {
        const t = j / steps,
          s = 1 - t
        const center = map3((k) => from[k] + t * t * (3 - 2 * t) * d[k] + s * t * (s * a[k] - t * b[k]))
        const direction = map3((k) => 6 * s * t * d[k] + s * (1 - 3 * t) * a[k] + t * (3 * t - 2) * b[k])
        append(center, heading(direction, "道路不能原地掉头，请在路口外侧增加过渡点"))
      }
      if (end) append(to, directions[i + 1])
    }
    // 折线拐点取两侧平行边的交点，保持直段等宽。
    const miter = road.smooth === false && !last ? 1 / Math.max(0.5, dot(span.axis, directions[i + 1])) : 1
    append(points[i + 1], directions[i + 1], half * miter)
  }
  return result
}

export function roadPath(road: RoadShape): Point[] {
  return roadStations(road).map((s) => s.center)
}

export function roadStationEdges(s: RoadStation): [Point, Point] {
  return [add(s.center, s.across, -s.left), add(s.center, s.across, s.right)]
}

/** Keep the temporary Studio outline on the same sections as the final deck. */
export function roadSketch(road: RoadShape) {
  const rows = roadStations(road)
  const left: Point[] = [],
    right: Point[] = []
  for (const s of rows) {
    const [a, b] = roadStationEdges(s)
    left.push(a)
    right.push(b)
  }
  return { path: rows.map((s) => s.center), outline: left.concat(right.reverse()) }
}

export function lowerPoint([x, y, z]: Point, depth: number): Point {
  return [x, y - depth, z]
}

export function roadMesh(road: RoadShape): MeshForm {
  const points: Point[] = [],
    triangles: MeshForm["triangles"] = []
  const quad = (a: number, b: number, c: number, d: number) => triangles.push([a, b, d], [c, d, b])
  for (const station of roadStations(road)) {
    const [a, b] = roadStationEdges(station)
    const i = points.length
    points.push(a, b, lowerPoint(a, road.thickness), lowerPoint(b, road.thickness))
    if (i === 0) quad(0, 1, 3, 2)
    else {
      const j = i - 4
      quad(j, i, i + 1, j + 1)
      quad(j + 2, j + 3, i + 3, i + 2)
      quad(j, j + 2, i + 2, i)
      quad(j + 1, i + 1, i + 3, j + 3)
    }
  }
  const k = points.length - 4
  quad(k, k + 2, k + 3, k + 1)
  return { kind: "face", solid: true, points, triangles }
}
