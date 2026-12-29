import { Plane, Vector3, type Camera, type Ray } from "three"
import { IDENTITY, inverse, toLocal, toWorld, type Point, type Pose } from "../../geometry/math.ts"
import { road, type RoadPort } from "../../scene/roads.ts"
import { roadSketch } from "../../geometry/road.ts"
import { pathPoints } from "../../geometry/curves.ts"
import type { RoadShape } from "../../scene/types.ts"
import type { Entry } from "../../scene/document.ts"
import { pos, tuple } from "./camera.ts"

export interface Sketch {
  label: string
  closed: boolean
  road: boolean
  plane: Plane
  points: Point[]
  start?: RoadPort
  end?: RoadPort
  cursor?: Point
  finish(): void
}

/** Local horizontal plane, including when a parent is scaled or rotated. */
export function level(pose: Pose, height: number) {
  const normal = pos(inverse(pose.basis)[1]).normalize()
  return new Plane().setFromNormalAndCoplanarPoint(normal, pos(toWorld(pose, [0, height, 0])))
}

export function onPlane(ray: Ray, plane: Plane, snap: boolean): Point | undefined {
  if (Math.abs(ray.direction.dot(plane.normal)) < 1e-5) return
  const p = ray.intersectPlane(plane, new Vector3())
  if (!p) return
  if (snap) plane.projectPoint(p.round(), p)
  return tuple(p)
}

export function nearestPort(ports: RoadPort[], cam: Camera, box: DOMRect, event: MouseEvent) {
  let best = 15,
    match: RoadPort | undefined
  for (const port of ports) {
    const p = pos(port.point).project(cam)
    if (Math.abs(p.z) >= 1) continue
    const d = Math.hypot(
      ((1 + p.x) * box.width) / 2 + box.left - event.clientX,
      ((1 - p.y) * box.height) / 2 + box.top - event.clientY,
    )
    if (d < best) {
      best = d
      match = port
    }
  }
  return match
}

export function portMarkup(ports: RoadPort[], cam: Camera, source?: string, target?: RoadPort) {
  return ports
    .map((port, i) => {
      if (source && port.junction !== source) return ""
      const p = pos(port.point).project(cam)
      if (Math.abs(p.z) >= 1 || Math.abs(p.x) > 1 || Math.abs(p.y) > 1) return ""
      const style = "left:" + (1 + p.x) * 50 + "%;top:" + (1 - p.y) * 50 + "%"
      const classes = (source ? "" : " target") + (target === port ? " snap" : "")
      return (
        '<i class="dot port' +
        classes +
        '" data-port="' +
        i +
        '" title="从这里拉出道路" style="' +
        style +
        '"></i>'
      )
    })
    .join("")
}

function route(shape: RoadShape, pose: Pose, drafting: boolean) {
  try {
    const { path, outline } = roadSketch(shape)
    return {
      path: path.map((v) => toWorld(pose, v)),
      outline: drafting ? outline.map((v) => toWorld(pose, v)) : [],
    }
  } catch {
    // While dragging, coincident points can temporarily leave a curve without a tangent.
    return { path: shape.points.map((v) => toWorld(pose, v)), outline: [] }
  }
}

/** Keep control handles sparse while showing the actual direction of the curve. */
export function guides(entry: Entry, points: Point[], feature: number, dragging: boolean) {
  const { part, pose } = entry
  if (points.length < 2 || points.length >= 500) return
  if (part.kind === "road") {
    const local = dragging ? points.map((p) => toLocal(pose, p)) : part.points
    return route({ ...part, points: local }, pose, dragging)
  }
  if (part.kind === "terrain") {
    const f = part.features[feature]
    return {
      path: f.kind === "river" ? pathPoints({ kind: "line", points, smooth: f.smooth }) : [...points, points[0]],
    }
  }
  if (part.kind === "line" || (part.kind === "face" && !part.triangles)) return { path: points }
}

export function preview(sketch: Sketch, target?: RoadPort) {
  const points = [...sketch.points]
  const cursor = sketch.cursor
  if (cursor && !points.at(-1)?.every((n, i) => n === cursor[i])) points.push(cursor)
  if (sketch.road && points.length > 1) {
    const shape = road("preview", points)
    shape.start = sketch.start
    shape.end = target
    shape.width = sketch.start?.width ?? target?.width ?? shape.width
    return route(shape, IDENTITY, true)
  }
  if (!sketch.closed) return { path: pathPoints({ kind: "line", points, smooth: true }) }
  return points.length > 2 ? { path: [...points, points[0]], outline: points } : { path: points }
}

export function guideMarkup(
  guide: { path: Point[]; outline?: Point[] },
  cam: Camera,
  w: number,
  h: number,
  handles: Point[] = [],
) {
  const project = (v: Point) => {
    const p = pos(v).project(cam)
    return [((1 + p.x) * w) / 2, ((1 - p.y) * h) / 2, p.z]
  }
  const path = guide.path.map(project)
  if (path.some((p) => Math.abs(p[2]) > 1)) return ""
  const coords = (points: number[][]) => points.map(([x, y]) => x + "," + y).join(" ")
  const outline = guide.outline?.length
    ? '<polygon points="' +
      coords(guide.outline.map(project)) +
      '" fill="var(--blue)" fill-opacity=".18" stroke="white"/>'
    : ""
  const dots = handles
    .map(project)
    .map(
      ([x, y]) =>
        '<circle cx="' + x + '" cy="' + y + '" r="5" fill="var(--blue)" stroke="white" stroke-width="2"/>',
    )
  return (
    '<svg width="100%" height="100%">' +
    outline +
    '<polyline points="' +
    coords(path) +
    '"/>' +
    dots.join("") +
    "</svg>"
  )
}
