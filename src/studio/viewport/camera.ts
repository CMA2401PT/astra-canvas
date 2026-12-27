import * as T from "three"
import type { Bounds } from "../../geometry/bounds.ts"
import { IDENTITY, map3, toLocal, toWorld } from "../../geometry/math.ts"
import { envelope, type Entry } from "../../scene/document.ts"
import type { Camera, Part, Point } from "../../scene/types.ts"

export type ClearSpace = { x: number; width: number; height: number }

export const pos = (p: Point) => new T.Vector3(...p)
export const round = (x: number) => Math.round(x * 10000) / 10000
export const tuple = (v: T.Vector3): Point => map3((i) => round(v.getComponent(i)))

export function view(c: Camera, aspect: number) {
  const h = ((c.ortho ?? 1) * Math.max(1, (c.fitAspect ?? 0) / aspect)) / 2,
    w = h * aspect
  const eye = pos(c.eye),
    target = pos(c.target)
  const far = Math.max(10000, eye.distanceTo(target) * 20, h * 10)
  const cam = c.ortho
    ? new T.OrthographicCamera(-w, w, h, -h, 0.01, far)
    : new T.PerspectiveCamera(c.fov, aspect, 0.01, far)
  cam.position.copy(eye)
  cam.userData.focusDistance = eye.distanceTo(target)
  cam.lookAt(target)
  cam.updateMatrixWorld()
  return cam
}

/** 在相机空间内包住包围盒角点，并预留一格余量给采样表面。 */
export function frameCamera(c: Camera, bounds: Bounds, aspect: number): Camera {
  const direction = pos(c.eye).sub(pos(c.target)).normalize()
  const rotation = view(c, aspect).quaternion.clone().invert()
  const tangent = Math.tan((c.fov * Math.PI) / 360)
  let width = 4,
    height = 4,
    distance = 4
  for (let bits = 0; bits < 8; bits++) {
    const { x, y, z } = pos(map3((i) => ((bits >> i) & 1 ? 1 : -1) * (bounds.size[i] / 2 + 1))).applyQuaternion(
      rotation,
    )
    width = Math.max(width, Math.abs(x) * 2.2)
    height = Math.max(height, Math.abs(y) * 2.2)
    distance = Math.max(distance, z + (1.1 * Math.max(Math.abs(x) / aspect, Math.abs(y))) / tangent)
  }
  const target = bounds.center
  const eye = map3((i) => target[i] + direction.getComponent(i) * distance)
  return { ...c, eye, target, ...(c.ortho && { ortho: height, fitAspect: width / height }) }
}

/** 偏心投影同时驱动渲染、拾取与控制点拖拽，面板开合时画面内容不跳变。 */
export function frameView(c: Camera, w: number, h: number, space?: ClearSpace) {
  if (!space) return view(c, w / h)
  const { x, width, height } = space
  const cam = view(c, width / height)
  if (cam instanceof T.PerspectiveCamera) cam.zoom = Math.min(1, width / height / (w / h))
  cam.setViewOffset(width, height, -x, 0, w, h)
  return cam
}

export function tileCameras(cameras: Camera[]): Camera[] {
  const n = cameras.length
  return cameras.map((c, i) => {
    const columns = Math.ceil(Math.sqrt(n)),
      rows = Math.ceil(n / columns),
      row = Math.floor(i / columns)
    const span = Math.min(columns, n - row * columns)
    const rect: Camera["rect"] =
      n === 3
        ? i === 0
          ? [0, 0, 0.68, 1]
          : [0.68, (i - 1) / 2, 0.32, 0.5]
        : [(i % columns) / span, row / rows, 1 / span, 1 / rows]
    return { ...c, rect }
  })
}

export function wholeHandle(p: Part): boolean {
  return p.kind === "group" || (p.kind === "face" && p.points.length > 96)
}

export function handles(entry: Entry): Point[] {
  const { part, pose } = entry
  if (part.kind === "group") return [pose.origin]
  if (wholeHandle(part)) return [toWorld(pose, envelope(part)[0])]
  return ("points" in part ? part.points : [part.center]).map((p) => toWorld(pose, p))
}

export function localHandle(entry: Entry, world: Point): Point {
  const whole = wholeHandle(entry.part)
  if (whole && entry.part.kind === "face") {
    // 锚点在网格中心，平移量则是父组坐标系下的局部原点。
    const anchor = handles(entry)[0]
    world = map3((i) => entry.pose.origin[i] + world[i] - anchor[i])
  }
  const q = toLocal(whole ? (entry.parent?.pose ?? IDENTITY) : entry.pose, world)
  return map3((i) => round(q[i]))
}
