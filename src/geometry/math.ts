/** 右手坐标，Y 向上。二维坐标依次表示 X、Z。 */
export type Point = readonly [number, number, number]
export type Point2 = readonly [number, number]

export interface Transform {
  readonly translate?: Point
  /** 度数。单个数字绕 Y 轴，三元组依次绕局部坐标系中的 X、Y、Z 轴。 */
  readonly rotate?: number | Point
  /** 允许单轴镜像。 */
  readonly scale?: number | Point
}

export const ORIGIN: Point = [0, 0, 0]
export const DEG = Math.PI / 180
export const TAU = Math.PI * 2

export function finite(n: number, name: string): number {
  if (!Number.isFinite(n)) throw new Error(name + " 必须是有限数")
  return n
}

export function positive(n: number, name: string): number {
  if (finite(n, name) <= 0) throw new Error(name + " 必须大于 0")
  return n
}

export function count(n: number, name: string, min = 1): number {
  if (!Number.isSafeInteger(n) || n < min) throw new Error(name + " 必须是至少为 " + min + " 的整数")
  return n
}

export function point(p: Point, name: string): Point {
  if (!Array.isArray(p) || p.length !== 3) throw new Error(name + " 应为 [x, y, z]")
  return [finite(p[0], name), finite(p[1], name), finite(p[2], name)]
}

export function point2(p: Point2, name: string): Point2 {
  if (!Array.isArray(p) || p.length !== 2) throw new Error(name + " 应为 [x, z]")
  return [finite(p[0], name), finite(p[1], name)]
}

export function dot(a: Point, b: Point): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
}

export function cross(a: Point, b: Point): Point {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
}

export const map3 = (f: (i: number) => number): Point => [f(0), f(1), f(2)]
export const sub = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
export const add = (a: Point, b: Point, k = 1): Point => [a[0] + k * b[0], a[1] + k * b[1], a[2] + k * b[2]]
export const scale3 = (a: Point, k: number): Point => [a[0] * k, a[1] * k, a[2] * k]
export const length3 = (a: Point): number => Math.hypot(a[0], a[1], a[2])
export function normalize3(a: Point): Point {
  const len = length3(a)
  return len > 1e-12 ? [a[0] / len, a[1] / len, a[2] / len] : [0, 1, 0]
}

export const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v))
export const clamp01 = (v: number): number => Math.min(1, Math.max(0, v))
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t

/** Hermite 平滑阶跃函数：支持 edge0 < edge1 或 edge0 > edge1（反向衰减）。 */
export function smoothstep(edge0: number, edge1: number, x: number): number {
  if (edge0 === edge1) return x < edge0 ? 0 : 1
  const t = clamp01((x - edge0) / (edge1 - edge0))
  return t * t * (3 - 2 * t)
}

/** Projection of a box with half-size h onto the given axis. */
export const projectedRadius = (axis: Point, h: Point) =>
  Math.abs(axis[0]) * h[0] + Math.abs(axis[1]) * h[1] + Math.abs(axis[2]) * h[2]

export type Matrix = readonly [Point, Point, Point]
export type Matrix4Tuple = readonly [
  number, number, number, number,
  number, number, number, number,
  number, number, number, number,
  number, number, number, number,
]
export interface Pose {
  readonly basis: Matrix
  readonly origin: Point
}

export const IDENTITY: Pose = { basis: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], origin: ORIGIN }

export function mulMatrix(m: Matrix, p: Point): Point {
  return [dot(m[0], p), dot(m[1], p), dot(m[2], p)]
}

export function toWorld(pose: Pose, p: Point): Point {
  return add(pose.origin, mulMatrix(pose.basis, p))
}

export function toLocal(pose: Pose, p: Point): Point {
  return mulMatrix(inverse(pose.basis), sub(p, pose.origin))
}

/** 行主序 4×4 仿射矩阵元素，可直接传入 Three.js Matrix4.set。 */
export function poseElements({ basis: [a, b, c], origin: [x, y, z] }: Pose): Matrix4Tuple {
  return [a[0], a[1], a[2], x, b[0], b[1], b[2], y, c[0], c[1], c[2], z, 0, 0, 0, 1]
}

/** Murmur3 32 位雪崩混合，用于稳定派生种子与体素噪声。 */
export function mixHash(n: number): number {
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d)
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b)
  return (n ^ (n >>> 16)) >>> 0
}

/** 用键名派生确定性 32 位无符号种子，增删相邻决策不会影响其余位置的随机结果。 */
export function seedFor(seed: number, key: string | number): number {
  let h = seed | 0
  const label = String(key)
  for (let i = 0; i < label.length; i++) h = Math.imul(h ^ label.charCodeAt(i), 0x01000193)
  return mixHash(h)
}

/** 体素角点环境光遮蔽：两条邻边均被挡住时忽略对角格。 */
export function cornerAO(side1: number, side2: number, corner: number): number {
  return side1 && side2 ? 0.44 : 1 - 0.23 * (side1 + side2) - 0.13 * corner
}

function transpose(m: Matrix): Matrix {
  const [a, b, c] = m
  return [[a[0], b[0], c[0]], [a[1], b[1], c[1]], [a[2], b[2], c[2]]]
}

function multiply(a: Matrix, b: Matrix): Matrix {
  const [x, y, z] = transpose(b)
  function row(v: Point): Point {
    return [dot(v, x), dot(v, y), dot(v, z)]
  }
  return [row(a[0]), row(a[1]), row(a[2])]
}

export function inverse(m: Matrix): Matrix {
  const [x, y, z] = transpose(m)
  const determinant = dot(x, cross(y, z))
  if (!Number.isFinite(determinant) || !determinant) throw new Error("组合变换不可逆，请检查 scale")
  function row(v: Point): Point {
    return [v[0] / determinant, v[1] / determinant, v[2] / determinant]
  }
  return [row(cross(y, z)), row(cross(z, x)), row(cross(x, y))]
}

/** 消除四分之一圈的浮点残差。直立放样可以在整层复用同一批截面顶点。 */
export function sincos(degrees: number): Point2 {
  const angle = (degrees % 360) * DEG
  const s = Math.sin(angle), c = Math.cos(angle)
  return [Math.abs(s) < 1e-15 ? 0 : s, Math.abs(c) < 1e-15 ? 0 : c]
}

/** 先在本组缩放、旋转、平移，再进入上级坐标系。嵌套非均匀缩放时仍保留完整矩阵。 */
export function compose(parent: Pose, transform: Transform): Pose {
  const t = point(transform.translate ?? ORIGIN, "translate")
  const r = transform.rotate ?? 0
  const [rx, ry, rz] = point(typeof r === "number" ? [0, r, 0] : r, "rotate")
  const k = transform.scale ?? 1
  const [x, y, z] = point(typeof k === "number" ? [k, k, k] : k, "scale")
  if (!x || !y || !z) throw new Error("组的 scale 不能为 0")
  const [sx, cx] = sincos(rx), [sy, cy] = sincos(ry), [sz, cz] = sincos(rz)
  const scaledX: Matrix = [[x, 0, 0], [0, y * cx, -z * sx], [0, y * sx, z * cx]]
  const rotateY: Matrix = [[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]
  const rotateZ: Matrix = [[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]]
  const [a, b, c] = parent.basis, [u, v, w] = parent.origin
  return {
    basis: multiply(parent.basis, multiply(rotateZ, multiply(rotateY, scaledX))),
    origin: [dot(a, t) + u, dot(b, t) + v, dot(c, t) + w],
  }
}
