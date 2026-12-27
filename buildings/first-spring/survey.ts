// 坐标均指方块上表面。南为 +Z，桥轴与地貌共用这套放线数据。
import type { Point } from "astra-canvas"

export const W = 1216,
  D = 1152,
  X = W / 2,
  Z = D / 2
export const core: Point = [-18, 0, -65]
export const compute: Point = [-319, 0, -65]
export const research: Point = [258, 0, -35]
export const haven: Point = [-383, 0, 282]
export const solar: Point = [267, 0, -278]
export const dish: Point = [364, 0, 395]

export const sat = (t: number) => Math.max(0, Math.min(1, t))
export function smooth(a: number, b: number, t: number) {
  t = sat((t - a) / (b - a))
  return t * t * (3 - t * 2)
}
export function mix(a: number, b: number, t: number) {
  return a + (b - a) * t
}
export function hash(x: number, z: number, s = 0) {
  let n = Math.imul(x, 0x21f0aaad) ^ Math.imul(z, 0x735a2d97) ^ Math.imul(s, 0x59739995)
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d)
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}
export function noise(x: number, z: number, size: number, s = 0) {
  x /= size
  z /= size
  const i = Math.floor(x),
    k = Math.floor(z)
  const a = smooth(0, 1, x - i),
    b = smooth(0, 1, z - k)
  return mix(mix(hash(i, k, s), hash(i + 1, k, s), a), mix(hash(i, k + 1, s), hash(i + 1, k + 1, s), a), b)
}
export const dist = (x: number, z: number) => Math.sqrt(x * x + z * z)
// 矩形场地到圆角边缘的距离，供排水、地形过渡和林线退界使用。
export function rect(x: number, z: number, w: number, d: number, round = 0) {
  const a = Math.abs(x) - w + round,
    b = Math.abs(z) - d + round
  return Math.min(Math.max(a, b), 0) + dist(Math.max(a, 0), Math.max(b, 0)) - round
}
export function index(x: number, z: number) {
  return (Math.max(-Z, Math.min(Z - 1, Math.floor(z))) + Z) * W + Math.max(-X, Math.min(X - 1, Math.floor(x))) + X
}

export type Knot = [x: number, z: number, value: number]
function cat(a: number, b: number, c: number, d: number, t: number) {
  return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)))
}
export function spline(points: Knot[], spacing = 4) {
  const out: Knot[] = []
  for (let i = 0; i < points.length - 1; i++) {
    const p = points[i - 1] ?? points[i],
      a = points[i],
      b = points[i + 1],
      q = points[i + 2] ?? b
    const n = Math.max(1, Math.ceil(dist(a[0] - b[0], a[1] - b[1]) / spacing))
    for (let j = 0; j < n; j++) {
      const v = (k: number) => cat(p[k], a[k], b[k], q[k], j / n)
      out.push([v(0), v(1), v(2)])
    }
  }
  out.push(points[points.length - 1])
  return out
}
export interface Chain {
  name: string
  knots: Knot[]
  width: number
  pipe?: boolean
}
export interface Station {
  x: number
  z: number
  y: number
  tx: number
  tz: number
  s: number
}
export function route({ knots }: Chain) {
  const points = spline(knots, 1.9)
  const at = [0]
  for (let i = 1; i < points.length; i++)
    at.push(at[i - 1] + dist(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]))
  const length = at[at.length - 1]
  function get(s: number): Station {
    s = Math.min(length, Math.max(0, s))
    let low = 0,
      high = at.length - 1
    while (low + 1 < high) {
      const m = (low + high) >> 1
      if (at[m] <= s) low = m
      else high = m
    }
    const a = points[low],
      b = points[high],
      d = at[high] - at[low],
      t = (s - at[low]) / d
    return {
      x: mix(a[0], b[0], t),
      z: mix(a[1], b[1], t),
      y: mix(a[2], b[2], t),
      tx: (b[0] - a[0]) / d,
      tz: (b[1] - a[1]) / d,
      s,
    }
  }
  return { length, get }
}

export const lines: Record<string, Chain> = {
  west: {
    name: "西换热桥 · 算力站",
    width: 11,
    pipe: true,
    knots: [
      [-215, -65, 20],
      [-162, -65, 20],
    ],
  },
  east: {
    name: "东换热桥 · 科研站",
    width: 11,
    pipe: true,
    knots: [
      [126, -65, 20],
      [161, -65, 20],
    ],
  },
  south: {
    name: "归雁高架 · 余热南送",
    width: 11,
    pipe: true,
    knots: [
      [-189, -65, 20],
      [-189, -26, 20],
      [-175, 25, 20],
      [-162, 77, 20],
      [-170, 142, 20],
      [-214, 194, 20],
      [-267, 210, 20],
      [-307, 247, 20],
      [-331, 274, 20],
      [-356, 282, 20],
      [-365, 282, 20],
    ],
  },
  north: {
    name: "日晷高架 · 光热联络",
    width: 9,
    pipe: true,
    knots: [
      [144, -65, 20],
      [144, -116, 20],
      [152, -160, 20],
      [185, -191, 20],
      [242, -206, 20],
      [267, -228, 20],
      [267, -254, 20],
    ],
  },
  arc: {
    name: "迟樱步道 · 算力站至南门",
    width: 9,
    knots: [
      [-311, 33, 10],
      [-311, 52, 10],
      [-287, 70, 9],
      [-245, 87, 8],
      [-213, 118, 8],
      [-187, 129, 8],
      [-137, 121, 7],
      [-84, 101, 6],
      [-46, 111, 6],
      [-36, 102, 6],
      [-36, 83, 6],
    ],
  },
  ramble: {
    name: "花汀长廊 · 南门至科研站",
    width: 7,
    knots: [
      [-37, 103, 6],
      [-27, 119, 6],
      [8, 125, 7],
      [49, 111, 7],
      [92, 96, 6],
      [127, 112, 6],
      [175, 132, 7],
      [215, 135, 7],
      [268, 103, 7],
      [278, 79, 6],
      [278, 54, 6],
    ],
  },
  birch: {
    name: "白桦径 · 苗圃西入口",
    width: 5,
    knots: [
      [159, 5, 6],
      [145, 5, 6],
      [130, 17, 6],
      [129, 50, 6],
      [114, 79, 6],
      [114, 106, 6],
    ],
  },
  lift: {
    name: "旧冰道 · 西站连络道",
    width: 5,
    knots: [
      [-311, 36, 10],
      [-359, 32, 10],
      [-393, 25, 10],
      [-419, 4, 10],
      [-423, -30, 10],
      [-423, -119, 10],
      [-414, -150, 10],
      [-385, -160, 10],
      [-332, -161, 10],
      [-307, -166, 10],
      [-305, -178, 8],
    ],
  },
  hide: {
    name: "鹿鸣台 · 沿河观鸟栈桥",
    width: 5,
    knots: [
      [211, 135, 7],
      [204, 145, 6],
      [203, 173, 6],
      [198, 190, 7],
      [198, 198, 8],
    ],
  },
  northGate: {
    name: "雪线步道 · 北门",
    width: 7,
    knots: [
      [-18, -215, 6],
      [-18, -239, 6],
      [8, -258, 6],
      [54, -269, 7],
      [107, -258, 7],
      [171, -275, 8],
      [208, -277, 9],
      [244, -278, 10],
    ],
  },
}
