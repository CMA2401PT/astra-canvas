import {
  Form,
  abs,
  atan2,
  bell,
  clamp,
  contour,
  cos,
  hypot,
  max,
  mix,
  pow,
  sin,
  smooth,
  sq,
  type Q,
} from "../atelier.ts"
import { screen, tone } from "./enamel.ts"

export const axis = 840
// 额顶至下颌的截面。半宽、耳侧深度、面部前缘、后脑。
// 眼眶内收，下眼睑下方提起一块很薄的颧面，鼻尖和唇线各有自己的高点。
const skull = contour([
  [89, 0.8, 97, 99, 94],
  [98, 40, 99, 135, 62],
  [117, 72, 106, 168, 35],
  [150, 104, 111, 191, 12],
  [185, 117, 111, 204, 3],
  [221, 120, 109, 205, 1],
  [253, 116, 111, 202, 5],
  [278, 112, 111, 201, 8],
  [300, 107, 112, 202, 16],
  [322, 99, 114, 201, 26],
  [339, 90, 118, 199, 43],
  [352, 79, 124, 193, 61],
  [365, 63, 130, 188, 83],
  [378, 44, 137, 183, 103],
  [391, 24, 145, 179, 122],
  [399, 11, 152, 173, 141],
  [403, 5, 155, 166, 150],
  [404, 0.75, 157, 159, 155],
])
function features(d: number, v: number) {
  const bridge = smooth(283, 322, v) * smooth(358, 338, v)
  const nose = max(0, 1 - abs(d) / mix(8, 14, bell(v, 341, 9)))
  return (
    -8.4 * bell(d, 51, 34) * bell(v, 300, 15) +
    3.7 * bell(d, 53, 44) * bell(v, 279, 9) +
    2.8 * bell(d, 61, 32) * bell(v, 320, 15) +
    bridge * nose * (8.2 + 8.6 * bell(v, 341, 7)) +
    3.05 * bell(d, 0, 21) * (bell(v, 369, 3.4) + 0.77 * bell(v, 375.6, 3.2)) -
    2.4 * bell(d, 0, 11) * bell(v, 382, 3.7)
  )
}
export function faceAt(u: number, v: number) {
  const d = abs(u - axis)
  const [width, base, n] = skull(v)
  return mix(base, n, pow(max(0.001, 1 - sq(d / width)), 0.39)) + features(d, v)
}
const eyebrow = contour([
  [749, 267, 0],
  [765, 269.5, 0.6],
  [789, 275, 1.5],
  [812, 283, 1.1],
  [818, 286, 0],
])
const crease = contour([
  [751, 290, 0],
  [765, 285, 0.58],
  [783, 285.6, 0.85],
  [800, 290, 1.08],
  [813, 300, 0.65],
  [819, 307, 0],
])
const lash = contour([
  [738, 290, 290],
  [743, 290.8, 293.2],
  [749, 291, 298],
  [752, 290, 301.25],
  [758, 288.8, 301.5],
  [763, 288.2, 297.8],
  [766, 288, 297.2],
  [770, 288.3, 297.15],
  [778, 289, 298.3],
  [788, 291, 299.8],
  [798, 294.5, 301.5],
  [808, 300.4, 304],
  [815, 307.4, 307.4],
])
const openEye = contour([
  [755, 296, 296],
  [761, 296, 304],
  [767, 296, 309.4],
  [774, 296.2, 312.1],
  [786, 297.5, 313.3],
  [796, 299.5, 313.1],
  [805, 302.3, 311.1],
  [811, 305.4, 309.35],
  [815, 307.4, 307.4],
])
const alongBrow = (x: number) => eyebrow(x)[0]
function faceInk(u: number, v: number, h: number) {
  const d = abs(u - axis),
    q = axis - d,
    x = q + (u > axis ? 0.3 : 0)
  const [r, side] = skull(v)
  if (h < side + 8 || d > r - 2.05) return "key"
  const t = d / r
  if (t > 0.955) return "iron"
  if (v > 365.5 && v < 383 && d < 25) {
    const lip = 372.4 - 4.74 * sq(d / 21.5)
    if (abs(v - lip) < 0.67 + 0.45 * sq(d / 21) && d < 21.4) return d > 12 ? "graphite" : "smoke"
    if (abs(v - lip) < 1.65 && d < 20) return "plaster"
    if (v > 376.1 && abs(v - 379.65 + d * 0.3) < 0.56 && d < 10) return "ash"
  }
  if (v >= 317 && v <= 357) {
    if (d < 0.83 && v > 349) return v > 355 ? "smoke" : "grain"
    if (d < 0.63 && v > 329 && v < 348) return "linen"
    const a = v - 321 - d * 0.94
    if (u > axis && a > -2.5 && a < 3 && d < 21 && v < 339) return a < 0 ? "ash" : "plaster"
    if (u < axis && abs(a - 5) < 1.6 && d < 12) return "linen"
    if (u > axis && d < 9 && v > 332 + d * 0.63 && v < 350 - d * 1.2) return "snow"
  }
  if (v > 259 && v < 327) {
    if (x >= 749 && x < 818) {
      const [y, w] = eyebrow(x)
      if (abs(v - y) < w + 0.42) return d < 63 ? "kohl" : "ink"
      if (abs(v - y) < w + 1.5) return "ash"
    }
    if (x >= 751 && x < 819) {
      const [y, w] = crease(x)
      if (abs(v - y) < w) return "ebon"
      if (v > y - 1.8 && v < y + 8) return v < y ? "linen" : "plaster"
    }
    if (x > 744 && x < 822 && v > 291 && v < 317) {
      const [a, b] = openEye(x)
      if (abs(v - b) < 1.12 && x > 760 && x < 803) return d > 49 ? "charcoal" : "grey"
      for (let i = 0; i < 5; i++) {
        const x0 = 764.1 + 4.37 * i,
          y0 = openEye(x0)[1]
        const dy = v - y0
        if (dy >= -1 && dy <= 4.7 - 0.33 * i && abs(x - x0 + dy * (0.96 - 0.11 * i)) < 1.15 - 0.12 * dy)
          return i === 4 ? "smoke" : "ebon"
      }
      if (v > 299 && v < b + 3 && v >= a && x < 799) return "linen"
      if (x > 811 && v < 308 && v > 286 + (x - 804) * 1.24) return "plaster"
    }
  }
  // 两颊和额前的排线沿斜向交叉。给眼白和鼻尖留未着墨的纸色。
  let k = 15.0 - 1.58 * pow(t, 3) - 0.72 * bell(d, 69, 37) * bell(v, 320, 16)
  k -= 1.1 * bell(d, 44, 39) * bell(v, 282, 13)
  if (v < 267) k -= 0.78
  if (v > 386) k -= 0.45
  if (t > 0.855) k -= smooth(0.855, 0.956, t) * 4.25
  if (v < 324 && abs(v - alongBrow(q)) < 7) k -= 0.28
  const a = screen(u + 0.2 * (v - 323), v * 0.88, 0.45, 5.2)
  if (k < 14.5 && a) k -= 0.72
  if (k > 14.55 && screen(u, v, 0.36, 5.1)) k += 0.76
  return tone(k)
}

function cornea(u: number, v: number, _h: number) {
  const left = u <= axis
  const q = axis - abs(u - axis)
  const [a, b] = openEye(q)
  if (v < a - 0.7 || v > b + 0.2 || q <= 755 || q >= 815) return
  const dx = q - (left ? 788.2 : 788.4),
    dy = v - 299.15
  const r = hypot(dx, dy * 1.04),
    f = v - a
  const e = b - v
  if (e < 0.82 && q < 802.5) return q < 781 ? "kohl" : "charcoal"
  if (v > 312.1 && e < 1.25 && q < 804) return "smoke"
  if (r < 16.75) {
    if (r > 15.1 || f < 1.24) return "pupil"
    const flare = hypot(dx + (left ? 1.6 : -0.5), dy - 1.38)
    if (flare < 1.38) return "light"
    if (flare < 2.15) return "bead"
    if (hypot(dx - (left ? 7.1 : -8.5), dy - 6.6) < 0.98) return "jade5"
    if (sq(dx / 4.25) + sq((dy - 1.25) / 6.23) < 1) return "pupil"
    const ray = atan2(dy, dx)
    const flicker = sin(36 * ray + 0.03 * u) + sin(49 * ray - 1.2)
    let k = clamp((dy + 1.75) * 0.336 + (0.24 * dx) / 16 + flicker * 0.36, 0, 5)
    if (r > 13.7) k -= 0.9
    if (abs(dy - 11.55 + 0.03 * dx * dx) < 1.15 && v > 306) k += 1.3
    return "jade" + Math.round(clamp(k, 0, 5))
  }
  if (f < 2) return "grey"
  if (f < 3.9 || q < 761) return "plaster"
  return v < 303 ? "under" : "snow"
}

function eyes(g: Form) {
  const enamel = g.ink("cornea", "玻璃虹膜 · 明暗弧与放射纹", "jade3", cornea)
  for (const s of [-1, 1]) {
    const x = (q: number) => axis + s * (axis - q)
    const eye = (q: number, v: number) => faceAt(x(q), v) + 1.9 + 3.6 * bell(q, 788, 17) * bell(v, 302, 11)
    const id = s < 0 ? "left" : "right"
    // 眼球是嵌在凹面上的独立曲面。下睑收口，眼缘两端回到皮肤。
    g.skin(
      id + "-glass",
      enamel,
      50,
      11,
      (t, w) => {
        const q = 755.13 + 59.74 * t,
          [a, b] = openEye(q)
        const v = mix(a, b, w)
        const r = smooth(0, 0.25, w) * smooth(1, 0.8, w)
        return [x(q), v, mix(faceAt(x(q), v) - 0.45, eye(q, v), r)]
      },
      { name: "鸢尾石与瞳孔" },
    )
    g.volume(
      id + "-lash",
      "key",
      54,
      12,
      (t, a) => {
        const q = 738 + 77 * t,
          [top, base] = lash(q),
          edge = openEye(q)[0]
        const hi = q < 764 ? base : q < 773 ? mix(base, edge + 1, smooth(764, 773, q)) : edge + 1.1
        const v = mix(top, max(top + 0.25, hi), (1 + sin(a)) / 2)
        const h = faceAt(x(q), v) + mix(3, 5.15, bell(q, 787, 21)) * (0.7 + 0.74 * cos(a))
        return [x(q), v, h]
      },
      "上睫与眼尾",
    )
    const ink = (q: number, v: number, h: number): Q => [x(q), v, faceAt(x(q), v) + h]
    for (let i = 0; i < 2; i++) {
      const q = 753 + 6.4 * i
      g.trace(
        id + "-fan" + i,
        "key",
        [ink(q + 3, 296, 3.7), ink(q, 292, 5.3), ink(q - 4, 288 - i * 1.7, 4.5)],
        0.32,
      )
    }
    // 上眼线保留一缕斜高光。
    g.trace(id + "-shine", "darkTin", [
      ink(765, 290, 5),
      ink(776, 290.7, 6.5),
      ink(788, 293.2, 7.6),
      ink(795, 295.85, 7.0),
    ])
  }
}

function ear(g: Form, s: number) {
  const id = s === 1 ? "east" : "west"
  const shape = (u: number, v: number, h: number): Q => [axis + u * s, v, h]
  g.ball(id + "-helix", "kohl", shape(114, 291, 97), [20, 37, 14])
  g.ball(id + "-inner", "ash", shape(114, 291, 103), [16.4, 34, 12])
  g.trace(
    id + "-outline",
    "milk",
    [shape(110, 315, 114), shape(125, 295, 112), shape(128, 275, 108), shape(120, 265, 109), shape(106, 273, 113)],
    2.5,
  )
  g.trace(
    id + "-fold",
    "smoke",
    [shape(116, 303, 114), shape(113, 296, 115), shape(120, 281, 114), shape(114, 276, 114)],
    2.24,
  )
}

export function visage() {
  const g = new Form()
  const enamel = g.ink("ivory", "白瓷 · 面颊与眉眼", "milk", faceInk)
  g.volume(
    "cranium",
    enamel,
    105,
    124,
    (t, a) => {
      const v = mix(89, 404, t),
        [r, edge, n, back] = skull(v)
      const x = sin(a) * r,
        c = cos(a)
      const h = c > 0 ? mix(edge, n, c ** 0.78) + smooth(0, 0.43, c) * features(abs(x), v) : mix(edge, back, -c)
      return [axis + x, v, h]
    },
    "面骨 · 额顶至下颌",
  )
  ear(g, -1)
  ear(g, 1)
  eyes(g)
  return g
}
