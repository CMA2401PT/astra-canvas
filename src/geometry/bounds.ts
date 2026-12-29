import { IDENTITY, compose, dot, map3, type Pose } from "./math.ts"
import { pathPoints } from "./curves.ts"
import { roadMesh } from "./road.ts"
import { terrainField } from "./terrain.ts"
import { junctionBox } from "../scene/roads.ts"
import type { Camera, Leaf, Part, Point, Transform } from "../scene/types.ts"

export interface Bounds {
  min: Point
  max: Point
  size: Point
  center: Point
}

/** 叶节点局部坐标系下的轴对齐包围盒 `[min, max]`。 */
export function localBounds(p: Leaf): [Point, Point] {
  switch (p.kind) {
    case "terrain":
      return terrainField(p).bounds
    case "road":
      return localBounds({ id: p.id, ...roadMesh(p) })
    case "junction":
      return localBounds({ id: p.id, ...junctionBox(p) })
    case "box":
      return [map3((i) => p.center[i] - p.size[i] / 2), map3((i) => p.center[i] + p.size[i] / 2)]
    case "ellipsoid":
      return [map3((i) => p.center[i] - p.radii[i]), map3((i) => p.center[i] + p.radii[i])]
    case "cylinder": {
      const r = Math.max(p.radius, p.topRadius ?? 0),
        h = p.height / 2
      return [
        [p.center[0] - r, p.center[1] - h, p.center[2] - r],
        [p.center[0] + r, p.center[1] + h, p.center[2] + r],
      ]
    }
    case "ring": {
      const r = p.radius + p.tube
      return [
        [p.center[0] - r, p.center[1] - p.tube, p.center[2] - r],
        [p.center[0] + r, p.center[1] + p.tube, p.center[2] + r],
      ]
    }
    case "point": {
      const r = p.radius ?? 0
      return [map3((i) => p.center[i] - r), map3((i) => p.center[i] + r)]
    }
    case "line":
    case "face": {
      const lo = [Infinity, Infinity, Infinity],
        hi = [-Infinity, -Infinity, -Infinity]
      for (const q of p.points)
        for (let i = 0; i < 3; i++) {
          lo[i] = Math.min(lo[i], q[i])
          hi[i] = Math.max(hi[i], q[i])
        }
      return [
        [lo[0], lo[1], lo[2]],
        [hi[0], hi[1], hi[2]],
      ]
    }
  }
}

// 复杂形体只展开一次，供六个方向的边界查询复用。
function boundsShape(p: Part) {
  try {
    if (p.kind === "terrain") {
      const { center, size } = boxOf(...localBounds(p))
      return { id: p.id, kind: "box" as const, center, size }
    }
    if (p.kind === "junction") return { id: p.id, ...junctionBox(p) }
    if (p.kind === "road") return { id: p.id, ...roadMesh(p) }
    return p
  } catch (error) {
    throw Error(p.id + " · " + (error instanceof Error ? error.message : error))
  }
}

// 沿世界轴逆变换求支撑函数，避免多层旋转反复包 AABB 导致边界虚胖。
function extent(p: Exclude<Leaf, { kind: "road" | "terrain" | "junction" }>, d: Point) {
  const [x, y, z] = d
  switch (p.kind) {
    case "box":
      return dot(p.center, d) + p.size.reduce((v, k, i) => v + (k * Math.abs(d[i])) / 2, 0)
    case "ellipsoid":
      return dot(p.center, d) + Math.hypot(...map3((i) => p.radii[i] * d[i]))
    case "point":
      return dot(p.center, d) + (p.radius ?? 0) * Math.hypot(...d)
    case "ring":
      return dot(p.center, d) + p.radius * Math.hypot(x, z) + p.tube * Math.hypot(...d)
    case "cylinder": {
      const r = Math.hypot(x, z)
      return (
        dot(p.center, d) +
        Math.max(r * p.radius - (y * p.height) / 2, r * (p.topRadius ?? p.radius) + (y * p.height) / 2)
      )
    }
    case "line":
    case "face": {
      const points = p.kind === "line" ? pathPoints(p) : p.points
      let far = -Infinity
      for (const q of points) far = Math.max(far, dot(q, d))
      // The normal extrusion of a thick face is bounded conservatively.
      return far + (p.kind === "line" ? (p.radius ?? 0) : (p.thickness ?? 0) / 2) * Math.hypot(...d)
    }
  }
}

export function boundsOf(parts: Part[], transform?: Transform, byId?: Map<string, Bounds>): Bounds {
  function visit(list: Part[], parent: Pose): Bounds | undefined {
    let lo = [Infinity, Infinity, Infinity],
      hi = [-Infinity, -Infinity, -Infinity]
    for (const part of list) {
      if (part.hidden) continue
      const pose = compose(parent, part.transform ?? {})
      const p = boundsShape(part)
      const box =
        p.kind === "group"
          ? visit(p.children, pose)
          : boxOf(
              map3(
                (i) =>
                  pose.origin[i] -
                  extent(
                    p,
                    map3((j) => -pose.basis[i][j]),
                  ),
              ),
              map3((i) => pose.origin[i] + extent(p, pose.basis[i])),
            )
      if (!box) continue
      if (!box.size.every((n) => Number.isFinite(n) && n >= 0)) throw Error("几何边界无效 " + p.id)
      byId?.set(p.id, box)
      for (let i = 0; i < 3; i++) {
        lo[i] = Math.min(lo[i], box.min[i])
        hi[i] = Math.max(hi[i], box.max[i])
      }
    }
    if (lo[0] !== Infinity)
      return boxOf(
        map3((i) => lo[i]),
        map3((i) => hi[i]),
      )
  }
  return visit(parts, transform ? compose(IDENTITY, transform) : IDENTITY) ?? boxOf([0, 0, 0], [0, 0, 0])
}
function boxOf(min: Point, max: Point): Bounds {
  return { min, max, center: map3((i) => (min[i] + max[i]) / 2), size: map3((i) => max[i] - min[i]) }
}
export function frameBounds({ center, size }: Bounds): Camera {
  const span = Math.max(4, Math.hypot(...size))
  return {
    id: "main",
    name: "全景",
    target: center,
    eye: map3((i) => center[i] + span * [0.8, 0.6, 1.45][i]),
    fov: 38,
    ortho: span * 1.15,
    rect: [0, 0, 1, 1],
  }
}
