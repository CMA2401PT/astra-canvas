import type { Point } from "astra-canvas"
import { clamp, Joinery, offset, seq } from "../craft.ts"
import { bead, spline, sweep, thread, weave } from "./tailor.ts"

const lift = .185, turn = .128
const c = Math.cos(lift), s = Math.sin(lift), u = Math.cos(turn), v = Math.sin(turn)
export function tilt(x: number, y: number, z: number): Point {
  const r = x * c - y * s
  return [.35 + r * u - z * v, 67.56 + x * s + y * c, .19 + r * v + z * u]
}

// 下颏、下颌、颧骨、颞骨、顶骨各自有独立的前后和宽度。
const profile = [
  [-5.02, 2.84, 1.89, .64], [-4.77, 3.44, .45, 1.46],
  [-4.38, 3.63, -1.02, 2.05], [-3.71, 3.58, -2.5, 2.66],
  [-3.08, 3.82, -3.42, 3.02], [-2.54, 3.88, -4.06, 3.31],
  [-1.87, 3.97, -4.48, 3.57], [-1.39, 3.91, -4.7, 3.76],
  [-.83, 3.97, -4.85, 3.86], [-.1, 4.02, -4.92, 3.94],
  [.7, 4.18, -4.99, 4.03], [1.56, 4.05, -4.94, 4.05],
  [2.47, 3.8, -4.63, 3.76], [3.39, 3.21, -4.08, 3.24],
  [4.3, 2.24, -3.04, 2.46], [5.04, 1.08, -1.97, 1.42], [5.34, -.22, -.6, .26],
]
const bell = (v: number, w: number) => Math.exp(-((v / w) ** 2))
function brow(y: number, z: number) {
  const q = Math.abs(z)
  const nose = 1.04 * bell(y + 1.17, .57) * bell(z, .54) +
    .53 * bell(y + .66, 1.17) * bell(z, .4) + .32 * bell(y + 1.54, .29) * bell(q - .53, .28)
  const temple = -.29 * bell(y - .13, .5) * bell(q - 1.69, .94) +
    .23 * bell(y + .88, .74) * bell(q - 2.19, .8)
  const lips = .23 * (bell(y + 2.54, .19) + bell(y + 3.06, .18)) * bell(z, .89)
  return nose + temple + lips
}
function section(t: number, a: number) {
  const [y, front, back, r] = spline(profile, t)
  const z = r * Math.sin(a), h = Math.cos(a)
  const x = (front + back + h * (front - back)) / 2 + (h < 0 ? 0 : brow(y, z))
  return tilt(x, y, z)
}
function onFace(y: number, z: number, gap = 0): Point {
  let a = 0, b = 1
  for (let i = 0; i < 15; ++i) {
    const mid = (a + b) / 2
    if (spline(profile, mid)[0] < y) a = mid
    else b = mid
  }
  const [, front, back, r] = spline(profile, a)
  const x = (front + back + Math.sqrt(clamp(1 - (z / r) ** 2)) * (front - back)) / 2
  return tilt(x + brow(y, z) + gap, y, z)
}
function eye(g: Joinery, side: number) {
  const point = (t: number, h: number, r = .13): Point => onFace(h, side * (.68 + 2.02 * t), r)
  const top = (t: number) => .05 + .1 * t + .39 * Math.sin(t * Math.PI)
  const bottom = (t: number) => .05 + .1 * t - .19 * Math.sin(t * Math.PI)
  // 受光侧的虹膜和眼白都服从眼眶的弯曲。
  for (let i = 0; i < 4; ++i) {
    const p = seq(10, t => point(t, bottom(t) + (i + .5) / 4 * (top(t) - bottom(t)), .09))
    thread(g, "sclera-" + i, "chalk", p, .085, .24)
  }
  for (let i = 0; i < 5; ++i) {
    const t = .45 + .065 * (i - 2)
    thread(g, "iris-" + i, i === 2 ? "ink" : "iris", [point(t, bottom(t) + .08, .23), point(t, top(t) - .02, .23)], .093, .19)
  }
  thread(g, "lid", "tea", seq(12, t => point(t, top(t), .23)), .1, .24)
  thread(g, "crease", "blush", seq(9, t => point(t, top(t) + .25, .04)), .057)
  thread(g, "lash", "tea", [point(.76, top(.76), .23), point(1, .18, .29), point(1.07, .24, .44)], .08, .42)
  thread(g, "wing", "tea", [point(.87, .28, .21), point(1.09, .19, .26), point(1.18, .4, .16)], .067, .342)
  thread(g, "lash-tip", "tea", [point(.81, top(.81), .25), point(.98, .38, .55)], .052)
  thread(g, "lower", "blush", seq(10, t => point(t, bottom(t) - .09, .13)), .051)
  thread(g, "brow", "shadow", seq(9, t => point(t * 1.14, 1.02 + .25 * Math.sin(3.4 * t), .036)), .109, .064)
  bead(g, "glint", "flame", point(.37, .28, .35), [.05, .079, .068])
}
function ear(g: Joinery, side: number) {
  const e = (x: number, y: number, z: number) => tilt(x, y, z * side)
  bead(g, "ear", "clay", e(-.43, -.96, 3.69), [.84, 1.22, .55])
  bead(g, "concha", "blush", e(-.45, -.95, 4.08), [.5, .68, .23])
  thread(g, "helix", "shell", [
    e(.1, -.78, 4.28), e(.06, -.32, 4.19), e(-.27, .04, 4.08), e(-.83, .02, 4.07), e(-1.21, -.39, 4.11),
    e(-1.17, -.95, 4.07), e(-.71, -1.63, 4.02), e(-.25, -1.95, 4.01),
  ], .14)
  thread(g, "fold", "clay", [e(-.77, -.34, 4.21), e(-.53, -.64, 4.31), e(-.86, -1.15, 4.19), e(-.56, -1.48, 4.15)], .094)
  const pin = e(-.23, -1.8, 4.12)
  bead(g, "stud", "braid", pin, [.27, .27, .24])
  thread(g, "hook", "thread", [pin, offset(pin, [-.43, -1.17, .16])], .065, .459)
  bead(g, "pendant", "azure", offset(pin, [-.43, -1.24, .16]), [.215, .316, .215])
}

export function portrait(g: Joinery) {
  sweep(g, "neck", "clay", [
    [0, 56.8, 0, 2.73, 2.45], [.12, 59.44, 0, 2.14, 2.03], [.19, 61.64, 0, 1.87, 1.86], [.34, 64.25, 0, 2.59, 2.51]
  ], { sides: 24 })
  weave(g, "complexion", "shell", 58, 72, section)
  for (const side of [-1, 1]) {
    const half = g.group(side < 0 ? "l" : "r")
    eye(half, side)
    ear(half, side)
    thread(half, "nostril", "blush", seq(5, t => onFace(-1.73 + .056 * Math.sin(t * Math.PI), side * (.26 + t * .42), .04)), .075)
  }
  thread(g, "nose-light", "shell", seq(9, t => onFace(-1.49 + .78 * t, 0, .012)), .044, .54)
  thread(g, "lips", "rose", seq(18, t => {
    const z = 1.07 * (t * 2 - 1)
    return onFace(-2.72 + .12 * z * z + .056 * Math.cos(5 * z), z, .09)
  }), .105, .306)
  thread(g, "lower-lip", "blush", seq(12, t => onFace(-2.96 + .2 * (2 * t - 1) ** 2, .84 * (2 * t - 1), .092)), .109, .104)
}
