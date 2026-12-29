import { Box3, DoubleSide, Matrix4, Ray, Vector3 } from "three"
import { MeshBVH } from "three-mesh-bvh"
import { indexedSolid } from "../geometry/solid-mesh.ts"
import { roadPrimitives } from "../geometry/road.ts"
import { terrainField, type TerrainShape, type TerrainColumn } from "../geometry/terrain.ts"
import { junctionBox } from "../scene/roads.ts"
import { faceTriangles, pathPoints } from "../geometry/curves.ts"
import {
  map3,
  clamp01,
  cross,
  dot,
  finite,
  ORIGIN,
  point,
  positive,
  projectedRadius,
  sub,
  type Point,
} from "../geometry/math.ts"
import type { Leaf, Shape } from "../scene/types.ts"

const length = (p: Point) => Math.hypot(p[0], p[1], p[2])
const near = (d: number, h: number) => Math.max(0, Math.abs(d) - h)

function nonnegative(v: number, label: string): number {
  if (finite(v, label) < 0) throw new Error(label + " 不能为负数")
  return v
}

// 把长折线拆成段、网面拆成三角形。pad 是相对于几何骨架的局部外扩量。
// hit(p, h) 以局部半宽 h 作保守判定；h = 0 时即精确的点内测试。
export interface Primitive {
  vertices: Point[]
  pad: Point
  thin?: boolean
  exactBounds?: boolean
  hit(p: Point, h: Point): boolean
  distance(p: Point): number
  along?(p: Point): number
  road?(p: Point): { offset: number; depth: number }
  terrain?(x: number, z: number): TerrainColumn | undefined
}

type Face = Extract<Shape, { kind: "face" }>

/**
 * 面朝外。由点出发的射线第一次穿过背面时，点位于实体内部。
 * 非轴向射线降低同时穿过多条棱或沿面传播的概率。BVH 同时加速内外、
 * 盒相交和到最近三角面的距离查询，不在每个格子遍历整栋楼的三角形。
 */
function solidMesh(p: Face): Primitive {
  const geometry = indexedSolid(p)
  geometry.computeBoundingBox()
  const bounds = geometry.boundingBox!
  const bvh = new MeshBVH(geometry)
  const ray = new Ray(new Vector3(), new Vector3(1, Math.SQRT2, Math.PI).normalize())
  const box = new Box3(),
    identity = new Matrix4()
  const closest = { point: new Vector3(), distance: 0, faceIndex: 0 }
  return {
    vertices: [bounds.getCenter(new Vector3()).toArray()],
    pad: bounds.getSize(new Vector3()).multiplyScalar(0.5).toArray(),
    exactBounds: true,
    hit(position, half) {
      ray.origin.set(...position)
      const hit = bvh.raycastFirst(ray, DoubleSide)
      if (hit?.face && hit.face.normal.dot(ray.direction) > 0) return true
      if (!half[0] && !half[1] && !half[2]) return false
      // 与 span() 一致，恰好贴住单元格边缘时不在洞壁外多铺一层。
      const inset = 1 - 1e-8
      box.min.set(position[0] - inset * half[0], position[1] - inset * half[1], position[2] - inset * half[2])
      box.max.set(position[0] + inset * half[0], position[1] + inset * half[1], position[2] + inset * half[2])
      return bvh.intersectsBox(box, identity)
    },
    distance(position) {
      return bvh.closestPointToPoint(ray.origin.set(...position), closest)!.distance
    },
  }
}

// 点、边和法线的投影在采样内循环调用，直接计算 dot(p - a, d) 省去临时向量。
function projection(p: Point, a: Point, d: Point) {
  return (p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1] + (p[2] - a[2]) * d[2]
}

function segment(a: Point, b: Point, normal?: Point) {
  const d = sub(b, a)
  return { a, d, d2: dot(d, d), inward: normal ? cross(normal, d) : ORIGIN }
}

type Segment = ReturnType<typeof segment>

function segmentFraction({ a, d, d2 }: Segment, p: Point) {
  return d2 ? clamp01(projection(p, a, d) / d2) : 0
}

function segmentDistance(edge: Segment, p: Point) {
  const { a, d } = edge
  const t = segmentFraction(edge, p)
  return Math.hypot(p[0] - (a[0] + d[0] * t), p[1] - (a[1] + d[1] * t), p[2] - (a[2] + d[2] * t))
}

function triangle(a: Point, b: Point, c: Point, half: number): Primitive {
  const vertices = [a, b, c]
  const n = cross(sub(b, a), sub(c, a)),
    size = positive(length(n), "三角形面积")
  const normal = map3((i) => n[i] / size)
  const edges = [segment(a, b, normal), segment(b, c, normal), segment(c, a, normal)]
  function inside(p: Point, h: Point) {
    for (let i = 0; i < 3; i++) {
      const { a, inward } = edges[i]
      const pad = h === ORIGIN ? 0 : projectedRadius(inward, h)
      if (!(projection(p, a, inward) >= -pad - 1e-10)) return false
    }
    return true
  }
  const height = (p: Point) => Math.abs(projection(p, a, normal))
  return {
    vertices,
    pad: map3((i) => Math.abs(normal[i]) * half),
    thin: !half,
    hit: (p, h) => height(p) <= half + (h === ORIGIN ? 0 : projectedRadius(normal, h)) && inside(p, h),
    distance(p) {
      if (inside(p, ORIGIN)) return height(p)
      return Math.min(segmentDistance(edges[0], p), segmentDistance(edges[1], p), segmentDistance(edges[2], p))
    },
  }
}

function terrainVolume(part: TerrainShape): Primitive {
  const {
    bounds: [lo, hi],
    column,
  } = terrainField(part)
  return {
    terrain: column,
    vertices: [map3((i) => (lo[i] + hi[i]) / 2)],
    pad: map3((i) => (hi[i] - lo[i]) / 2),
    hit([x, y, z], h) {
      if (y + h[1] < part.base || y - h[1] > hi[1]) return false
      const c = column(x, z)
      if (c && y - h[1] < (c.water ?? c.ground)) return true
      if (h === ORIGIN) return false
      // The centre of a touched cell can be outside the footprint, especially on steep banks.
      for (const dx of [-1, 0, 1])
        for (const dz of [-1, 0, 1]) {
          const edge = column(x + dx * h[0], z + dz * h[2])
          if (edge && y - h[1] < (edge.water ?? edge.ground)) return true
        }
      return false
    },
    distance([x, y, z]) {
      const c = column(x, z)
      return c ? Math.min(Math.abs(c.ground - y), Math.abs(y - part.base)) : 0
    },
  }
}

export function primitives(part: Leaf): Primitive[] {
  if (part.kind === "terrain") return [terrainVolume(part)]
  if (part.kind === "road") return roadPrimitives(part)
  if (part.kind === "junction") return primitives({ id: part.id, ...junctionBox(part) })
  if (part.kind === "face" && part.solid) return [solidMesh(part)]
  if (part.kind === "line" || part.kind === "face") {
    const pts = (part.kind === "line" ? pathPoints(part) : part.points).map((p) => point(p, "points"))
    if (part.kind === "line") {
      if (pts.length < 2) throw new Error("折线至少需要两个点")
      const r = nonnegative(part.radius ?? 0, "radius")
      let total = 0
      return pts.slice(1).map((b, i) => {
        const a = pts[i],
          edge = segment(a, b),
          start = total
        total += length(sub(a, b))
        return {
          vertices: [a, b],
          pad: [r, r, r],
          thin: !r,
          hit: (p, h) => segmentDistance(edge, p) <= r + (h === ORIGIN ? 0 : length(h)),
          distance: (p) => segmentDistance(edge, p),
          along: (p) => start + Math.sqrt(edge.d2) * segmentFraction(edge, p),
        }
      })
    }
    if (pts.length < 3) throw new Error("面至少需要三个点")
    const half = nonnegative(part.thickness ?? 0, "thickness") / 2
    const triangles = faceTriangles(part)
    if (!triangles.length) throw new Error("三角形列表不能为空")
    const faces: Primitive[] = []
    for (const [a, b, c] of triangles) {
      if (![a, b, c].every((i) => Number.isSafeInteger(i) && pts[i])) throw new Error("三角形顶点编号无效")
      // Inserting an edge midpoint may temporarily leave a zero-area triangle in the fan.
      if (!part.triangles && !length(cross(sub(pts[b], pts[a]), sub(pts[c], pts[a])))) continue
      faces.push(triangle(pts[a], pts[b], pts[c], half))
    }
    if (!faces.length) throw new Error("三角形面积不能为 0")
    return faces
  }

  const c = point(part.center, "center")
  const base = {
    vertices: [c],
    exactBounds: true,
    distance: (p: Point) => Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]),
  }
  switch (part.kind) {
    case "box": {
      const dim = point(part.size, "size"),
        pad = map3((i) => positive(dim[i], "size") / 2)
      return [
        {
          ...base,
          pad,
          hit: (p, h) =>
            Math.abs(p[0] - c[0]) <= pad[0] + h[0] &&
            Math.abs(p[1] - c[1]) <= pad[1] + h[1] &&
            Math.abs(p[2] - c[2]) <= pad[2] + h[2],
        },
      ]
    }
    case "point": {
      const r = nonnegative(part.radius ?? 0, "radius")
      return [
        {
          ...base,
          pad: [r, r, r],
          thin: !r,
          hit: (p, h) =>
            near(p[0] - c[0], h[0]) ** 2 + near(p[1] - c[1], h[1]) ** 2 + near(p[2] - c[2], h[2]) ** 2 <=
            r * r,
        },
      ]
    }
    case "ellipsoid": {
      const pad = point(part.radii, "radii")
      for (const r of pad) positive(r, "radii")
      return [
        {
          ...base,
          pad,
          hit: (p, h) =>
            (near(p[0] - c[0], h[0]) / pad[0]) ** 2 +
              (near(p[1] - c[1], h[1]) / pad[1]) ** 2 +
              (near(p[2] - c[2], h[2]) / pad[2]) ** 2 <=
            1,
        },
      ]
    }
    case "cylinder": {
      const a = nonnegative(part.radius, "radius"),
        b = nonnegative(part.topRadius ?? a, "topRadius")
      const r = positive(Math.max(a, b), "圆台半径"),
        d = positive(part.height, "height") / 2
      return [
        {
          ...base,
          pad: [r, d, r],
          hit(p, h) {
            const y = p[1] - c[1]
            if (Math.abs(y) > d + h[1]) return false
            const t = clamp01((y + d + (b > a ? h[1] : -h[1])) / (2 * d))
            return near(p[0] - c[0], h[0]) ** 2 + near(p[2] - c[2], h[2]) ** 2 <= (a + (b - a) * t) ** 2
          },
        },
      ]
    }
    case "ring": {
      const r = positive(part.radius, "radius"),
        tube = positive(part.tube, "tube")
      return [
        {
          ...base,
          pad: [r + tube, tube, r + tube],
          hit(p, h) {
            const x = Math.abs(p[0] - c[0]),
              z = Math.abs(p[2] - c[2])
            const lo = Math.hypot(near(x, h[0]), near(z, h[2]))
            const hi = Math.hypot(x + h[0], z + h[2])
            return Math.max(0, lo - r, r - hi) ** 2 + near(p[1] - c[1], h[1]) ** 2 <= tube * tube
          },
        },
      ]
    }
    default:
      throw new Error("未知几何类型")
  }
}
