import { defineBuilding, loft, patch, type Fills, type Point } from "astra-canvas"
import { Craft, camera, gallery, fills, mod, palette, range, tau } from "../craft.ts"
import { bench, glazing, lantern, pendant, station, tree } from "../garden.ts"

const house: Fills = {
  ...fills,
  ...glazing,
  windows: {
    name: "冬季庭院幕墙",
    preview: "lagoon",
    apply({ local: [x, y, z], params: p }) {
      const u = mod(z + 3.6, 9)
      if (y < p.floor + 0.9) return "iron"
      if (y > p.floor + 5) return "champagne"
      if (Math.abs(x) > 7.7 && (u < 0.7 || u > 8.67)) return "pearl"
      if ((Math.abs(x) > 7.7 && u > 4.1 && u < 5) || (Math.abs(x) < 7.4 && Math.abs(x) % 3 < 0.75)) return "shark"
      if (p.floor === 13 && u > 4) return "sun"
      return p.floor === 34 || y < p.floor + 1.3 ? "cobalt" : "lagoon"
    },
  },
  slabDeck: {
    name: "圆角露台",
    preview: "pearl",
    apply({ local: [x, , z], params: p }) {
      const d = Math.hypot(x - 0.5, Math.max(0, p.n - (z - 0.5), z - 0.5 - p.s))
      if (d > p.r) return
      if (d > p.r - 1.2) return "pearl"
      if (d > p.r - 2.2) return "champagne"
      if (Math.abs(x - 0.5) < 2.9) return "bone"
      return p.f === 6 || p.f === 34 ? "pearl" : "elm"
    },
  },
  bookshelves: {
    name: "南方植物志",
    preview: "books",
    apply({ local: [, y, z] }) {
      if (Math.floor(y) % 3 === 0) return "coffee"
      if (Math.floor(z) % 4 === 0) return "pinewood"
      return "books"
    },
  },
  solar: {
    name: "燕尾集热膜",
    preview: "turquoise",
    apply({ uvw: [u, , v] }) {
      if (v < 0.07 || v > 0.93 || u < 0.05 || u > 0.95) return "pearl"
      return Math.abs(u - 0.5) < 0.1 ? "glint" : "turquoise"
    },
  },
}

const levels: [number, number, number, number][] = [
  [6, -42, 36, 9.8],
  [13, -41, 24, 9.4],
  [20, -39, 14, 9.4],
  [27, -37, -6, 8.9],
  [34, -35, -21, 8.8],
]

function terrace(c: Craft, f: number, n: number, s: number, r: number) {
  const rr = r + 2.2
  c.box("floor", [-12, f - 1, n - 12], [12, f - 1, s + 12], "slabDeck", { n, s, f, r: rr })
  for (const d of [-1, 1]) {
    c.arc(
      "trim-" + d,
      rr - 0.44,
      f - 1,
      "pearl",
      0.88,
      d === 1 ? -tau / 4 : tau / 4,
      d === 1 ? tau / 4 : (3 * tau) / 4,
      0,
      d === 1 ? s : n,
    )
    c.line(
      "lip-" + d,
      [
        [d * (rr - 0.5), f - 1, n],
        [d * (rr - 0.5), f - 1, s],
      ],
      "pearl",
      0.95,
    )
  }
}

function shell(c: Craft, level: number) {
  const [f, n, s, r] = levels[level]
  const wall = loft(
    [f + 0.02, f + 5.99].map((y) => ({
      y,
      profile: [1, -1].flatMap((d) =>
        Array.from({ length: 11 }, (_, j): [number, number] => [
          d * r * Math.cos((Math.PI * j) / 10),
          (d > 0 ? s : n) + d * r * Math.sin((Math.PI * j) / 10),
        ]),
      ),
    })),
    { solid: false },
  )
  c.add({ id: "curtain", ...wall, transform: { translate: [0.5, 0, 0.5] }, fill: "windows", params: { floor: f } })
  for (const d of [-1, 1]) {
    const start = d === 1 ? -tau / 4 : tau / 4
    const z = d === 1 ? s : n
    c.arc("cornice-" + d, r + 0.9, f + 5, "honey", 0.8, start, start + tau / 2, 0, z)
    for (let i = 0; i <= 6; i++) {
      const a = start + (i * tau) / 12
      const x = (r + 0.35) * Math.sin(a),
        zz = z + (r + 0.35) * Math.cos(a)
      if (i === 3) continue
      c.line(
        "arc-post-" + d + "-" + i,
        [
          [x, f, zz],
          [x, f + 5, zz],
        ],
        i % 2 === 0 ? "pearl" : "honey",
        0.88,
      )
    }
    c.line(
      "lintel-" + d,
      [
        [d * (r + 0.96), f + 5, n],
        [d * (r + 0.96), f + 5, s],
      ],
      "honey",
      0.86,
    )
    for (let z0 = n + 4; z0 < s; z0 += 9) {
      const g = c.group("bay-" + d + "-" + z0, "种植窗", [d * 10, f, z0])
      g.line(
        "rib",
        [
          [0, 0, -3],
          [0, 4, -3],
          [d, 5, -2],
        ],
        "pearl",
        0.98,
      )
      g.tile("indicator", [d, 4, -3], "lamp")
      if ((f === 6 || f === 20) && d === -1 && z0 > -6 && z0 < 12) continue
      if (Math.floor((z0 + f * d) / 9) % 3 === 0) continue
      g.box("shelf", [0, 0, -2], [d, 0, 3], "bone")
      g.box("bed", [d, 1, -2], [d, 2, 3], "herbarium", { tone: mod(z0, 4) })
      g.line(
        "ivy",
        [
          [d, 2, 1],
          [2 * d, 1, 1],
          [2 * d, -Math.min(f - 6, 4), 1],
        ],
        "ivy",
        0,
        { tone: mod(z0, 5) },
      )
    }
  }
  if (f !== 34) {
    const end = Math.round(s + r)
    c.box("forward", [-2, f, end - 2], [2, f + 4, end + 2], "air")
    c.box("visor", [-3, f + 5, end], [3, f + 5, end + 1], "milk")
  }
  if (f === 6 || f === 20) {
    c.box("west-door", [-12, f, 1], [-8, f + 4, 5], "air")
    c.box("west-light", [-11, f + 5, 1], [-10, f + 5, 5], "milk")
  }
}

function stair(c: Craft, h: number) {
  c.box("well", [-2, h + 5, -30], [2, h + 6, -26], "air")
  for (let i = 0; i < 7; i++) {
    const z = -24 - i,
      y = h + i
    c.box("step-" + i, [-2, y, z], [2, y, z], i === 6 ? "champagne" : "pinewood")
    for (const d of [-1, 1]) {
      c.box("rib-" + d + "-" + i, [d * 3, y, z], [d * 3, y + 1, z], "bone")
      c.tile("rail-" + d + "-" + i, [d * 3, y + 2, z], i % 3 ? "honey" : "milk")
    }
  }
}

function cabin(c: Craft, n: number) {
  c.box("divider", [3, 0, 0], [8, 5, 0], "bone")
  c.box("wainscot", [3, 0, 0], [8, 1, 0], "pinewood")
  c.box("wardrobe", [3, 0, 1], [4, 3, 2], "coffee")
  c.box("locker", [3, 1, 1], [3, 2, 2], "desk")
  c.box("mattress", [6, 0, 1], [7, 0, 4], n % 3 ? "linen" : "turquoise")
  c.box("pillow", [6, 1, 1], [7, 1, 1], "pearl")
  c.box("cover", [6, 0, 4], [7, 0, 4], n % 3 ? "glint" : "sakura")
  c.tile("stand", [5, 0, 1], "elm")
  c.tile("lamp", [5, 1, 1], "lamp")
  c.box("desk", [5, 0, 7], [8, 0, 8], "desk")
  c.tile("screen", [6, 1, 8], "cobalt")
  c.tile("chair", [6, 0, 6], "pad")
  c.box("window-plants", [8, 0, 5], [8, 1, 6], "herbarium", { tone: n % 4 })
  c.box("shade", [3, 4, 0], [3, 4, 8], "elm")
  c.box("curtain", [3, 0, 7], [3, 3, 8], "linen")
  c.tile("ceiling", [5, 5, 5], "milk")
}

function interiors(c: Craft) {
  const lab = c.group("ground", "一层 · 标本分拣与公用厨房")
  for (let i = 0; i < 3; i++) {
    const z = -16 + i * 8
    station(lab, "quality-" + i, [7, 6, z], -90)
    lab.box("cabinet-" + i, [-8, 6, z - 2], [-7, 9, z + 2], "desk")
    lab.box("stock-" + i, [-6, 7, z - 2], [-6, 8, z + 2], "lagoon")
    lab.box("lamp-" + i, [-3, 11, z], [3, 11, z], "milk")
  }
  for (const s of [-1, 1]) {
    station(lab, "medic-" + s, [7 * s, 6, -37], -s * 90)
    lab.box("couch-" + s, [s * 2, 6, -47], [s * 5, 6, -43], "linen")
    lab.box("headrest-" + s, [s * 2, 7, -47], [s * 5, 7, -47], "pearl")
    pendant(lab, "lamp-med-" + s, [s * 4, 11, -44], 2)
  }
  lab.box("counter", [-8, 6, 10], [-7, 7, 23], "pinewood")
  lab.box("sink", [-7, 7, 12], [-7, 7, 14], "spring")
  lab.box("kettle", [-7, 8, 19], [-7, 9, 19], "shark")
  lab.box("fruit", [-7, 8, 22], [-7, 8, 23], "seed")
  lab.box("refrigerator", [-7, 6, 25], [-6, 9, 27], "mist")
  lab.box("grip", [-6, 7, 26], [-6, 8, 26], "shark")
  lab.box("table", [1, 6, 12], [3, 6, 28], "pinewood")
  for (let i = 0; i < 6; i++) {
    const z = 13 + 3 * i
    for (const s of [-1, 1]) {
      lab.tile("seat-" + s + "-" + i, [2 + 3 * s, 6, z], "pad")
      lab.tile("back-" + s + "-" + i, [2 + 4 * s, 6, z], "pinewood")
      lab.tile("backrest-" + s + "-" + i, [2 + 4 * s, 7, z], "pad")
    }
    lab.tile("bowl-" + i, [2, 7, z], ["seed", "nasturtium", "herb"][i % 3])
    if (i % 2) pendant(lab, "lamp-" + i + "-a", [2, 11, z], 2)
  }
  bench(lab, "bay-l", [-6, 6, 36], 5, 90)
  bench(lab, "bay-r", [6, 6, 36], 5, -90)
  const guest = c.group("residential", "二层 · 八间研究员舱室")
  for (let i = 0; i < 4; i++) {
    const z = -16 + 9 * i
    cabin(guest.group("east-" + i, "东舱", [0, 13, z]), i)
    cabin(guest.group("west-" + i, "西舱", [1, 13, z + 9], 180), i + 1)
  }
  for (const d of [-1, 1]) {
    const end = d === 1 ? 20 : -16
    guest.box("privacy-" + d, [d * 3, 13, end], [d * 8, 18, end], "bone")
    guest.box("storage-" + d, [d * 6, 13, -42], [d * 8, 16, -36], "bookshelves")
    bench(guest, "common-" + d, [d * 5, 13, 24], 3, -d * 90)
    pendant(guest, "night-" + d, [d * 4, 18, 24], 2)
  }
  const lounge = c.group("lounge", "三层 · 集会厅与阅览室")
  for (const side of [-1, 1]) {
    lounge.box("stacks-" + side, [side * 7, 20, -19], [side * 8, 24, -5], "bookshelves")
    lounge.box("led-" + side, [side * 6, 24, -19], [side * 6, 24, -5], "milk")
    lounge.box("desk-" + side, [side * 2, 20, -17], [side * 3, 20, -7], "pinewood")
    for (const z of [-16, -12, -8]) lounge.tile("chair-" + side + "-" + z, [side * 5, 20, z], "pad")
    station(lounge, "microfilm-" + side, [side * 7, 20, -37], -90 * side)
    bench(lounge, "lakeside-" + side, [side * 6, 20, 12], 7, -side * 90)
    lounge.box("fern-" + side, [side * 7, 20, 7], [side * 8, 21, 8], "herbarium", { tone: 1 })
  }
  lounge.disc("coffee", [0, 20, 12], 2.65, 1, "elm")
  lounge.line(
    "tray",
    [
      [0, 21, 11],
      [0, 21, 12],
    ],
    "glint",
  )
  lounge.arc("hoop", 2, 24, "honey", 0, 0, tau, 0, 12)
  for (const d of [-1, 1]) pendant(lounge, "pendant-" + d, [d * 2, 25, 12], 2)
  const science = c.group("science", "顶层 · 气象与水文模型室")
  for (const d of [-1, 1]) {
    for (const z of [-16, -8]) station(science, "hydro-" + d + "-" + z, [6 * d, 27, z], -90 * d)
    station(science, "sky-" + d, [6 * d, 34, -36], -90 * d)
    science.box("vitrine-" + d, [d * 6, 34, -24], [d * 7, 35, -20], "glint")
    science.box("display-" + d, [d * 6, 36, -24], [d * 6, 37, -20], "lagoon")
    pendant(science, "lamp-" + d, [d * 4, 39, -34], 2)
  }
  science.disc("map", [0, 27, -34], 3.6, 1, "turquoise")
  science.disc("terrain", [1, 28, -34], 2.4, 1, "grove", 1.34)
  science.tile("marker", [0, 29, -34], "milk")
  science.disc("sky-chart", [0, 34, -17], 3.25, 1, "cobalt")
  science.arc("sky-light", 2.65, 35, "indicator", 0, 0, tau, 0, -17)
}

function sail(c: Craft) {
  // Twin curved, translucent-edged heat collectors fold out like a swallow’s tail.
  c.box("trunk", [0, 46, -44], [0, 46, -13], "pearl")
  for (const s of [-1, 1]) {
    const g = c.group("wing-" + s, "燕尾集热翼")
    const points: Point[][] = []
    for (const z of [-44, -31, -13]) {
      const high = z === -44 ? 54 : z === -31 ? 49 : 51
      points.push([
        [0, 46, z],
        [5 * s, 46, z],
        [9 * s, high - 3, z],
        [12 * s, high, z],
      ])
    }
    g.add({
      ...patch(points, { steps: [9, 11] }),
      id: "film",
      fill: "solar",
      transform: { translate: [0.5, 0.5, 0.5] },
    })
    for (const z of [-44, -38, -32, -26, -20, -13]) {
      const t = (z + 44) / 31
      const y = 54 * (1 - t) ** 2 + 98 * (1 - t) * t + 51 * t ** 2
      g.line(
        "frame-" + z,
        [
          [0, 46, z],
          [5 * s, 47, z],
          [9 * s, y - 2, z],
          [12 * s, y, z],
        ],
        "pearl",
        0.93,
      )
      if (z < -41 || z > -18) continue
      g.line(
        "strut-" + z,
        [
          [6 * s, 41, z],
          [6 * s, 45, z],
          [9 * s, y - 2, z],
        ],
        "honey",
        0.94,
      )
      g.line(
        "rib-" + z,
        [
          [6 * s, 41, z],
          [0, 46, z],
        ],
        "pearl",
        0.86,
      )
    }
    g.line(
      "trim",
      range(17, (i) => {
        const t = i / 16
        return [12 * s, 54 * (1 - t) ** 2 + 98 * (1 - t) * t + 51 * t ** 2, -44 + t * 31]
      }),
      "champagne",
    )
    g.line(
      "pipe",
      [
        [7 * s, 40, -40],
        [7 * s, 45, -40],
        [9 * s, 48, -40],
      ],
      "turquoise",
      1.22,
    )
  }
}

function terraces(c: Craft) {
  const sections: [number, number, number][] = [
    [13, 36, 39],
    [20, 24, 30],
    [27, 14, 18],
    [34, -6, -6],
    [41, -21, -19],
  ]
  for (const [y, z, benchZ] of sections) {
    const g = c.group("deck-" + y, "室外休憩处", [0, y, z])
    g.arc("rail", y < 27 ? 10.7 : 10.5, 0, "fence", 0, -tau / 4, tau / 4)
    for (const d of [-1, 1]) {
      const x = d * 7
      const length = y === 27 ? 12 : y === 13 || y === 20 ? 4 : 2
      g.box("guard-" + d, [10 * d, 0, -length], [10 * d, 0, 0], "fence")
      if (y !== 34 || d === -1) g.box("bed-" + d, [x, 0, d], [x + d, 1, 5], "herbarium", { tone: mod(y + d, 4) })
      if (y === 41) {
        g.box("collector-" + d, [x, 1, 0], [x + d, 2, 5], "lagoon")
        g.box("lip-" + d, [x, 2, 0], [x, 2, 5], "pearl")
      } else if ((y === 13 && d === 1) || (y === 27 && d === -1)) {
        g.box("post-" + d, [x, 0, 3], [x, 4, 3], "coffee")
        g.disc("rim-" + d, [x, 4, 3], 4.15, 1, "pearl")
        g.disc("sunshade-" + d, [x, 5, 3], 3.65, 2, y === 13 ? "saffron" : "turquoise", 0.78)
        g.tile("finial-" + d, [x, 7, 3], "lamp")
      } else if (y === 34 && d === 1) {
        g.disc("base", [x, 0, 3], 1.56, 1, "iron")
        g.box("mount", [x, 1, 3], [x, 2, 3], "honey")
        g.line(
          "optic",
          [
            [x, 2, 2],
            [x, 4, 5],
          ],
          "shark",
          1.03,
        )
        g.bulb("lens", [x, 4, 5], [1.18, 1.17, 1.15], "champagne")
      } else {
        g.disc("pot-" + d, [x, 0, 2], 2.3, 2, "pot")
        tree(g, "tree-" + d, [x, 2, 2], y === 20 && d === -1 ? 12 : 8, y % 2 === 0 ? 1 : d === 1 ? 0 : 2, 0.51)
      }
    }
    if (y !== 41) bench(g, "seat", [0, 0, benchZ - z], 5)
    if (y === 27) {
      g.box("table", [-3, 0, -4], [3, 0, -3], "desk")
      for (const d of [-1, 1]) lantern(g, "lamp-" + d, [d * 5, 0, -5], 5)
    }
  }
}

export default defineBuilding({
  name: "燕尾舍 · 科研员生活站",
  namespace: "firstspring-lodge",
  seed: 2740,
  palette,
  fills: house,
  cameras: gallery(
    [
      camera("south", "生活站", [-91, 55, 97], [0, 22, 4], 45),
      camera("kitchen", "厨房", [-1, 9, 33], [1, 8, 15], 75),
      camera("shelter", "起居舱", [4.5, 15.8, -10.5], [6.8, 14.5, -14], 91),
    ],
    0.56,
  ),
  build() {
    const c = new Craft()
    levels.forEach((a, i) => {
      const [f] = a
      if (i === 0) terrace(c.group("foot", "基座"), ...a)
      terrace(c.group("deck-" + f, "露台楼板"), f + 7, a[1], a[2], a[3])
      shell(c.group("floor-" + f, "外立面"), i)
    })
    interiors(c.group("inside", "起居与工作"))
    terraces(c.group("garden", "空中花园"))
    sail(c.group("canopy", "燕尾集热翼"))
    for (const [f] of levels) stair(c.group("stair-" + f, "公共梯井"), f)
    return c.parts
  },
})
