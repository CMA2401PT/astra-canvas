import {
  Form,
  sin,
  cos,
  min,
  max,
  mix,
  abs,
  clamp,
  PI,
  sq,
  contour,
  smooth,
  pow,
  bell,
  sqrt,
  sample,
  type Q,
} from "../atelier.ts"
import { tone } from "./enamel.ts"
import { fall, type Wash } from "./strand.ts"

// 经纬在曲面上朝两个相反的方向倾斜，网点随亮度改变面积。
function textile(u: number, v: number, light: number, period = 6, contrast = 5.77) {
  const s = (2 * PI) / period
  const tint = 0.5 * cos(s * (u - v)) + 0.5 * cos(s * (u + v))
  const k = clamp(light / 16)
  return tone(light + contrast * tint * (1 - 0.42 * sq(2 * k - 1)) + 0.6 * sq(tint))
}
const arc = contour([
  [0, 412, 779, 39, 29],
  [26, 404, 777, 39, 27],
  [48, 404, 769, 52, 32],
  [63, 426, 759, 64, 36],
  [111, 448, 739, 82, 44],
  [154, 445, 692, 86, 64],
  [183, 448, 659, 92, 66],
  [221, 464, 583, 96, 73],
  [246, 467, 546, 97, 88],
  [262, 471, 526, 98, 91],
  [280, 486, 506, 99, 96],
  [283, 495, 496, 100, 100],
])
const axis = (v: number) => 840 + 5.23 * smooth(412, 614, v)
const seam = (d: number) => 454 + 1.485 * min(19, d) + 0.74 * max(0, d - 19) + 0.0016 * sq(max(0, d - 111))
const yoke = (d: number) => 518 + 0.39 * (59 - d) + 0.0056 * sq(59 - d)
const line = (d: number) => d * 0.29 + 480
function back(u: number, v: number) {
  const d = abs(u - axis(v))
  return -47 + bell(d, 40, 67) * 8 + bell(v, 432, 42) * 24
}
function torso(u: number, v: number) {
  const d = abs(u - axis(v)),
    [top, base] = arc(d)
  const extent = sqrt(max(0, (283 - d) / 283))
  const t = clamp((v - top) / (base - top))
  const a = pow(4 * t * (1 - t), 0.33),
    b = 1 - smooth(495, 745, v)
  const radius = pow(max(0, 1 - sq(d / 283)), 0.64)
  const c = (1 - smooth(90, 205, d)) * bell(v, 463, 60)
  const front = 16 + 66 * b - 18 * sq(t) - 19 * smooth(104, 239, d)
  const wing = 23 * bell(d, 178, 47) * bell(v, 481, 44)
  const pinch = 17 * bell(d, 153, 39) * bell(v, 504, 56)
  const shape = 12.64 * bell(d, 69, 53) * bell(v, 565, 52) + 13 * bell(d, 0, 30) * bell(v, 481, 27)
  const ridge = 6.4 * bell(seam(d), v, 6) - 9 * bell(seam(d) + 8, v, 6.2) + 3.62 * bell(d, 109, 8)
  const folded = (5.48 * cos(0.129 * d + 0.024 * v) - 14) * smooth(520, 670, v) * smooth(30, 164, d)
  const rim = mix(-24, 5, extent) + 31 * bell(v, 438, 54) + 9 * c
  const mid = back(u, v)
  return mix(rim, mid + (front + wing - pinch + shape + folded + ridge - mid) * radius, a)
}
function jacket(g: Form) {
  const robe = g.ink("jacquard", "渐变提花 · 斜纹与银线", "smoke", (u, v, h) => {
    const x = axis(v),
      d = abs(u - x),
      [top, base] = arc(d)
    if (h < back(u, v) + 2 || v > base - 2) return tone(1.83 + cos(0.23 * d + 0.045 * v))
    if (h < -16) return "graphite"
    if (v < top + 1.24) return "key"
    if (v < top + 2.6) return d > 134 ? "cream" : "ink"
    const fold = seam(d)
    const rim = abs(v - fold)

    const ribbon = yoke(d)
    const trim = d - 81 - 0.00388 * sq(v - 613)

    const hand = d - 187 + 0.3 * (v - 513)

    if (rim < 2.18 && v > 456 && d < 145) return "key"
    if (v < fold) {
      if (v < 455 && d < 111) {
        if (abs(v - line(d) + 50) < 1.46) return "key"
        if (abs(v - line(d) + 46.24) < 1.5) return "pewter"
        if (v < line(d) - 52.3) return textile(u, v, 5.99 - 0.021 * (v - 420))
      }
      if (d > 123) {
        const shoulder = 458 + 0.154 * (d - 122) + 0.0088 * sq(d - 157)
        const arch = v - 536 + 0.81 * (d - 165) - 0.0065 * sq(173 - d)
        if (arch > 6) {
          if (arch < 8.37) return "charcoal"
          const glow = 8 * bell(arch, 12, 4)
          return textile(u, v, 1.49 + glow + 1.26 * bell(hand, 1, 9), 6.04, 3.38)
        }
        if (arch > 1 && arch < 4) return "key"
        if (v > shoulder + 12) {
          if (v - shoulder < 16) return "ink"
          if (v - shoulder < 18) return "cream"
        }
        let light = 12.76 - 4 * sq((v - 459) / 55) - 2.8 * smooth(178, 227, d) - 4.8 * bell(d, 137, 11)
        light -= 3.03 * bell(arch, -2, 4)
        return textile(u, v, light, 6, 7.64)
      }
      if (rim < 5.32 && v > 465) return "cream"
      if (rim < 7.53 && v > 476) return "pewter"
      const crease = 451 + 0.0084 * sq(d - 103) - 0.009 * sq(d)
      return textile(
        u,
        v,
        9.91 + 3.6 * bell(v, fold - 13.2, 8.4) - 3.9 * bell(v, crease, 7) - 3.56 * bell(d, 113, 18),
      )
    }
    if (d < 60 && v < ribbon - 3) {
      if ((d < 9 && v < 505) || (v < 496 && v > 494 - 0.71 * d && v < 501 - 0.71 * d)) return "key"
      if (v < 504 - 0.71 * d) return "ash"
      if (d < 3.68 && v < 535.5) {
        if (d < 1.04) return "snow"
        return "kohl"
      }
      return textile(u, v, 12.96 - 2.75 * bell(v, 545, 19), 6.13, 6.11)
    }
    if (d < 61 && abs(v - ribbon) < 4.33) {
      const r = abs(v - ribbon)
      if (r > 2.81) return "charcoal"
      return r < 1.18 ? "snow" : "linen"
    }
    if (v > 540 && d < 26) {
      if (v > 555 && v < 624) {
        const r = v < 582 ? 7.52 * max(0, 1 - abs(v - 570) / 11) : 21 * max(0, 1 - abs(v - 600) / 22)
        if (abs(d - r) < 2.71) return "key"
        if (d < r) return textile(u, v, 4.66 + 3 * bell(v, 567, 15))
      }
      if (v > 621 && v < 682) {
        if (d < 1) return tone(mix(10.5, 3.2, smooth(630, 682, v)))
        if (d < 2.41) return "key"
      }
    }
    let k = 11.63 - 9.7 * smooth(540, 680, v) - 3.22 * smooth(91, 165, d) + 1.72 * bell(v, 549, 44)
    k += 0.94 * cos((d + 0.29 * v) * 0.14)
    if (v > 551 && abs(trim) < 1.37) k += 3.68
    if (v > 551 && abs(trim - 2.87) < 1.1) k -= 3.21
    if (v > 628 && d > 124) k -= 1.8
    return textile(u, v, k, 6, 6.87)
  })
  g.volume(
    "robe",
    robe,
    144,
    92,
    (t, a) => {
      const q = (t * 2 - 1) * 283,
        [top, base] = arc(abs(q))
      const v = mix(top, base, 0.5 - 0.5 * cos(a)),
        u = q + axis(v)
      const z = torso(u, v)
      const h = sin(a) >= 0 ? z : mix(z, back(u, v), pow(-sin(a), 0.36))
      return [u, v, h]
    },
    "束腰长袍 · 银灰缎面",
  )
}

function collar(g: Form) {
  fall(
    g,
    "neck",
    [
      [330, 804, 876, 85, 42, 0],
      [355, 796, 884, 91, 52, 0],
      [393, 790, 890, 87, 46, 0],
      [421, 788, 892, 76, 40, 0],
      [460, 776, 904, 55, 30, 0],
      [491, 750, 930, 31, 25, 0],
    ],
    (b, u, v, h) => {
      const d = abs(u - axis(v))
      if (b.edge < 2.26 || h < 63 || (v > 416 && d < 6.2)) return "key"
      if (v < 402) return tone(2.12 + 1.96 * sq(b.side))
      if (v > 430 && abs(v - 457 + d) < 2.16) return "pewter"
      return textile(u, v, 2.02 + 2.2 * bell(v, 399, 22), 6, 2.2)
    },
    "内领",
    28,
  )
  for (const side of [-1, 1]) {
    const code = side === -1 ? "left" : "right"
    // 两片立领顺下颌弯折，领尖在胸针后方交错。
    const lip = (d: number) => 427 - 0.84 * d + 0.047 * sq(d - 19) * smooth(49, 10, d) * 0.13
    const sole = (d: number) => 451 - 0.35 * d - 0.0091 * sq(d)
    const shader = g.ink(code + "-fold", "银领 · 鱼骨纹", "pewter", (u, v, h) => {
      const d = abs(u - axis(v)),
        l = v - lip(d),
        f = sole(d) - v
      if (d > 50 || l < 1 || f < 0.93 || d < 2.1) return "key"
      if (d < 4.12 || d > 48 || l < 2.96 || f < 2.95) return "cream"
      if (d > 45 || l < 5.43 || f < 4.33) return "iron"
      if (h < 87) return "key"
      return textile(u, v, 10.19 - 3.27 * sq(d / 52) + 0.91 * cos(l * 0.41), 6.77, 6.43)
    })
    g.volume(
      code + "-collar",
      shader,
      25,
      32,
      (t, a) => {
        const d = 1 + t * 50.45,
          v = mix(lip(d), sole(d), 0.5 - 0.5 * cos(a))
        return [axis(v) + side * d, v, 136 - 42 * sq(d / 52) - 0.3 * (v - 425) + 9.92 * sin(a)]
      },
      "立领 · " + (side === 1 ? "右" : "左"),
    )
    const trim = (v: number) => (v < 582 ? 8 * max(0, 1 - abs(v - 570) / 11) : 21 * max(0, 1 - abs(v - 600) / 22))
    const stitch = (v: number): Q => {
      const u = axis(v) + side * trim(v)
      return [u, v, torso(u, v) + 1.8]
    }
    g.wire(
      code + "-diamond",
      "rim",
      [559, 570, 581, 600, 622].flatMap((v, i, vs) =>
        i < 4 ? sample(6, (t) => stitch(mix(v, vs[i + 1], t))).slice(0, 6) : [stitch(v)],
      ),
      1.21,
      "镶边 · 双菱",
    )
    const lapel = (d: number): Q => {
      const v = seam(d),
        u = axis(v) + side * d
      return [u, v, torso(u, v) + 1.63]
    }
    g.wire(
      code + "-welt",
      "graphite",
      sample(45, (t) => lapel(1 + 144 * t)),
      2.18,
      "滚边 · 墨线",
    )
    g.wire(
      code + "-edge",
      "under",
      sample(44, (t) => {
        const [u, v, h] = lapel(3 + 133 * t)
        return [u, v - 3.7, h - 0.1] as Q
      }),
      0.73,
      "滚边 · 银线",
    )
  }
  const clasp: Wash = ({ side, height, edge, width, t }, _u, _v) => {
    if (height < 0.26 || edge < 1.39) return "key"
    if (edge < 2.26) return "rim"
    if (edge < 3.54) return "ink"
    if (width < 5) return tone(2.6 + 2.63 * side)
    return tone(2.26 + 4.86 * sq(t) + 1.44 * side)
  }
  fall(
    g,
    "pin",
    [
      [424, 839, 841, 128, 3, 0],
      [432, 835, 845, 133, 6, 0],
      [449, 823, 857, 134, 8, 1],
      [461, 837, 843, 121, 5, 0],
      [483, 837, 844, 111, 5, 0],
      [496, 841.4, 842, 98, 0.45, 0],
    ],
    clasp,
    "胸针 · 晷针",
    41,
  )
  g.trace(
    "chain",
    "shale",
    [
      [840, 451, 140],
      [841, 462, 130],
      [842, 485, 117],
      [843, 520, 97],
      [843, 532, 93],
    ],
    1.04,
  )
}
export function mantle() {
  const g = new Form()
  jacket(g)
  collar(g)
  return g
}
