import {
  add,
  compose,
  IDENTITY,
  inverse,
  map3,
  mulMatrix,
  point,
  positive,
  toLocal,
  toWorld,
  type Point,
  type Point2,
  type Pose,
} from "../geometry/math.ts"
import type { Common, JunctionShape, Part, RoadLink, RoadShape, RoadSide } from "./types.ts"

export type RoadPort = RoadLink & { point: Point; width: number }
type Junction = Common & JunctionShape
type Road = Common & RoadShape
type Options = Omit<Common, "id"> & { width?: number; thickness?: number }

const directions: Record<RoadSide, Point> = {
  north: [0, 0, -1],
  east: [1, 0, 0],
  south: [0, 0, 1],
  west: [-1, 0, 0],
}
export const sides = Object.keys(directions) as RoadSide[]

function unit(v: Point): Point {
  const size = positive(Math.hypot(...v), "路口方向")
  return map3((i) => v[i] / size)
}

/** An outlet lives on a side of the junction, in the top plane of the deck. */
export function junctionPort(p: Junction, side: RoadSide, pose: Pose): RoadPort {
  const axis = directions[side]
  const across: Point = [axis[2], 0, -axis[0]]
  return {
    junction: p.id,
    side,
    point: toWorld(pose, add(p.center, axis, p.width / 2)),
    direction: unit(mulMatrix(pose.basis, axis)),
    width: p.width * Math.hypot(...mulMatrix(pose.basis, across)),
  }
}

export function junctionBox(p: JunctionShape) {
  const [x, y, z] = point(p.center, "路口中心")
  const width = positive(p.width, "路口宽度"),
    h = positive(p.thickness, "路口厚度")
  return { kind: "box" as const, center: [x, y - h / 2, z] as Point, size: [width, h, width] as Point }
}

// A 2D sketch lays one course on top of the default plain (Y = 0), as in Studio.
function deck(p: Point | Point2, y = 1): Point {
  return p.length === 2 ? [p[0], y, p[1]] : p
}

export function junction(id: string, center: Point | Point2, options: Options = {}) {
  const p: Junction = {
    width: 8,
    thickness: 1,
    fill: "asphalt",
    ...options,
    kind: "junction",
    id,
    center: deck(center),
  }
  // Expose convenient handles to authors without persisting a second set of coordinates in edits.
  for (const side of sides)
    Object.defineProperty(p, side, { get: () => junctionPort(p, side, compose(IDENTITY, p.transform ?? {})) })
  return p as Junction & Readonly<Record<RoadSide, RoadPort>>
}

export function roadLink({ junction, side, direction }: RoadPort): RoadLink {
  return { junction, side, direction }
}

export function road(
  id: string,
  path: readonly (Point | Point2 | RoadPort)[],
  options: Options & { smooth?: boolean } = {},
): Road {
  if (path.length < 2) throw Error("道路至少需要两个点")
  const first = path[0],
    last = path.at(-1)!
  const start = "junction" in first ? first : undefined
  const end = "junction" in last ? last : undefined
  const port = start ?? end
  const points = path.map((p, i): Point => {
    if ("junction" in p) {
      if (i && i < path.length - 1) throw Error("路口吸附点只能用作道路起点或终点")
      return p.point
    }
    return deck(p, port?.point[1])
  })
  return {
    thickness: 1,
    smooth: true,
    fill: "road",
    ...options,
    kind: "road",
    id,
    points,
    width: options.width ?? port?.width ?? 8,
    ...(options.width == null && { followWidth: true }),
    ...(start && { start: roadLink(start) }),
    ...(end && { end: roadLink(end) }),
  }
}

/** Resolve after edits and placement, before measuring. Each occurrence has its own local junction IDs. */
export function connectRoads(parts: Part[], warnings: string[]) {
  const junctions = new Map<string, { part: Junction; pose: Pose }>()
  const links: { part: Road; pose: Pose }[] = []
  function collect(parts: Part[], parent: Pose) {
    for (const part of parts) {
      if (part.kind === "group") collect(part.children, compose(parent, part.transform ?? {}))
      if (part.kind === "junction") junctions.set(part.id, { part, pose: compose(parent, part.transform ?? {}) })
      if (part.kind === "road" && (part.start || part.end))
        links.push({ part, pose: compose(parent, part.transform ?? {}) })
    }
  }
  collect(parts, IDENTITY)
  for (const { part, pose } of links) {
    let follow = part.followWidth
    for (const key of ["start", "end"] as const) {
      const link = part[key]
      if (!link) continue
      const target = junctions.get(link.junction)
      if (!target) {
        warnings.push(part.id + " 缺少路口 " + link.junction + "，沿用原端点")
        continue
      }
      const port = junctionPort(target.part, link.side, target.pose)
      const direction = unit(mulMatrix(inverse(pose.basis), port.direction))
      part[key] = { ...link, direction }
      part.points[key === "start" ? 0 : part.points.length - 1] = toLocal(pose, port.point)
      if (follow) {
        const scale = mulMatrix(pose.basis, [direction[2], 0, -direction[0]])
        part.width = port.width / Math.hypot(...scale)
        follow = false
      }
    }
  }
}
