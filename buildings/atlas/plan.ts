import type { Part, Point } from "astra-canvas"
import { avenues, crossings, flyovers, forestRoads, lanes, type XZ, type Route } from "./roads.ts"

export const tau = Math.PI * 2
export function box(id: string, center: Point, size: Point, fill: string, params?: Record<string, number>): Part {
  return { id, kind: "box", center, size, fill, params }
}
export function disc(
  id: string,
  y: number,
  radius: number,
  height: number,
  fill: string,
  params?: Record<string, number>,
): Part {
  return { id, kind: "cylinder", center: [0, y + height / 2, 0], radius, height, fill, params }
}
export const paint = (id: string, { width, points }: Route, y: number, fill: string): Part => ({
  id,
  kind: "line",
  radius: width / 2,
  fill,
  points: points.map(([x, z]) => [x, 0, z]),
  transform: { translate: [0, y + 0.5, 0], scale: [1, 0.08, 1] },
})
export function length(r: Route) {
  let d = 0
  for (let i = 1; i < r.points.length; i++)
    d += Math.hypot(r.points[i][0] - r.points[i - 1][0], r.points[i][1] - r.points[i - 1][1])
  return d
}
export function along(r: Route, s: number): XZ {
  for (let i = 1; i < r.points.length; i++) {
    const [x, z] = r.points[i - 1],
      [u, v] = r.points[i]
    const d = Math.hypot(u - x, v - z)
    if (s <= d && d > 0) return [x + ((u - x) * s) / d, z + ((v - z) * s) / d]
    s -= d
  }
  return r.points.at(-1)!
}
export const southern: Route = {
  width: 10,
  points: [
    [443, 716],
    [667, 1018],
  ],
}
export const routeList = [...forestRoads, ...lanes, ...avenues, ...flyovers, ...crossings, southern]

// 建筑物选址时按距离查路权范围，避免每块地逐条遍历全部道路。
export function roadCheck(routes: Route[]) {
  type Segment = { x: number; z: number; u: number; v: number; d2: number; width: number }
  const bins = new Map<number, Segment[]>()
  const bucket = (x: number) => Math.floor(x / 20)
  for (const { points, width } of routes)
    for (let i = 1; i < points.length; i++) {
      const [x, z] = points[i - 1],
        [a, b] = points[i]
      const u = a - x,
        v = b - z,
        d2 = u * u + v * v
      const segment = { x, z, u, v, d2, width }
      if (d2 < 0.0001) continue
      for (let j = bucket(Math.min(x, a) - 19); j <= bucket(Math.max(x, a) + 19); j++) {
        for (let k = bucket(Math.min(z, b) - 19); k <= bucket(Math.max(z, b) + 19); k++) {
          const key = j * 256 + k
          let list = bins.get(key)
          if (!list) bins.set(key, (list = []))
          list.push(segment)
        }
      }
    }
  return (x: number, z: number, clearance: number) => {
    const list = bins.get(bucket(x) * 256 + bucket(z))
    if (!list) return false
    for (const s of list) {
      const dx = x - s.x,
        dz = z - s.z,
        t = Math.max(0, Math.min(1, (dx * s.u + dz * s.v) / s.d2))
      if ((dx - t * s.u) ** 2 + (dz - t * s.v) ** 2 < (s.width / 2 + clearance) ** 2) return true
    }
    return false
  }
}
export const onRoad = roadCheck(routeList)
