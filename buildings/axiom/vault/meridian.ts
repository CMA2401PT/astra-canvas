import {
  Form,
  PI,
  rad,
  tau,
  mix,
  sin,
  cos,
  sq,
  abs,
  curve,
  sample,
  hypot,
  round,
  type Q,
  type Path,
} from "../atelier.ts"

function dial(g: Form, sign: number) {
  const side = sign > 0 ? "east-" : "west-"
  // 从绘图纸向上掀起半道刻度盘。下缘回到纸上，上缘的游标向观者倾斜。
  function mark(t: number, d = 0, z = 0): Q {
    const a = t * rad
    return [
      835.5 + sign * cos(a) * (298 + d),
      213.5 + sin(a) * (175 + 0.71 * d),
      -5.4 - 21.8 * sin(a) + d * 0.26 + z,
    ]
  }
  function arc(id: string, color: string, d: number, a: number, b: number, z = 0) {
    g.wire(
      side + id,
      color,
      sample(80, (t) => mark(mix(a, b, t), d, z)),
    )
  }
  arc("rule", "thread", 0, -53, 20)
  arc("tropic", "notch", -23, -47, 23)
  arc("faint", "notch", -47, -62, 41)
  const brush = g.ink(side + "register", "刻度环 · 点线", "tin", (u, v, _h) => {
    const a = (Math.atan2((v - 213.5) / 175, (sign * (u - 835.5)) / 298) * 180) / PI
    if (abs(a) > 42) return "notch"
    const c = abs(Math.round(a * 1.37) - a * 1.37)
    return c < 0.16 ? "tin" : c < 0.32 ? "thread" : "grid2"
  })
  arc("dots", brush, 3.6, -55, 39, 2)
  const sparks = g.ink(side + "sweep", "读数弧 · 偏心", "chrome", (u, v, _h, s) => {
    const a = (Math.atan2((v - 213.5) / 145, abs(u - 835.5) / 253) * 180) / PI
    if (a > 19 && s.random(9) > 0.43) return "notch"
    if (a > 22 || a < -33) return "thread"
    if (abs(round(a / 2) - a / 2) < 0.21) return a < -10 ? "tin" : "chrome"
    return "oxide"
  })
  arc("light", sparks, -44, -43, 31, 5)
  for (let i = -26; i <= 19; i++) {
    const t = i * 2
    const multiple = i % 6 === 0,
      major = i % 3 === 0
    const id = side + "tick-" + (26 + i)
    const l = multiple ? 12 : major ? 6 : 2
    const color = i > 10 ? "notch" : multiple ? "tin" : major ? "oxide" : "thread"
    g.wire(id, color, [mark(t, -l, 0.4), mark(t, l * 0.51, 1.1)])
    if (!multiple || t > 25 || t < -39) continue
    g.wire(id + "-index", "thread", [mark(t, -44, 4.3), mark(t, -2, 2.3)])
    g.wire(
      id + "-case",
      t < 0 ? "tin" : "oxide",
      sample(12, (s) => mark(t + 0.72 * sin(tau * s), -22 + 2.14 * cos(tau * s), 6)),
    )
    g.wire(id + "-trail", "notch", [mark(t, -56, 3.4), mark(t, -74, 3.4)])
    if (t < 0) {
      g.wire(id + "-tab", "oxide", [mark(t - 0.41, -44, 6), mark(t, -40.3, 6), mark(t + 0.41, -44, 6)])
    }
  }
  for (let i = 0; i < 4; i++) {
    const t = -46 + i * 14
    g.wire(
      side + "chord-" + i,
      i === 0 ? "tin" : "oxide",
      sample(6, (w) => mark(t + w * 5, -3, 2.3)),
    )
  }
  g.wire(side + "horizontal", "oxide", [mark(0, -50, 4), mark(0, 9, 4)])
  // 三个可从下方近观的轴承。
  for (let i = 0; i < 3; i++) {
    const a = [-35, -9, 18][i]
    const p = mark(a, 0.25)
    g.wire(side + "rod-" + i, "notch", [[p[0], p[1], -58], p], 0.85)
    g.ball(side + "nut-" + i, "thread", p, [1.82, 1.82, 1.8])
    g.ball(side + "lamp-" + i, i === 1 ? "verdant" : "oxide", [p[0], p[1], p[2] + 1.65], [1.04, 1.04, 1.6])
  }
}

// 用弧长而非控制点的序数给脉冲定距，末段恰好收在螺帽上方。
function pulses(g: Form, id: string, f: Path, rank: number) {
  const m = 242,
    ps = sample(m, f)
  const lengths = [0]
  for (let i = 0; i < m; i++) {
    const a = ps[i],
      b = ps[i + 1]
    lengths.push(lengths[i] + hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]))
  }
  const n = lengths[m]
  function pos(x: number): Q {
    let a = 0,
      b = m
    while (b > a + 1) {
      const k = (a + b) >> 1
      if (lengths[k] < x) a = k
      else b = k
    }
    return f((a + (x - lengths[a]) / (lengths[b] - lengths[a])) / m)
  }
  const count = round(n / (rank === 0 ? 10 : 12))
  for (let i = 1; i < count; i++) {
    const p = i / count
    const j = (i + rank) % 6
    const gap = i === count - 1 || j === 0 ? 4.3 : j % 3 === 1 ? 2.07 : 0.85
    const glint = j === 0 || i === 2
    const ink = p > 0.9 ? "mint" : glint ? "ember" : rank === 2 ? "thread" : "pin"
    g.wire(id + "-" + i, ink, [pos(n * p - gap * 0.5), pos(n * p + gap * 0.5)])
  }
  const q = rank === 0 ? 0.41 : rank === 1 ? 0.62 : 0.27
  const [u, v, h] = pos(n * q)
  if (rank !== 2) {
    g.wire(id + "-reg", "ember", [
      [u - 3, v, h],
      [u, v + 3, h],
      [u + 3, v, h],
      [u, v - 3, h],
      [u - 3, v, h],
    ])
    g.ball(id + "-spark", "glass", [u, v, h], [1, 1, 1])
  }
  const top = pos(n - 5.5),
    direct = pos(0)
  g.wire(id + "-focus", "mint", [pos(n - 10), top])
  g.ball(id + "-focus-point", "lamp", top, [1.03, 1.03, 1.03])
  g.ball(id + "-e", "glass", direct, [1.25, 1.25, 1.25])
}
function align(g: Form, east: boolean) {
  const thread = (id: string, rank: number, keys: Q[]) => {
    if (east)
      keys = keys.map(([x, v, h], i) => [
        1668 - x + 4 * sq(i / (keys.length - 1)),
        v + 1 - i / (keys.length - 1),
        h,
      ])
    pulses(g, (east ? "positive-" : "negative-") + id, curve(keys), rank)
  }
  // 四条轨迹的起点与投影中的指甲留着小小的空隙，另一端与同列螺栓共轴。
  thread("one", 0, [
    [360, 217, 221],
    [335, 222, 215],
    [301, 243, 208],
    [267, 292, 196],
    [254, 342, 190],
    [266, 386, 213],
    [287, 411, 222],
    [292, 421, 220],
  ])
  thread("two", 2, [
    [453, 170, 214],
    [415, 172, 198],
    [368, 189, 196],
    [316, 241, 189],
    [300, 306, 183],
    [316, 361, 182],
    [337, 406, 197],
    [342, 416, 196],
  ])
  thread("three", 2, [
    [460, 208, 241],
    [475, 211, 244],
    [503, 236, 247],
    [515, 274, 210],
    [499, 320, 175],
    [447, 364, 156],
    [396, 394, 159],
    [392, 411, 170],
  ])
  thread("four", 1, [
    [510, 229, 228],
    [528, 246, 219],
    [537, 285, 201],
    [526, 335, 169],
    [492, 375, 153],
    [446, 391, 145],
    [442, 406, 144],
  ])
}
export function meridian() {
  const f = new Form()
  dial(f, 1)
  dial(f, -1)
  return f
}
export function field() {
  const f = new Form()
  align(f, false)
  align(f, true)
  return f
}
