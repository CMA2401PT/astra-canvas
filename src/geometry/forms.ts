import { CatmullRomCurve3, ShapeUtils, Vector2, Vector3 } from "three"
import { add, count, cross, dot, finite, normalize3, point, positive, scale3, sincos, sub } from "./math.ts"
import type { MeshForm, Point } from "./types.ts"

export type { MeshForm }
export { union, difference, intersection } from "./csg.ts"

type XZ = readonly [number, number]
export type Profile = readonly XZ[]
export interface Section {
  y: number
  profile: Profile
  /** 绕 Y 轴的绝对角，单位为度。支持超过一整圈。 */
  turn?: number
  /** 旋转后再平移截面中心。 */
  offset?: XZ
}

export function rectangle(width: number, depth: number): Profile {
  const x = positive(width, "截面宽度") / 2,
    z = positive(depth, "截面深度") / 2
  return [
    [x, z],
    [-x, z],
    [-x, -z],
    [x, -z],
  ]
}

export function regular(sides: number, radius: number, turn = 0): Profile {
  count(sides, "正多边形边数", 3)
  positive(radius, "正多边形半径")
  finite(turn, "正多边形转角")
  return Array.from({ length: sides }, (_, i) => {
    const [sin, cos] = sincos(turn - (i * 360) / sides)
    return [radius * sin, radius * cos]
  })
}

function checked({ profile, y, offset = [0, 0], turn = 0 }: Section) {
  const pts = profile.map(([x, z]) => new Vector2(finite(x, "截面 X"), finite(z, "截面 Z")))
  if (pts.length > 1 && pts[0].equals(pts.at(-1)!)) pts.pop()
  if (pts.length < 3) throw Error("每个截面至少需要三个顶点")
  const area = ShapeUtils.area(pts)
  if (!area) throw Error("截面面积不能为零")
  // 保留锚定的第一个角，让相邻截面同向配对。
  if (area < 0) pts.splice(1, pts.length - 1, ...pts.slice(1).reverse())
  for (let i = 0; i < pts.length; i++) {
    if (pts[i].equals(pts[(i + 1) % pts.length])) throw Error("截面不允许相邻重复顶点")
  }
  return {
    pts,
    y: finite(y, "截面高度"),
    turn: finite(turn, "截面转角"),
    offset: new Vector2(finite(offset[0], "截面偏移 X"), finite(offset[1], "截面偏移 Z")),
  }
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t

// 单调三次 Hermite 插值。共享切线取上下两段斜率的调和平均，
// 在由增转减或平直的截面取零，避免多鼓出一层或穿过预设的最窄处。
function tangent(before: number, after: number) {
  return before * after > 0 ? (2 * before * after) / (before + after) : 0
}
function interval(layers: readonly Section[], i: number, smooth: boolean, at: (j: number) => number) {
  const a = at(i - 1),
    b = at(i)
  if (!smooth || a === b) return (t: number) => mix(a, b, t)
  const h = layers[i].y - layers[i - 1].y,
    slope = (b - a) / h
  const m0 = i === 1 ? slope : tangent((a - at(i - 2)) / (layers[i - 1].y - layers[i - 2].y), slope)
  const m1 = i === layers.length - 1 ? slope : tangent(slope, (at(i + 1) - b) / (layers[i + 1].y - layers[i].y))
  return (t: number) => mix(a, b, t * t * (3 - 2 * t)) + h * t * (1 - t) * ((1 - t) * m0 - t * m1)
}

/**
 * 在局部 XZ 平面匹配截面，再插值偏移和转角。各层有不同边数时记录每个
 * 转折点在轮廓上的分数位置，沿直边补点，避免圆角、矩形之间插值削去棱角。
 */
export function loft(
  sections: readonly Section[],
  {
    steps,
    solid = true,
    thickness = 0,
    smooth = false,
  }: { steps?: number; solid?: boolean; thickness?: number; smooth?: boolean } = {},
): MeshForm {
  if (sections.length < 2) throw Error("放样至少需要两个截面")
  if (steps !== undefined) count(steps, "放样插值段数")
  const layers = sections.map(checked)
  for (let i = 1; i < layers.length; i++) if (layers[i].y <= layers[i - 1].y) throw Error("放样高度需要严格递增")
  const positions = [...new Set(layers.flatMap(({ pts }) => pts.map((_, i) => i / pts.length)))].sort(
    (a, b) => a - b,
  )
  const n = positions.length
  const segments = layers.map((layer, i) => {
    if (i === 0) return 1
    const delta = Math.abs(layer.turn - layers[i - 1].turn)
    return steps ?? (smooth ? Math.max(6, Math.ceil(delta / 6)) : Math.max(1, Math.ceil(delta / 10)))
  })
  if (segments.reduce((sum, k) => sum + k, 0) * n > 1_000_000) throw Error("放样细分过多，请减少段数或截面顶点")
  const rings = layers.map(({ pts }) =>
    positions.map((s) => {
      const t = s * pts.length
      const start = Math.floor(t)
      return pts[start].clone().lerp(pts[(start + 1) % pts.length], t - start)
    }),
  )
  const form = blank(solid, thickness)
  const { points, triangles } = form
  for (let i = 1; i < layers.length; i++) {
    const a = layers[i - 1],
      b = layers[i]
    const curve = (at: (j: number) => number) => interval(sections, i, smooth, at)
    const x0 = curve((j) => layers[j].offset.x),
      z0 = curve((j) => layers[j].offset.y)
    const turn = curve((j) => layers[j].turn)
    const profile = positions.map((_, k) => ({
      x: curve((j) => rings[j][k].x),
      z: curve((j) => rings[j][k].y),
    }))
    for (let j = i === 1 ? 0 : 1; j <= segments[i]; j++) {
      const base = points.length,
        t = j / segments[i]
      const [sin, cos] = sincos(turn(t)),
        cx = x0(t),
        cz = z0(t),
        y = mix(a.y, b.y, t)
      for (const pair of profile) {
        const x = pair.x(t),
          z = pair.z(t)
        points.push([cx + x * cos + z * sin, y, cz + z * cos - x * sin])
      }
      if (base)
        for (let k = 0; k < n; k++) {
          const u = base + k,
            v = base + ((k + 1) % n)
          triangles.push([u - n, u, v - n], [v - n, u, v])
        }
    }
  }
  if (solid)
    for (const base of [0, points.length - n]) {
      const contour = points.slice(base, base + n).map(([x, , z]) => new Vector2(x, z))
      const cap = ShapeUtils.triangulateShape(contour, [])
      if (!cap.length) throw Error("无法闭合放样截面，请检查轮廓是否自交")
      for (const [a, b, c] of cap) {
        triangles.push(base === 0 ? [a, b, c] : [a + base, c + base, b + base])
      }
    }
  return form
}

export interface SweepOptions {
  steps?: number
  smooth?: boolean
  solid?: boolean
  thickness?: number
  /** 沿脊线扭转角（度），可传常数或 t ∈ [0, 1] 的函数。 */
  twist?: number | ((t: number) => number)
}

/**
 * 沿任意三维空间曲线采用平行输运标架（Parallel Transport Frame）扫掠截面，避免 Frenet 标架在拐点翻转。
 * profile 可传固定二维截面，或随归一化进度 t ∈ [0, 1] 动态变化的同顶点数截面函数。
 */
export function sweep(
  spine: readonly Point[],
  profile: Profile | ((t: number) => Profile),
  { steps, smooth = true, solid = true, thickness = 0, twist = 0 }: SweepOptions = {},
): MeshForm {
  if (spine.length < 2) throw Error("三维扫掠至少需要两个脊线控制点")
  const raw = spine.map((p) => point(p, "扫掠脊线点"))
  const totalSegments = steps ?? (smooth && raw.length >= 3 ? (raw.length - 1) * 12 : raw.length - 1)
  count(totalSegments, "扫掠段数")
  const centers: Point[] =
    smooth && raw.length >= 3
      ? new CatmullRomCurve3(
          raw.map((p) => new Vector3(...p)),
          false,
          "centripetal",
        )
          .getPoints(totalSegments)
          .map((v) => v.toArray())
      : Array.from({ length: totalSegments + 1 }, (_, i) => {
          const s = (i / totalSegments) * (raw.length - 1)
          const idx = Math.min(raw.length - 2, Math.floor(s))
          const f = s - idx
          return add(raw[idx], sub(raw[idx + 1], raw[idx]), f)
        })

  const evalProfile = (t: number) => {
    const p = typeof profile === "function" ? profile(t) : profile
    return checked({ y: t, profile: p }).pts
  }
  const firstPts = evalProfile(0)
  const n = firstPts.length
  if ((totalSegments + 1) * n > 1_000_000) throw Error("扫掠细分过多，请减少段数或截面顶点")

  const tangents: Point[] = centers.map((c, i) => {
    const prev = centers[Math.max(0, i - 1)]
    const next = centers[Math.min(centers.length - 1, i + 1)]
    return normalize3(sub(next, prev))
  })

  // 初始化垂直标架并沿曲线做最小旋转平行输运。
  const t0 = tangents[0]
  const ref: Point = Math.abs(t0[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]
  let normal = normalize3(cross(ref, t0))
  const form = blank(solid, thickness)
  const { points, triangles } = form

  for (let i = 0; i < centers.length; i++) {
    const t = i / (centers.length - 1)
    const tan = tangents[i]
    if (i > 0) {
      const prevTan = tangents[i - 1]
      const axis = cross(prevTan, tan)
      const sinA = Math.hypot(axis[0], axis[1], axis[2])
      if (sinA > 1e-8) {
        const k = scale3(axis, 1 / sinA)
        const cosA = Math.max(-1, Math.min(1, dot(prevTan, tan)))
        // Rodrigues rotation of normal around k
        const term1 = scale3(normal, cosA)
        const term2 = scale3(cross(k, normal), sinA)
        const term3 = scale3(k, dot(k, normal) * (1 - cosA))
        normal = normalize3(add(add(term1, term2), term3))
      }
      normal = normalize3(sub(normal, scale3(tan, dot(normal, tan))))
    }
    const binormal = normalize3(cross(tan, normal))
    const angle = typeof twist === "function" ? twist(t) : twist * t
    const [sin, cos] = sincos(angle)
    const uAxis = add(scale3(normal, cos), scale3(binormal, sin))
    const vAxis = add(scale3(binormal, cos), scale3(normal, -sin))

    const ring = i === 0 ? firstPts : evalProfile(t)
    if (ring.length !== n) throw Error("扫掠动态截面的顶点数量需保持一致")
    const base = points.length
    for (const pt of ring) {
      // checked() 保证在 (x, z) 平面为逆时针正面积；沿 +tan 推进时保持法向朝外。
      const world = add(add(centers[i], uAxis, pt.x), vAxis, -pt.y)
      points.push(world)
    }
    if (base > 0) {
      for (let k = 0; k < n; k++) {
        const u = base + k,
          v = base + ((k + 1) % n)
        triangles.push([u - n, u, v - n], [v - n, u, v])
      }
    }
  }

  if (solid) {
    const cap0 = ShapeUtils.triangulateShape(firstPts, [])
    const lastPts = evalProfile(1)
    const cap1 = ShapeUtils.triangulateShape(lastPts, [])
    if (!cap0.length || !cap1.length) throw Error("无法闭合扫掠端面，请检查轮廓是否自交")
    for (const [a, b, c] of cap0) triangles.push([a, b, c])
    const endBase = points.length - n
    for (const [a, b, c] of cap1) triangles.push([a + endBase, c + endBase, b + endBase])
  }
  return form
}

function blank(solid: boolean, thickness: number): MeshForm {
  if (solid && thickness) throw Error("封闭放样不支持额外面厚度，可指定 solid=false")
  if (!Number.isFinite(thickness) || thickness < 0) throw Error("厚度应为非负数")
  const form: MeshForm = { kind: "face", points: [], triangles: [], solid }
  if (thickness) form.thickness = thickness
  return form
}

function bezier(row: Vector3[], t: number) {
  const tmp = row.map((p) => p.clone())
  for (let n = row.length - 1; n > 0; n--) for (let i = 0; i < n; i++) tmp[i].lerp(tmp[i + 1], t)
  return tmp[0]
}

/** 张量积 Bézier 曲面。先沿每行、再沿各行之间插值控制点。 */
export function patch(
  grid: readonly (readonly Point[])[],
  { steps = 12, thickness = 0 }: { steps?: number | readonly [number, number]; thickness?: number } = {},
): MeshForm {
  if (grid.length < 2 || grid[0].length < 2 || grid.some((row) => row.length !== grid[0].length))
    throw Error("曲面控制点需要排列成至少 2×2 的矩形")
  const [u, v] = typeof steps === "number" ? [steps, steps] : steps
  count(u, "曲面横向段数")
  count(v, "曲面纵向段数")
  if ((u + 1) * (v + 1) > 1_000_000) throw Error("曲面细分过多，请减少段数")
  const form = blank(false, thickness)
  const rows = grid.map((row) => row.map((p) => new Vector3(...point(p, "曲面控制点"))))
  const a = new Vector3(),
    b = new Vector3(),
    c = new Vector3()
  function append(i: number, j: number, k: number) {
    a.set(...form.points[i])
    b.set(...form.points[j])
    c.set(...form.points[k])
    // 允许整条边收于一点，如三角风帆或扇形雨篷。
    if (b.sub(a).cross(c.sub(a)).lengthSq() > 0) form.triangles.push([i, j, k])
  }
  for (let x = 0; x <= u; x++) {
    const column = rows.map((row) => bezier(row, x / u))
    for (let y = 0; y <= v; y++) {
      const j = form.points.push(bezier(column, y / v).toArray()) - 1
      if (x && y) {
        const i = j - v - 1
        append(i - 1, i, j - 1)
        append(j - 1, i, j)
      }
    }
  }
  if (!form.triangles.length) throw Error("曲面不能退化为线段")
  return form
}
