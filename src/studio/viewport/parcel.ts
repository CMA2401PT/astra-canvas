import { Frustum, Matrix4, Plane, Vector3, type Camera, type Ray } from "three"
import type { Point } from "../../scene/types.ts"

const ground = new Plane(new Vector3(0, 1, 0), 0)

export function onGround(ray: Ray, camera: Camera): Point | undefined {
  if (!ray.direction.y) return
  const point = ray.intersectPlane(ground, new Vector3())
  if (!point) return
  const depth = point.clone().project(camera).z
  if (!Number.isFinite(depth) || Math.abs(depth) > 1) return
  const x = Math.round(point.x),
    z = Math.round(point.z)
  if (Number.isSafeInteger(x) && Number.isSafeInteger(z)) return [x, 0, z]
}

// 每个机位独立剪裁可见范围。近景机位的视点可能正好在地块上方，
// 先在世界空间剪裁，避免位于相机背后的角点投影到错误方向。
function visibleCorners(camera: Camera, [x, , z]: Point, [u, , v]: Point) {
  const matrix = new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
  const planes = new Frustum().setFromProjectionMatrix(matrix).planes
  let corners = [new Vector3(x, 0, z), new Vector3(u, 0, z), new Vector3(u, 0, v), new Vector3(x, 0, v)]
  for (const plane of planes) {
    const visible: Vector3[] = []
    let a = corners.at(-1)!,
      da = plane.distanceToPoint(a)
    for (const b of corners) {
      const db = plane.distanceToPoint(b)
      const wasInside = da >= 0,
        inside = db >= 0
      if (wasInside !== inside) visible.push(a.clone().lerp(b, da / (da - db)))
      if (inside) visible.push(b)
      a = b
      da = db
    }
    if (!visible.length) return []
    corners = visible
  }
  return corners.map((q) => q.applyMatrix4(matrix))
}

export function parcelMarkup(camera: Camera, width: number, height: number, origin: Point, end: Point) {
  const corners = visibleCorners(camera, origin, end)
  if (!corners.length) return ""
  const polygon = corners.map((q) => [((1 + q.x) * width) / 2, ((1 - q.y) * height) / 2])
  const points = polygon.map((v) => v.join(",")).join(" ")
  const label = Math.abs(origin[0] - end[0]) + " × " + Math.abs(origin[2] - end[2]) + " 格"
  const half = Math.min(width / 2, label.length * 4 + 15)
  const center = (axis: number) => polygon.reduce((sum, p) => sum + p[axis], 0) / polygon.length
  const cx = Math.max(half, Math.min(width - half, center(0)))
  const cy = Math.max(15, Math.min(height - 15, center(1)))
  return `<polygon points="${points}" fill="var(--blue)" fill-opacity=".32" stroke="#fff" stroke-width="3"/>
    <polygon points="${points}" fill="none" stroke="var(--blue)" stroke-width="2" stroke-dasharray="7 3"/>
    <g transform="translate(${cx} ${cy})">
      <rect x="-${half}" y="-13" width="${half * 2}" height="26" rx="6" fill="var(--navy)" fill-opacity=".95"/>
      <text text-anchor="middle" fill="#fff" font-size="13" font-weight="600" y="5">${label}</text>
    </g>`
}
