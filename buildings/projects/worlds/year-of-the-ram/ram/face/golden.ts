import type { Fill, Point } from "astra-canvas"
import { diff, dot, normal, route, tube, type Knot, type Section } from "../forms.ts"

// 左右角沿不同深度兜转。近侧悬在肩胛正上方，远侧从鼻端之外掠过。
const near: Knot[] = [
  [29.5, 41.6, 10, 6.7],
  [22.6, 49.8, 16, 7.6],
  [10, 54.5, 21, 7.9],
  [-4, 54.8, 23, 7.1],
  [-16, 49, 25, 6.7],
  [-21, 39, 26, 6.0],
  [-20, 30.5, 26.5, 5.7],
  [-15, 24.5, 26, 5.2],
  [-6, 22.5, 25, 4.8],
  [2.5, 26, 24, 4.0],
  [4, 33, 23, 3.5],
  [0.8, 38, 22, 2.9],
  [-4.5, 38.4, 22, 2.4],
  [-8.3, 36, 22, 1.9],
  [-8.4, 33.7, 23.6, 1.1],
]
const far: Knot[] = [
  [39, 41, -1, 6.9],
  [45, 51, -7, 7.1],
  [55, 55.8, -12, 7.0],
  [62, 53.7, -13.5, 6.2],
  [68.5, 46, -15.8, 5.6],
  [70.5, 37.8, -17, 5.4],
  [67, 30, -18.7, 5.1],
  [61, 25.6, -20, 4.5],
  [53.4, 26.8, -21.4, 4.1],
  [48, 32, -21, 3.7],
  [48.7, 37, -18, 3.1],
  [52, 38.7, -15, 2.4],
  [54, 36.5, -14, 1.9],
  [53.8, 33.5, -14, 1.2],
]

const pitch = (s: number) => s / 6.3 + (s / 75) ** 2
const horns = [near, far].map((knots) => route(knots, 0.77))
export function goldenHorns() {
  return horns.map((path, i) => {
    const ridges = path.map(({ r, along, ...rest }) => {
      const t = pitch(along) % 1
      return { ...rest, along, r: r * (1 - 0.15 * Math.exp(-((t - 0.5) ** 2) * 44)) }
    })
    return { ...tube(i ? "far" : "near", "casting", ridges, 0.94, 14), params: { horn: i } }
  })
}

function nearest(point: Point, path: Section[]) {
  let best = Infinity
  let index = 0
  for (let j = 0; j < path.length; ++j) {
    const p = path[j].p
    const d = (p[0] - point[0]) ** 2 + (p[1] - point[1]) ** 2 + (p[2] - point[2]) ** 2
    if (d < best) {
      index = j
      best = d
    }
  }
  const s = path[index]
  const offset = diff(point, s.p)
  const slide = dot(offset, s.tangent)
  const u = normal(s.tangent)
  return {
    along: Math.max(0, s.along + slide),
    outward: dot(u, offset) / s.r,
    up: (offset[1] - s.tangent[1] * slide) / s.r,
    near: Math.abs(offset[2] - s.tangent[2] * slide) / s.r,
  }
}

export const casting: Fill = {
  name: "节节生辉",
  preview: "gilt",
  apply({ local, params: { horn } }) {
    const { along, outward, up, near } = nearest(local, horns[horn])
    const n = pitch(along)
    const band = n % 1
    const outside = horn === 0 ? outward : -outward
    const brightness = up * 0.52 + 0.34 * outside + 0.29 * near
    if (Math.abs(band - 0.5) < 0.077) return brightness < -0.16 ? "bronze" : brightness < 0.57 ? "honey" : "ore"
    if (brightness > 0.61) return band > 0.58 && band < 0.8 ? "blaze" : "gilt"
    if (brightness < -0.27) return band > 0.13 && band < 0.29 ? "amber" : band < 0.32 ? "ore" : "honey"
    if (band > 0.59 && band < 0.78) return brightness > 0.28 ? "amber" : "gilt"
    if (band < 0.12 && brightness > -0.02) return "amber"
    return brightness > 0.09 ? "gilt" : "ore"
  },
}
