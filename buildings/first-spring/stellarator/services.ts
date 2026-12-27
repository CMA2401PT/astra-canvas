import { Assembly, PI, TAU, sin, cos, arc, polar, samples } from "./shapes.ts"

// 南侧控制室跨在迎宾廊上层。朝南的大开口通向阶梯顶端的观景台。
function station(group: Assembly) {
  const g = group.group("station", "仿星器控制室", { translate: [-22, 0, 97] })
  g.disc("platform", "alum", 0, 0, 19, 20, 12.8)
  g.arc("ring", "brass", 10.5, 19.3, 0.79)
  g.skin("windows", "glass", 36, 1, (u, v) => polar(0.32 + u * (TAU - 0.64), 10.5 + v, 20 + 9 * v))
  g.disc("lid", "navy", 0, 0, 29, 31, 11.75, 13)
  g.disc("cap", "shell", 0, 0, 31, 32, 13.8)
  g.arc("crown", "gilt", 13.2, 30.5, 0.86)
  g.arc("halo", "pearl", 12.7, 29.6, 0.91)
  for (let j = 0; j < 10; j++) {
    const t = arc(j + 0.5, 10)
    g.line("upright" + j, "navy", [polar(t, 10.55, 20), polar(t, 11.5, 29.5)], 1.1)
    g.line("fin" + j, "pearl", [polar(t, 11.5, 20.5), polar(t, 11.5, 25.5), polar(t, 13, 29.5)], 1.09)
    g.line("beam" + j, "brass", [polar(t, 7.5, 28.5), polar(t, 12.5, 28.5)], 0.85)
    g.line("light" + j, "whiteLight", [polar(t, 10.75, 26.5), polar(t, 11.56, 28.5)], 0.89)
  }
  g.disc("raised", "navy", 0, -2, 19, 21, 5.1)
  g.disc("desk", "teak", 0, -2, 21, 22, 4)
  g.arc("board", "panel", 7.7, 22, 0.87, 0.92, TAU - 0.92)
  g.arc("trim", "brass", 7.7, 21, 0.95, 0.92, TAU - 0.92)
  g.arc("feet", "abyss", 7.7, 20.25, 0.96, 0.92, TAU - 0.92)
  for (let j = 0; j < 9; j++) {
    const t = 1.17 + 0.49 * j
    g.line(
      "monitor" + j,
      j % 3 === 0 ? "status" : "led",
      [polar(t, 8.22, 23.5, -0.8), polar(t, 8.22, 23.5, 0.8)],
      0.88,
    )
    g.line("switch" + j, j % 2 === 0 ? "lamp" : "alum", [polar(t, 7.13, 22.5, -0.5), polar(t, 7.13, 22.5, 0.5)])
    if (j % 2 === 0) g.line("chair" + j, "zinc", [polar(t, 5.8, 20.5), polar(t, 5.8, 21.5)], 0.96)
  }
  // 桌上是同一条五周期磁轴的缩微模型。
  g.disc("map", "glass", 0, -2, 22, 23, 3)
  g.line(
    "orbit",
    "amber",
    samples(36, (t) => [3 * sin(TAU * t), 23.7 + 0.78 * sin(TAU * 5 * t), -2 + 3 * cos(TAU * t)]),
  )
  g.disc("dial", "status", 0, -2, 22, 24, 1.1)
  g.disc("brim", "bed", 0, 0, 31, 33, 12.25).params = { offset: 23 }
  g.disc("dome", "steel", 0, 0, 31, 33, 6.25)
  g.oval("lens", "glass", [0, 33, 0], [5.7, 3, 5.7])
  g.arc("seal", "brass", 5.8, 33.8, 0.91)
  for (let j = 0; j < 5; j++) {
    const a = arc(j, 5)
    g.line(
      "crown-rib" + j,
      "pearl",
      samples(9, (t) => polar(a, 6.21 * cos((t * PI) / 2), 33 + 3.7 * sin((t * PI) / 2))),
    )
  }
  g.disc("lens-head", "bronze", 0, 0, 36, 37, 1.64)
  g.disc("spark", "lamp", 0, 0, 37, 38, 1)
  for (const k of [-1, 1]) {
    g.box("drain" + k, "ivy", [10 * k, 21, 16], [2, 2, 11])
    g.box("clear" + k, "air", [8 * k, 20.5, 21], [1, 1, 22])
    g.box("edging" + k, "gilt", [8 * k, 19.5, 21], [1, 1, 22])
    for (const z of [13, 19, 25]) {
      g.box("seat" + k + z, "cedar", [6 * k, 20.5, z], [2, 1, 3])
      g.box("back" + k + z, "teak", [7.5 * k, 21, z], [1, 2, 3])
      g.box("pot" + k + z, "alum", [6.5 * k, 20.5, z + 2.5], [2, 1, 2])
      g.box("flowers" + k + z, z === 19 ? "crimson" : "sakura", [6.5 * k, 21.5, z + 2.5], [2, 1, 2])
    }
  }
  g.box("avenue", "oak", [0, 19.5, 19], [8, 1, 17])
  for (let s = 0; s < 4; s++) {
    const z = 13 + 4 * s
    g.box("seam" + s, "cedar", [0, 19.5, z], [8, 1, 1])
    g.box("mark" + s, "gilt", [0, 19.5, z], [2, 1, 1])
  }
}

function fan(g: Assembly, n: number, x: number, z: number, r: number) {
  const q = g.group("rotor" + n, "换热风扇", { translate: [x, 0, z] })
  q.disc("seat", "steel", 0, 0, 20, 22, r + 1)
  q.disc("drum", "navy", 0, 0, 22, 26, r, r - 0.3)
  q.arc("ring", "pearl", r, 25.6, 1.05)
  q.arc("vent", "seal", r, 23, 0.99)
  q.disc("well", "abyss", 0, 0, 26, 27, r - 0.7)
  q.arc("trim", "gilt", r, 26.8, 0.77)
  q.arc("shield", "fence", r, 27.3, 0)
  for (let j = 0; j < 7; j++) {
    const t = arc(j, 7)
    q.line(
      "blade" + j,
      "titanium",
      samples(4, (u) => polar(t + 0.44 * u, 1.6 + (r - 2.63) * u, 27.5)),
      0.93,
    )
    q.line(
      "edge" + j,
      "alum",
      samples(4, (u) => polar(t + 0.44 * u, 1.6 + (r - 2.63) * u, 27.5, 0.77)),
    )
    q.line("rib" + j, "brass", [polar(t, r, 21.75), polar(t, r, 24.45)], 0.96)
  }
  q.disc("hub", "navy", 0, 0, 27, 29, 2.24)
  q.disc("mark", "lamp", 0, 0, 29, 30, 1.08)
}

function fans(group: Assembly) {
  const a = (62 * TAU) / 360
  const g = group.group("cooling", "东南换热器", { translate: polar(a, 101, 0), rotate: 62 })
  g.box("bed", "steel", [0, 20.5, 0], [41, 1, 21])
  fan(g, 0, -11, 1, 7.6)
  fan(g, 1, 5, 4, 5)
  fan(g, 2, 14, -4, 5)
  for (const k of [-1, 1]) {
    g.line(
      "pipe" + k,
      "cyan",
      [
        [-21, 28, 7 * k],
        [-18, 22, 8 * k],
        [14, 22, 8 * k],
        [21, 27, 7 * k],
      ],
      1.27,
    )
    g.line("feed" + k, "brass", [
      [-21, 28, 7 * k],
      [-18, 23, 9 * k],
      [14, 23, 9 * k],
      [21, 27, 7 * k],
    ])
    for (let j = 0; j < 6; j++) {
      const x = (j - 2.5) * 5
      g.box("clip" + k + "-" + j, "navy", [x, 22.5, k * 9], [1.6, 3, 3])
      g.box("pin" + k + "-" + j, "status", [x, 24.5, 9 * k], [1.62, 1, 1.62])
    }
  }
}

function vessel(g: Assembly, n: number, x: number, z: number, r: number, h: number) {
  const q = g.group("pod" + n, "储热罐", { translate: [x, 0, z] })
  q.disc("seat", "navy", 0, 0, 20, 23, r + 1.67, r)
  q.disc("drum", "bronze", 0, 0, 23, h, r)
  q.arc("skirt", "steel", r, 24, 1.2)
  q.arc("bottom", "gilt", r, 25, 0.83)
  q.arc("shoulder", "gilt", r, h - 2, 0.99)
  q.oval("dome", "alum", [0, h, 0], [r + 0.16, r * 0.58, r + 0.16])
  q.arc("lid", "shell", r, h, 1)
  q.disc("inlet", "navy", 0, 0, h + 1, h + 4, 2.14)
  q.arc("status", "lamp", 2.05, h + 3, 0.9)
  for (let j = 0; j < 10; j++) {
    const t = arc(j, 10)
    q.line("clip" + j, "steel", [polar(t, r, 24), polar(t, r, h - 1)], 1)
    q.line("fin" + j, j % 5 === 0 ? "amber" : "alum", [polar(t, r + 0.85, 26), polar(t, r + 0.85, h - 2)])
  }
}

function tanks(group: Assembly) {
  const g = group.group("battery", "西侧蓄热单元", { translate: [-100, 0, 22], rotate: -82 })
  vessel(g, 0, 1, 2, 6.8, 39)
  vessel(g, 1, 14, -3, 5.1, 32)
  vessel(g, 2, -10, -5, 4, 30)
  g.line(
    "riser",
    "redhot",
    [
      [1, 42, 2],
      [1, 45, 2],
      [4, 48, 2],
      [8, 48, 2],
      [12, 51, 2],
      [12, 60, 2],
    ],
    1.87,
  )
  g.line(
    "pipe",
    "amber",
    [
      [1, 42, 3.5],
      [1, 45, 3.5],
      [4, 48, 3.5],
      [8, 48, 3.5],
      [12, 51, 3.5],
      [12, 60, 3.5],
    ],
    0.93,
  )
  g.line(
    "feed",
    "gilt",
    [
      [-10, 33, -5],
      [-10, 36, -5],
      [1, 36, -5],
    ],
    1.15,
  )
  g.line(
    "elbow",
    "steel",
    [
      [14, 35, -3],
      [14, 40, -3],
      [8, 45, -3],
      [8, 48, 2],
    ],
    1.62,
  )
  for (let i = 0; i < 3; i++) g.disc("brace" + i, "brass", 12, 2, 52 + i * 3, 53 + i * 3, 2.3)
}

function regulator(group: Assembly) {
  const a = (134 * TAU) / 360
  const g = group.group("transformer", "东北变流装置", { translate: polar(a, 102, 0), rotate: 134 })
  g.box("bed", "seal", [0, 20.5, 0], [41, 1, 18])
  for (const k of [-1, 1]) {
    g.box("cabinet" + k, "navy", [k * 7, 25, 0], [12, 8, 11])
    g.box("cap" + k, "shell", [k * 7, 29, 0], [13, 2, 12])
    for (let j = 0; j < 4; j++) {
      const x = k * (3 + j * 2.65)
      for (const m of [-1, 1]) {
        g.box("vent" + k + "-" + j + "-" + m, "steel", [x, 24, m * 5.8], [1.67, 6, 1.54])
        g.box("tally" + k + "-" + j + "-" + m, j % 2 === 0 ? "lamp" : "status", [x, 27.5, m * 5.8], [1.67, 1, 1.54])
      }
    }
    for (const side of [-1, 1]) {
      const id = k + "-" + side
      g.disc("ceramic" + id, "pearl", k * 7, side * 3, 30, 39, 1.6)
      for (let h = 0; h < 3; h++) g.disc("tap" + id + "-" + h, "navy", k * 7, side * 3, 31 + 2 * h, 32 + 2 * h, 2.1)
      g.disc("pin" + id, "brass", k * 7, side * 3, 38, 40, 1.61)
      g.line(
        "link" + id,
        "gilt",
        samples(9, (u) => [k * (7 + 13 * u), 39 - 8 * sin(u * 2.4) + 6 * u, side * 3]),
        1,
      )
      g.line(
        "mast" + id,
        "steel",
        [
          [k * 20, 20, side * 3],
          [k * 20, 40, side * 3],
        ],
        1.54,
      )
      g.line(
        "bus" + id,
        "bronze",
        [
          [k * 20, 40, side * 3],
          [k * 20, 52, side * 3],
          [k * 16, 58, side * 3],
          [k * 13, 67, side * 3],
        ],
        1.17,
      )
      g.line("edge" + id, side === 1 ? "redhot" : "cyan", [
        [k * 20, 40, side * 4],
        [k * 20, 52, side * 4],
        [k * 16, 58, side * 4],
        [k * 13, 67, side * 4],
      ])
    }
  }
  for (const side of [-1, 1])
    g.line(
      "sag" + side,
      "bronze",
      samples(10, (u) => [-7 + 14 * u, 39 - 2.7 * sin(PI * u), side * 3]),
    )
}

function winterGarden(group: Assembly) {
  const a = (205 * TAU) / 360
  const g = group.group("shadehouse", "北部育苗亭", { translate: polar(a, 100, 0), rotate: 205 })
  g.box("deck", "oak", [0, 20.5, 0], [38, 1, 20])
  const arch = (u: number, x: number, r: number) => [x, 27 + r * sin(PI * u), r * cos(PI * u)] as const
  g.skin("vault", "glass", 12, 6, (u, v) => arch(u, v * 36 - 18, 9.4))
  for (let j = 0; j < 7; j++) {
    const x = (j - 3) * 6
    g.line(
      "rib" + j,
      j % 3 === 0 ? "brass" : "pearl",
      samples(15, (u) => arch(u, x, 9.73)),
      1.05,
    )
    for (const k of [-1, 1]) {
      g.line(
        "pillar" + j + "-" + k,
        "alum",
        [
          [x, 21, k * 9.5],
          [x, 27, k * 9.5],
        ],
        1.04,
      )
      g.line("lamp" + j + "-" + k, "hotLight", [
        [x, 23, k * 10.5],
        [x, 25, k * 10.5],
      ])
    }
  }
  for (const k of [-1, 1]) {
    g.box("guard" + k, "fence", [0, 21.5, k * 9.5], [36, 1, 1])
    g.box("soil" + k, "bed", [0, 22, k * 5.5], [33, 2, 4]).params = { offset: k * 28 }
    g.line("truss" + k, "shell", [arch(0.5 + k * 0.21, -19, 9.72), arch(0.5 + k * 0.21, 19, 9.72)], 0.97)
    g.line("vine" + k, "willow", [arch(0.5 + k * 0.31, -19, 9.72), arch(0.5 + k * 0.31, 19, 9.72)], 1.38)
    for (let j = -3; j <= 3; j++) {
      const t = j * 5.1
      g.box("pot" + k + "-" + j, "teak", [t, 22.5, k * 5.5], [2, 2, 2])
      g.line("stem" + k + "-" + j, "wood", [
        [t, 23, k * 5.5],
        [t, 26, k * 5.5],
      ])
      g.oval(
        "crown" + k + "-" + j,
        j % 3 === 0 ? "crimson" : j % 2 === 0 ? "sakura" : "lemon",
        [t, 26.5, k * 5.5],
        [2.67, 2.53, 2.08],
      )
    }
  }
  g.line(
    "keel",
    "pearl",
    [
      [-19, 36.5, 0],
      [19, 36.5, 0],
    ],
    1.04,
  )
  g.line(
    "light",
    "lamp",
    [
      [-18, 35.5, 0],
      [18, 35.5, 0],
    ],
    0.86,
  )
}

export function services() {
  const g = new Assembly("utility", "五个峰下的机电与温室")
  station(g)
  fans(g)
  tanks(g)
  regulator(g)
  winterGarden(g)
  return g.node
}
