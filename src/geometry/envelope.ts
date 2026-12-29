import { seedFor } from "../scene/building.ts"
import type { MeshForm } from "./forms.ts"
import { add, cross, dot, finite, positive, sub, type Point, type Point2 } from "./math.ts"

/** 保留 nx*x + ny*y + nz*z <= d 的一侧。法向量不必是单位向量。 */
export type EnvelopePlane = readonly [nx: number, ny: number, nz: number, d: number]

export interface EnvelopeOptions {
  width: number
  depth: number
  height: number
  seed?: number
  /** 自定义切面替代随机切面。传 [] 得到完整外框。 */
  planes?: readonly EnvelopePlane[]
}

export interface Envelope {
  width: number
  depth: number
  height: number
  mesh: MeshForm
  /** 沿 +X、+Z 顺序取正面积轮廓，不重复首点。无面积时返回 []。 */
  section(y: number): Point2[]
}

// 在单位盒 [-.5,.5] × [0,1] × [-.5,.5] 内切削。按法向量的支撑距离
// 限制顶部退界；上下都保留中心 40% × 40%，凸性保证中间每一层也保留。
function randomPlanes(seed: number) {
  const random = (key: string) => seedFor(seed, key) / 0x100000000
  const cuts: EnvelopePlane[] = []
  function slope(x: number, z: number, bottom: number, top: number) {
    const core = 0.2 * (Math.abs(x) + Math.abs(z))
    cuts.push([x, bottom - Math.max(core, top), z, bottom])
  }

  // 入口侧只削小角，背面可切进更深。上下退距独立，部分斜棱从中段才出现。
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      const key = "corner/" + x + "/" + z
      const k = 0.75 + random(key + "/angle") * 0.65
      const limit = (1 + k) / 2
      const inset = (random(key) - 0.25) * (z > 0 ? 0.18 : 0.36)
      slope(x, z * k, limit - inset, limit - random(key + "/top") * 0.58)
    }

  // 一侧主斜面搭配可选的次斜面。起切高度、水平偏角、顶部退界分别变化。
  const sides = [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ]
  const main = Math.floor(random("main") * 4)
  for (const [i, [x, z]] of sides.entries()) {
    const key = "side/" + i
    if (i !== main && random(key) < 0.52) continue
    const skew = (random(key + "/skew") - 0.5) * 0.56
    const start = 0.16 + random(key + "/start") * 0.52
    const limit = (1 + Math.abs(skew)) / 2
    const top = limit - (i === main ? 0.19 : 0.06) - random(key + "/top") * 0.13
    slope(x + z * skew, z + x * skew, limit + ((limit - top) * start) / (1 - start), top)
  }
  return cuts
}

const eps = 1e-10

function ring(y: number): Point[] {
  return [
    [-0.5, y, -0.5],
    [0.5, y, -0.5],
    [0.5, y, 0.5],
    [-0.5, y, 0.5],
  ]
}

// 截面与三维体的所有面共用同一裁剪。只插入严格跨过切面的交点，
// 切面恰好经过原顶点时沿用该点，避免重复的零长边。
function clip(face: Point[], [x, y, z, d]: EnvelopePlane, rim?: Set<Point>) {
  function distance(p: Point) {
    const t = x * p[0] + y * p[1] + z * p[2] - d
    return Math.abs(t) < eps ? 0 : t
  }
  const result: Point[] = []
  let a = face.at(-1)!,
    da = distance(a)
  for (const b of face) {
    const db = distance(b)
    if (da * db < 0) {
      let p = add(a, sub(b, a), da / (da - db))
      if (rim) {
        // 邻面沿同一条棱反向裁切，共享一个新顶点。
        for (const q of rim) if (Math.hypot(...sub(p, q)) < eps) p = q
        rim.add(p)
      }
      result.push(p)
    }
    if (db === 0) rim?.add(b)
    if (db <= 0) result.push(b)
    a = b
    da = db
  }
  return result
}

function meshOf(cuts: EnvelopePlane[], width: number, height: number, depth: number): MeshForm {
  const bottom = ring(0),
    top = ring(1)
  let faces = bottom.map((a, i) => {
    const j = (i + 1) % 4
    return [a, top[i], top[j], bottom[j]]
  })
  faces.push(bottom, top.slice().reverse())
  for (const plane of cuts) {
    const [x, y, z, d] = plane
    const n: Point = [x, y, z]
    const points = faces.flat()
    if (points.every((p) => dot(n, p) <= d + eps)) continue
    if (points.every((p) => dot(n, p) >= d - eps)) throw Error("切面没有留下三维体积")
    const rim = new Set<Point>()
    faces = faces.map((face) => clip(face, plane, rim)).filter((face) => face.length >= 3)
    // 沿切面内的两根正交轴排序，封口朝外。
    const cap = [...rim]
    const center = cap.reduce((c, p) => add(c, p, 1 / cap.length), [0, 0, 0] as Point)
    const u = cross(n, Math.abs(x) < 0.8 ? [1, 0, 0] : [0, 1, 0])
    const v = cross(n, u)
    const angle = (p: Point) => Math.atan2(dot(v, sub(p, center)), dot(u, sub(p, center)))
    faces.push(cap.sort((a, b) => angle(a) - angle(b)))
  }
  const vertices = [...new Set(faces.flat())]
  const points = vertices.map(([x, y, z]): Point => [x * width, y * height, z * depth])
  const triangles: MeshForm["triangles"] = []
  for (const face of faces) {
    const ids = face.map((p) => vertices.indexOf(p))
    for (let i = 2; i < ids.length; i++) triangles.push([ids[0], ids[i - 1], ids[i]])
  }
  return { kind: "face", solid: true, points, triangles }
}

/** 以地面中心为原点，裁切一个沿 Y 向上的凸多面体。+Z 为临街方向。 */
export function envelope({ width, height, depth, seed = 0, planes }: EnvelopeOptions): Envelope {
  positive(width, "体量宽度")
  positive(height, "体量高度")
  positive(depth, "体量深度")
  const cuts = planes
    ? planes.map(([x, y, z, d]): EnvelopePlane => {
        const a = x * width,
          b = y * height,
          c = z * depth
        const length = positive(Math.hypot(a, b, c), "切面法向量长度")
        return [a / length, b / length, c / length, finite(d, "切面距离") / length]
      })
    : randomPlanes(finite(seed, "种子"))
  return {
    width,
    height,
    depth,
    mesh: meshOf(cuts, width, height, depth),
    section(y) {
      if (finite(y, "截面高度") < 0 || y > height) return []
      let face = ring(y / height)
      for (const plane of cuts) {
        face = clip(face, plane)
        if (face.length < 3) return []
      }
      return face.map(([x, , z]) => [x * width, z * depth])
    },
  }
}
