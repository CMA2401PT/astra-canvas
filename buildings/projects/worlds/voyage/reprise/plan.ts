import { loft, type Camera, type Leaf, type Point, type Point2 } from "astra-canvas"

// 跑道形环廊的长边向东南。朝阳的直段用 X−Z=28 定位，云顶前缘用 X−Z=45 定位。
// s 从朝阳坡脚起沿顺时针走，d 向外为正。所有楼层坐标表示脚底，不含视高。
const k = Math.SQRT1_2
export const radius = 28 * k
const half = 20 * k
const straight = 2 * half
const turn = Math.PI * radius
export const length = 2 * (straight + turn)
export const width = 4.5

export function fromAxis(q: number, v: number, y: number): Point {
  return [0.5 + (q + v) * k, y, 0.5 + (v - q) * k]
}

export function station(s: number, d: number, y: number): Point {
  s = ((s % length) + length) % length
  const r = radius + d
  if (s < straight) return fromAxis(r, s - half, y)
  if (s < straight + turn) {
    const a = (s - straight) / radius
    return fromAxis(r * Math.cos(a), half + r * Math.sin(a), y)
  }
  if (s < 2 * straight + turn) return fromAxis(-r, half - (s - straight - turn), y)
  const a = (s - length) / radius
  return fromAxis(r * Math.cos(a), -half + r * Math.sin(a), y)
}

export function locate(x: number, z: number) {
  const q = (x - z) * k, v = (x + z - 1) * k
  const d = Math.hypot(q, Math.max(0, Math.abs(v) - half)) - radius
  const s = v > half ? straight + radius * Math.atan2(v - half, q)
    : v < -half ? length + radius * Math.atan2(v + half, q)
      : q >= 0 ? v + half : straight + turn + half - v
  return { s, d }
}

// 半砖用下半格。回程的坡比上行更长，走完一圈回到同一高度。
export const steps: [number, number][] = [
  [0, 1], [3, 1.5], [7.55, 2], [11.15, 2.5], [13, 3], [14.9, 3.5],
  [16.8, 4], [18.7, 4.5], [20.6, 5], [22.5, 5.5], [24.4, 6], [27, 6.5],
  ...Array.from({ length: 11 }, (_, i): [number, number] => [42 + 3.4 * i, 6 - 0.5 * i]),
  [110, 1], [length, 1],
]

export function height(s: number) {
  const t = ((s % length) + length) % length
  return steps.findLast(([a]) => t >= a)![1]
}

export function inner(s: number) {
  // 金线边上的小退台，容得下一个行者停下来，仍留出归路。
  const w = Math.max(0, 1 - ((s - 9.5) / 5.8) ** 2)
  return -width - 2.7 * w
}

type Offset = number | ((s: number) => number)
export function strip(id: string, fill: string, a: number, b: number,
  left: Offset, right: Offset, y0: number, y1: number): Leaf {
  const n = Math.max(1, Math.ceil((b - a) / 1.25))
  const side = (d: Offset) => Array.from({ length: n + 1 }, (_, i): Point2 => {
    const s = a + (b - a) * i / n
    const [x, , z] = station(s, typeof d === "function" ? d(s) : d, 0)
    return [x, z]
  })
  const profile = [...side(left), ...side(right).reverse()]
  return { id, fill, ...loft([{ y: y0, profile }, { y: y1, profile }]) }
}

export const repriseSun: Point = [175, 112, -154]
export const repriseRadius = 26
export const repriseStops = {
  entry: [-39, 1, 0],
  before: [4, 1, -24],
  line: [11, 2, -17],
  dawn: [24, 6.5, -4],
} satisfies Record<string, Point>

export function repriseCameras(offset: Point = [0, 0, 0]): Camera[] {
  const move = (p: Point): Point => [p[0] + offset[0], p[1] + offset[1], p[2] + offset[2]]
  function camera(id: string, name: string, eye: Point, target: Point, fov: number): Camera {
    return { id, name, eye: move(eye), target: move(target), fov, rect: [0, 0, 1, 1] }
  }
  function gaze(id: string, name: string, [x, y, z]: Point) {
    // 视线稍越过日轮，让初升的一线留在画面中间。取景始终包含整轮太阳的位置。
    const [a, b, c] = repriseSun
    return camera(id, name, [x + 0.5, y + 1.62, z + 0.5], [a, b + (y < 3 ? 25 : -9), c], 33)
  }
  return [
    camera("reprise", "回弧 · 倒着走的日出", [69, 59, 86], [0, 3, 0], 38),
    gaze("reprise-before", "回弧 · 天亮之前", repriseStops.before),
    gaze("reprise-line", "回弧 · 一线金", repriseStops.line),
    gaze("reprise-dawn", "回弧 · 天亮了", repriseStops.dawn),
    camera("reprise-gallery", "回弧 · 归廊", station(130, 0.7, 2.62), station(142, 0.8, 4.25), 68),
  ]
}
