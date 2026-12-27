import {
  Form,
  abs,
  clamp,
  sq,
  cos,
  smooth,
  bell,
  sin,
  max,
  min,
  mix,
  flow,
  hypot,
  sample,
  sqrt,
  tau,
  type Q,
} from "../atelier.ts"
import { tone, reed } from "./enamel.ts"
import { sweep, type Spiral, type Wash } from "./strand.ts"

// 角尖略向后收。每一截的末端卷起，下一截从上一截露出。
const hornRibs: [number, number, number, number, number][] = [
  [666, 14, 166, 0.4, 0.6],
  [685, 14, 169, 4.1, 6],
  [698.2, 26, 175, 9.76, 12],
  [702.3, 46, 183, 15.15, 17],
  [700.2, 69, 188, 20.55, 22],
  [687.7, 91, 187, 23.67, 26],
  [673.5, 118, 178, 29.9, 30],
  [673.9, 147, 167, 32.7, 34],
  [691, 171, 157, 31.33, 33],
  [709, 190, 145, 30.24, 31],
  [724, 211, 129, 25, 27],
  [736, 223, 123, 18, 18],
]
function horn(g: Form, sign: number) {
  const id = sign > 0 ? "l-horn" : "r-horn"
  const f = flow(hornRibs)
  function cut(t: number) {
    const a = f((t - 0.0001) / 11),
      b = f((t + 0.0001) / 11)
    const [x, v, h, w, d] = f(t / 11),
      m = hypot(b[0] - a[0], b[1] - a[1]) || 1
    return { x, v, h, w, d, u: (b[1] - a[1]) / m, y: (a[0] - b[0]) / m }
  }
  function ring(i: number, t: number, a: number): Q {
    const end = i + t
    const warp = smooth(0, 3, end) * smooth(11, 8, end)
    const s = sin(a),
      c = cos(a)
    const r = cut(end + warp * (0.255 * (1 - c) - 0.125 * s))
    const lip = warp * (0.082 * max(0, 1 - abs(t - 0.89) / 0.11))
    const w = (r.w * (1 + lip) + 0.17) * s
    const u = r.x + w * r.u
    const v = r.v + w * r.y
    return [sign === 1 ? u : 1670 - u, v + (sign > 0 ? 0 : 0.39 * sin(i + t)), r.h + r.d * (1 + lip) * c]
  }
  for (let i = 0; i < 11; i++) {
    const label = id + "-" + i
    const ends = sample(48, (t) => ring(i, 0, t * tau))
    function seam(u: number, v: number, h: number) {
      let dd = Infinity
      for (let k = 0; k < 48; k++) {
        const p = ends[k],
          q = ends[k + 1]
        const du = q[0] - p[0],
          dv = q[1] - p[1],
          dh = q[2] - p[2]
        const a = u - p[0],
          b = v - p[1],
          c = h - p[2]
        const t = clamp((a * du + b * dv + c * dh) / (sq(du) + sq(dv) + sq(dh) + 0.0001))
        dd = min(dd, sq(a - du * t) + sq(b - dv * t) + sq(c - dh * t))
      }
      return sqrt(dd)
    }
    const a = cut(i),
      b = cut(i + 1)
    const scale = 1 / max(0.001, sq(b.x - a.x) + sq(b.v - a.v))
    const p = g.ink(label, "嵌银角 · 第 " + (i + 1) + " 节", "linen", (u, v, h) => {
      const x = sign > 0 ? u : 1670 - u
      let t = clamp(((x - a.x) * (b.x - a.x) + (v - a.v) * (b.v - a.v)) * scale, -0.15, 1.36)
      const n = cut(i + t)
      const d = (x - n.x) * n.u + (v - n.v) * n.y
      const s = d / max(n.w, 0.9),
        c = (h - n.h) / max(0.93, n.d)
      const bias = smooth(0, 3, i + t) * smooth(11, 8, i + t) * (0.255 * (1 - c) - 0.125 * s)
      t -= bias
      const radius = n.w * (1 + 0.09 * bell(t, 0.935, 0.134))
      const edge = radius - abs(d)
      const shadow = -s - 0.47 + 0.31 * smooth(3, 6, i + t)
      if ((edge < 1.25 && c < 0.38) || (i === 0 && t < 0.11)) return "key"
      const line = seam(u, v, h)
      if ((line < 1.66 && i > 0) || c < -0.74) return c < -0.4 ? "graphite" : "key"
      if ((edge < 2 && c < 0.56) || (i === 0 && c < 0)) return "charcoal"
      if (line < 2.56 && i > 0) return shadow > 0.11 ? "ink" : "snow"
      const weave = reed(x, v, 1, 4.25) < 0.53 || reed(x, v, -1, 5.4) < 0.64
      let base = 15.5 - 2.2 * abs(s) - 4 * smooth(0.5, -0.11, c)
      if (c < 0.26) base -= 2.47
      if (shadow > -0.07 && i > 4) {
        const k = smooth(4.7, 7.62, i + t) * smooth(-0.13, 0.03, shadow)
        base = mix(base, 4.4 + 1.8 * sq(s), k)
      }
      if (c < -0.19) base -= 3
      if (weave) base += base >= 9 ? -2.96 : 3.15
      if (abs(s + 0.18) < 0.18 && c > 0.52) base += 1
      if (line < 4 && i >= 3) base -= 1.15
      return tone(base)
    })
    g.skin(label, p, 10, i < 2 ? 18 : 38, (t, w) => ring(i, t, tau * w), {
      loop: true,
      caps: i === 0 || i === 10,
      name: "角骨 · " + (i + 1),
    })
  }
}

// 六条相互穿插的锻带，绕着同一颗轴心转动。根部收在弧下，外缘再向正面翻出。
function rosette(g: Form, sign: number) {
  const tag = sign === 1 ? "l-" : "r-"
  const x = sign === 1 ? 693.3 : 982.1,
    y = sign === 1 ? 243 : 238.6,
    h = 193.4
  const local = (u: number, v: number, d: number): Q => [x + u * sign, y + v, d + h]
  const disk = (id: string, fill: string, w: number, d: number, k: number) => {
    g.volume(tag + id, fill, 8, 38, (t, a) => {
      const r = w * sqrt(max(0.001, 1 - sq(2 * t - 1)))
      return local(r * cos(a), r * 1.14 * sin(a), k + (2 * t - 1) * d)
    })
  }
  disk("bail", "key", 26, 25, -21)
  disk("shadow", "key", 29, 10, -3.2)
  disk("pivot", "darkTin", 8.7, 8, 5)
  const front: Wash = ({ t, side, height, width, edge }, u, v) => {
    const s = side * sign
    if (t < 0.066 || edge < 1.18 || (t > 0.946 && height < 0.67) || height < -0.15) return "key"
    if ((edge < 2.18 && s > 0) || (height < 0.18 && t < 0.6)) return "kohl"
    if (t < 0.22 || t > 0.81 || height < 0.24) return tone(3.58 + 3 * height + 1.2 * sin(8 * t))
    const spec = bell(s, -0.24, 0.13) * bell(t, 0.46, 0.25)
    const rim = bell(s, -0.68, 0.07)
    const k = 14.55 + 2.25 * cos(9 * t + 1) - 8.85 * sq(max(0, s)) - 0.96 * sq(s) + 2.48 * rim
    if (spec > 0.56 && width > 4.5) return "light"
    return tone(k + 2 * spec + 0.28 * sin(u * 0.34 + v))
  }
  for (let i = 0; i < 6; i++) {
    const a = ((i + 0.27) * tau) / 6
    const p = (r: number, angle: number, d: number, w: number, z: number, tilt = 0): Spiral => [
      ...local(r * cos(a + angle), 1.14 * r * sin(a + angle), d),
      w,
      z,
      sign * tilt,
    ]
    sweep(
      g,
      tag + "blade-" + i,
      [
        p(1.1, 0.21, 12, 1.9, 2.4),
        p(6, -0.53, 13, 4.94, 5.4, 0.2),
        p(15.7, -0.55, 14.2, 7.1, 7.42, -1.6),
        p(21.4, -0.21, 12, 8.46, 8, -2.3),
        p(22.42, 0.18, 9, 7.96, 7.45, -2.9),
        p(21.8, 0.56, 4, 7.18, 7, -3.65),
        p(17.8, 0.92, 1, 5.66, 6, -2.5),
        p(10.1, 1.32, 0.15, 3.2, 4),
      ],
      { name: "六瓣扣 · " + (i + 1), spans: 27, paint: front, sides: 20 },
    )
  }
  g.ball(tag + "pin", "moon", local(0, 0, 11), [3.1, 3.5, 3.1])
  g.ball(tag + "glint", "light", local(-0.95, -1.21, 13.1), [0.95, 1, 1.3])
  const edge = x + sign * 4.4
  const chain = g.ink(tag + "chain", "耳坠 · 绞银链", "moon", (u, v, z) => {
    if (z < 199 || abs(u - edge) > 1.4 || v % 7 < 1) return "key"
    return v % 7 < 4 ? "ink" : "moon"
  })
  g.wire(
    tag + "spindle",
    chain,
    [
      [edge, y + 23, 188],
      [edge, y + 37, 198],
      [edge, 341, 199],
    ],
    2.34,
  )
  for (const i of [0, 1]) {
    const v = i === 0 ? 302 : 324
    const label = tag + "bead-" + i
    const polish = g.ink(label, "滚圆的银珠", "rim", (u, vv, z) => {
      const a = sign * (u - edge),
        b = vv - v
      if (z < 199 || hypot(a, b * 0.862) > 4.34) return "key"
      if (hypot(a + 1.37, b + 1.4) < 1.8) return "light"
      if (a > 1.32 && a < 2.6) return "smoke"
      return tone(13.34 - 0.86 * b - 1.23 * a)
    })
    g.ball(label, polish, [edge, v, 199], [5.71, 6.27, 5.25])
    g.bar(label + "-ring", "shale", [edge - 2.8, v + 5.2, 196], [edge + 2.8, v + 7.42, 202])
  }
  const pendant = g.ink(tag + "drop", "垂至衣襟的流苏", "milk", (u, v, z) => {
    const d = sign * (u - edge)
    const k = abs(d) / (4.16 + clamp((v - 331) / 48) * 4.52)
    if (k > 0.78 || v < 332.8 || v > 378.55 || z < 197) return "key"
    if (k > 0.63) return "pewter"
    if (d > 1.3 && d < 2.6) return "grain"
    if (k < 0.18 && v < 335) return "rim"
    return d < 0 && d > -2.2 ? "snow" : "linen"
  })
  g.volume(
    tag + "drop",
    pendant,
    9,
    14,
    (t, a) => {
      const r = 4.36 + 4.11 * t
      return [edge + sin(a) * r, 331 + t * 49, 199 + cos(a) * r]
    },
    "银丝流苏",
  )
}

export function diadem() {
  const g = new Form()
  for (const sign of [1, -1]) {
    horn(g, sign)
    rosette(g, sign)
  }
  return g
}
