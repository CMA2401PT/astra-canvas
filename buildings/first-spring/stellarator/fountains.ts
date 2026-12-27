import type { Point } from "astra-canvas"
import { Assembly, PI, TAU, sin, cos, polar, arc, samples, lerp } from "./shapes.ts"

// 四周的热水与花瓣内的暗渠相接，从花尖落回池面。外轮六瓣、内轮三瓣。
export function bloom() {
  const root = new Assembly("lotus", "泉心 · 初绽", { translate: [0, 0, -5] })
  root.disc("lily", "pool2", 0, 0, 5, 6, 15.6)
  root.arc("ripples", "pool3", 15.35, 5.52, 0.92)
  root.arc("trim", "brass", 9.9, 6.15, 1.15)
  root.disc("step", "titanium", 0, 0, 6, 7, 10)
  root.disc("dish", "pearl", 0, 0, 7, 9, 8.4, 7.1)
  root.arc("rim", "gilt", 7.26, 8.77, 1)
  root.disc("calyx", "bronze", 0, 0, 8, 14, 5.6, 3.4)
  for (let i = 0; i < 9; i++) {
    const outer = i < 6
    const a = outer ? arc(i, 6) : arc(i - 6, 3) + PI / 6
    const petal = root.group("sail" + i, "花瓣 " + (i + 1))
    const at = (u: number, v: number, dy = 0): Point => {
      const opening = sin(u * PI)
      const r = (outer ? 4.9 : 2.9) + (outer ? 13.5 : 7.9) * u * u * (3 - 2 * u) + opening * 0.65
      const h = (outer ? 8.5 : 13.6) + (outer ? 19.7 : 21.2) * u - 2.4 * opening
      const w = (outer ? 6.4 : 4.8) * Math.pow(Math.max(0, opening), 0.71) + 0.71
      return polar(a + (outer ? 0.32 : -0.23) * u, r, h + v * v * (1 + 1.37 * opening) + dy, w * v)
    }
    petal.skin("cup", "pearl", 12, 5, (u, v) => at(u, 2 * v - 1))
    petal.skin("lining", outer ? "shell" : "alum", 12, 5, (u, v) => at(u, 2 * v - 1, -1.17))
    for (const k of [-1, 1]) {
      petal.line(
        "rim" + k,
        "pearl",
        samples(15, (u) => at(u, k, -0.35)),
        1.28,
      )
      petal.line(
        "welt" + k,
        "brass",
        samples(15, (u) => at(u, k, -1.38)),
        0.86,
      )
      petal.line(
        "vein" + k,
        "gilt",
        samples(15, (u) => at(u, k * 0.43, 0.53)),
      )
    }
    petal.line(
      "streak",
      "hotLight",
      samples(15, (u) => at(u, 0, -1.18)),
      0.92,
    )
    petal.line(
      "channel",
      "pool3",
      samples(15, (u) => at(u, 0, 0.57)),
      0.93,
    )
    petal.oval("bead", "gilt", at(1, 0, 0.39), [1.51, 1.51, 1.51])
    if (outer) {
      const start = at(1, 0, 0.35)
      const angle = a + 0.32
      const jet = (t: number, off: number) => polar(angle, 18.4 + 5 * t, lerp(start[1], 6, t * t), off)
      petal.line(
        "jet",
        "waterfall",
        samples(12, (t) => jet(t, 0)),
        1.04,
      )
      petal.line(
        "foam",
        "spray",
        samples(12, (t) => jet(t, 0.73)),
      )
      petal.oval("splash", "spray", jet(1, 0), [2.6, 1.44, 2.75])
      petal.oval("mist", "foam", jet(1, 0), [1.23, 1.8, 1.37])
      for (let n = 1; n <= 2; n++)
        petal.line(
          "ring" + n,
          n === 1 ? "pool3" : "pool2",
          samples(18, (t) => {
            const [x, , z] = jet(1, 0)
            return [x + (2 + n * 1.9) * sin(t * TAU), 5.5, z + (1.2 + n * 1.75) * cos(t * TAU)]
          }),
        )
    }
  }
  const heart = root.group("heart", "太阳蕊")
  heart.disc("stalk", "amber", 0, 0, 10, 29, 3.21, 1.65)
  heart.oval("sun", "amber", [0, 31, 0], [4.18, 4.18, 4.18])
  heart.arc("crown", "hotLight", 4, 31, 0.93)
  for (let k = 0; k < 5; k++) {
    const t = arc(k, 5)
    heart.line(
      "filament" + k,
      "gilt",
      samples(18, (u) => polar(t + 2.55 * u, 4.4 - 1.7 * sin(PI * u * 1.6), 14 + u * 19)),
      0.9,
    )
    heart.oval("anther" + k, "whiteLight", polar(t + 2.55, 6, 33), [1.23, 1.27, 1.21])
  }
  return root.node
}

function curtain(g: Assembly, x: number, z: number, high: number, low: number, w: number, advance: number) {
  // 干湿边界用独立水线表现。每股水微微错位，末端散开成一线白沫。
  const vein = (s: number, t: number): Point => [
    x + s * (w + 0.9 * t * t),
    lerp(high - 0.36, low - 0.41, t * t),
    z + advance * t + (0.24 + 0.45 * t) * sin(16 * s + 0.3 * t) + 0.31 * cos(5 * s + 0.8 * t),
  ]
  g.skin("cascade", "waterfall", 16, 9, (u, t) => vein(2 * u - 1, t))
  for (let k = 0; k < 2 * w; k++) {
    const s = (k + 0.5) / w - 1
    const color = k % 4 === 0 ? "spray" : k % 5 === 0 ? "pool2" : "pool3"
    g.line(
      "stream" + k,
      color,
      samples(10, (t) => vein(s, t)),
      0.84,
    )
    if (k % 2 === 0) {
      const [x, y, z] = vein(s, 1)
      g.oval(
        "foam" + k,
        k % 4 === 0 ? "foam" : "spray",
        [x, y + 0.52, z],
        [1.4 + 0.24 * sin(k), 1.07 + ((0.22 * k) % 1.13), 1.51],
      )
    }
  }
}

export function outfall() {
  const g = new Assembly("outfall", "三级叠瀑与热泉出口")
  const x = 18
  const pours = [
    { h: 27, z: 125, end: 130, radius: 6, floor: 20 },
    { h: 20, z: 130, end: 136, radius: 7, floor: 13 },
    { h: 13, z: 136, end: 142, radius: 8, floor: 6 },
  ]
  // 层层退台的全宽溢流堰。中间的通道让内池的水从下方流出。
  for (let i = 0; i < 3; i++) {
    const { h, z, end, radius, floor } = pours[i]
    const p = g.group("pool" + i, "退水台 " + (i + 1))
    const left = z - 3.5
    p.box("lip", "zinc", [x, h - 1.5, left], [2 * radius + 3, 1, 7])
    p.box("floor", "steel", [x, h - 2.5, left], [2 * radius + 2, 1, 7])
    p.box("water", "pool3", [x, h - 0.5, left], [2 * radius, 1, 7])
    for (const k of [-1, 1]) {
      const dx = radius + 2.25
      const a = x + k * dx
      p.box("stool" + k, "steel", [a, (h + floor - 2) / 2, left + 2], [3, h - floor - 1.5, 9])
      p.box("wall" + k, "alum", [a, h - 1, left], [4, 4, 8])
      p.box("cap" + k, "pearl", [a, h + 0.5, left], [4.5, 1, 8.3])
      p.box("trim" + k, "gilt", [a - 0.83 * k, h - 1, left + 0.8], [1, 1, 8.6])
      p.box("lamp" + k, "hotLight", [a, h - 3.5, z + 2.5], [1, 4, 1.5])
      p.box("sill" + k, "ivy", [a + 1.15 * k, h + 1.5, left], [2, 1, 8])
      p.line(
        "chute" + k,
        "pearl",
        [
          [a, h, z],
          [a + k, h - 1, z + 2.4],
          [a + k * 1.4, floor + 1, end - 1],
        ],
        1.36,
      )
      p.line("gutter" + k, "brass", [
        [a, h + 1, z - 0.5],
        [a + k, h, z + 2.4],
        [a + k * 1.4, floor + 1, end - 0.5],
      ])
    }
    curtain(p.group("falls", "溢流堰"), x, z - 0.3, h, floor, radius, end - z + 1)
  }
  for (const side of [-1, 1]) {
    const a = x + side * 5
    g.line(
      "return" + side,
      "steel",
      [
        [a, 19, 115],
        [a, 28, 115],
        [a, 28, 118],
      ],
      2.55,
    )
    g.line(
      "fluid" + side,
      "cyan",
      [
        [a + side * 1.62, 20, 115],
        [a + side * 1.62, 28, 115],
        [a + side * 1.62, 28, 118],
      ],
      1.3,
    )
    g.disc("flange" + side, "brass", a, 115, 23, 24, 3.1)
    g.box("spout" + side, "waterfall", [a, 27.5, 119], [4, 2, 2])
  }
  return g.node
}

export function falls() {
  const g = new Assembly("inlet", "庭院瀑与雨桥")
  for (const [j, angle] of [2.58, 4.27].entries()) {
    const p = g.group("wellspring" + j, "引水口 " + (j + 1), { rotate: (angle * 360) / TAU })
    p.box("stone", "shell", [0, 18, 72], [14, 2, 26])
    p.box("plate", "brass", [0, 19.5, 72], [14, 1, 26])
    p.box("course", "pool2", [0, 20.5, 72], [10, 1, 26])
    for (const k of [-1, 1]) {
      p.box("wall" + k, "pearl", [k * 6, 21, 72], [2, 2, 27])
      p.box("sill" + k, "ivy", [k * 6, 22.5, 71], [2, 1, 24])
      p.box("post" + k, "shell", [k * 7, 11.5, 67], [3, 11, 3])
      p.line(
        "brace" + k,
        "alum",
        [
          [k * 7, 8, 67],
          [k * 7, 13, 66],
          [k * 7, 17.6, 60],
        ],
        1.3,
      )
      p.line(
        "support" + k,
        "steel",
        [
          [k * 7, 8, 67],
          [k * 7, 14, 69],
          [k * 7, 17.4, 74],
        ],
        1.15,
      )
      p.box("line" + k, "lamp", [k * 6, 15.5, 64], [1.2, 1, 3])
    }
    p.line(
      "pump",
      "zinc",
      [
        [-4, 20, 83],
        [-4, 24, 83],
        [4, 24, 83],
        [4, 20, 83],
      ],
      1.9,
    )
    p.line(
      "out",
      "waterfall",
      [
        [0, 24, 83],
        [0, 24, 80],
        [0, 20, 80],
      ],
      1.82,
    )
    const reach = j === 0 ? 16 : 19
    p.disc("clear", "air", 0, 59 - reach, 6, 7, 9)
    curtain(p.group("bow", "雨弧"), 0, 59, 21, 6, 5, -reach)
    p.oval("plunge", "pool2", [0, 5.6, 59 - reach], [9, 0.73, 9])
    p.oval("spray", "pool3", [0, 5.81, 59 - reach], [7, 0.67, 4])
  }
  return g.node
}
