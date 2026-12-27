import { defineBuilding, loft, patch, type Fills, type Point } from "astra-canvas"
import { Craft, camera, gallery, fills, offset, palette, polar, radial, range, tau } from "../craft.ts"
import { bench, glazing, pendant, station, tree } from "../garden.ts"

const nursery: Fills = {
  ...fills,
  ...glazing,
  capsule: {
    name: "弧顶农场",
    preview: "pane",
    apply({ local: [, y, z] }) {
      if (y < 7) return "pearl"
      if (y < 8 || (y > 26.5 && Math.abs(z) < 0.7)) return "honey"
      return (y > 10.8 && y < 12) || (y > 20 && y < 21) ? "lagoon" : "pane"
    },
  },
  groveFloor: {
    name: "育苗台与营养液槽",
    preview: "bone",
    apply({ local: [x, , z] }) {
      const r = Math.hypot(Math.max(0, Math.abs(x + 0.5) - 21), z - 0.5)
      if (r > 16.4) return
      if (r > 15.12) return "pearl"
      if (Math.abs(z - 0.5) < 2.2) return "elm"
      return Math.floor(x) % 7 ? "bone" : "pearl"
    },
  },
  crop: {
    name: "番茄与金莓",
    preview: "fern",
    apply({ local: [x, y], random, params: p }) {
      if (y < 9) return random() < 0.6 ? "holly" : "grove"
      const k = Math.round(x)
      if (y > 10.2 && Math.abs(k % 4) !== 0 && random() < 0.67) return
      if (random(2) < 0.24) return p.gold ? "nasturtium" : "seed"
      return random(4) < 0.55 ? "herb" : "fern"
    },
  },
  petal: {
    name: "玉莲花瓣",
    preview: "blush",
    apply({ uvw: [, h], params: p }) {
      return h < 0.31 ? "rose" : h > 0.8 || (p.inner && h > 0.53) ? "blush" : "sakura"
    },
  },
  shell: {
    name: "螺旋采光瓣",
    preview: "pane",
    apply({ uvw: [, h] }) {
      if (h < 0.07) return "pearl"
      return h < 0.14 || h > 0.91 ? "lagoon" : "pane"
    },
  },
}

// A single unbroken glazed skin runs around both semicircular ends.
function capsule(c: Craft) {
  const profile: [number, number][] = [
    [6, 14.3],
    [11, 14.3],
    [16, 13.6],
    [21, 11.3],
    [24, 8.2],
    [26, 4.5],
    [27, 0.3],
  ]
  const envelope = loft(
    profile.map(([y, r]) => ({
      y: y + 0.03,
      profile: [1, -1].flatMap((s) =>
        Array.from({ length: 13 }, (_, i): [number, number] => [
          s * 21 - 1 + s * Math.sin((i * Math.PI) / 12) * r,
          s * Math.cos((i * Math.PI) / 12) * r,
        ]),
      ),
    })),
    { solid: false },
  )
  c.add({ id: "membrane", ...envelope, fill: "capsule", transform: { translate: [0.5, 0, 0.5] } })
  c.box("walk", [-39, 5, -17], [37, 5, 17], "groveFloor")
  for (const s of [-1, 1]) {
    const x = 21 * s - 1
    const a0 = s === 1 ? 0 : Math.PI
    for (let i = 1; i < 6; i++) {
      const a = a0 + (i * Math.PI) / 6
      c.line(
        "round-" + s + "-" + i,
        profile.map(([y, r]) => offset(polar(r + 0.26, y, a), x, 0, 0)),
        "pearl",
        0.98,
      )
    }
    for (const [y, r] of profile.slice(0, -1)) {
      if (y === 16 || y === 24) continue
      const f = y === 11 || y === 26 ? "honey" : "mist"
      c.line(
        "rail-" + s + "-" + y,
        [
          [-22, y, r * s],
          [20, y, r * s],
        ],
        f,
      )
      c.arc("ribbon-" + s + "-" + y, r, y, f, 0, a0, a0 + Math.PI, x)
    }
    for (const j of [-22, 20]) {
      c.box("porch-" + s + "-" + j, [j - 3, 12, 13 * s], [j + 3, 12, 17 * s], "pearl")
      c.box("strip-" + s + "-" + j, [j - 3, 12, 17 * s], [j + 3, 12, 17 * s], "champagne")
    }
  }
  c.box("capping", [-22, 27, -1], [20, 27, 1], "champagne")
  for (let i = 0; i < 6; i++) {
    const x = -18.5 + i * 7
    const points = (d: number) => [
      ...profile.map(([y, r]): Point => [x, y, r + d]),
      ...profile.toReversed().map(([y, r]): Point => [x, y, -r - d]),
    ]
    c.line("rib-" + i, points(0.45), "pearl", 1.09)
    c.line("trim-" + i, points(1.13), "champagne")
    for (const d of [-1, 1]) {
      const g = c.group("flute-" + d + "-" + i, "滴灌花台")
      g.box("seat", [x - 1, 6, d * 15], [x + 1, 8, d * 16], "pearl")
      g.box("lamp", [x, 9, d * 16], [x, 11, d * 16], "lamp")
      if (i > 0 && i < 5) {
        g.box("bed", [x - 1, 6, 16 * d], [x + 4, 7, 17 * d], "herbarium", { tone: i % 4 })
        g.line(
          "vine",
          [
            [x, 12, d * 15],
            [x, 12, d * 16],
            [x, 8, d * 16],
          ],
          "ivy",
          0,
          { tone: i },
        )
      }
    }
    c.box("crossbar-" + i, [x, 16, -13], [x, 16, 13], "honey")
    c.box("ridge-" + i, [x, 27, -1], [x, 28, 1], "pearl")
    c.box("suspension-" + i, [x, 17, 0], [x, 26, 0], "fence")
  }
  // North, south and west entry vestibules; the cross aisle stays clear.
  for (const x of [-22, 20]) {
    for (const d of [-1, 1]) {
      c.box("door-" + x + "-" + d, [x - 2, 6, d * 12], [x + 2, 11, d * 18], "air")
      c.box("lamp-" + x + "-" + d, [x - 1, 11, d * 16], [x + 1, 11, d * 16], "milk")
    }
  }
  c.box("exit", [-37, 6, -2], [-35, 11, 2], "air")
  c.box("visor", [-38, 12, -3], [-35, 12, 3], "pearl")
}

function orchard(c: Craft) {
  for (const s of [-1, 1]) {
    const z = s * 6
    c.box("bed-" + s, [-15, 6, z - 2], [12, 7, z + 2], "pearl")
    c.box("channel-" + s, [-15, 7, z], [12, 7, z], "spring")
    for (const d of [-1, 1]) {
      c.box("crop-" + s + "-" + d, [-15, 8, z + d], [12, 11, z + d], "crop", { gold: +(s > 0) })
      c.box("net-" + s + "-" + d, [-15, 12, z + d], [12, 12, z + d], "fence")
      for (let i = 0; i < 7; i++) {
        const x = -14 + 4 * i
        c.box("stalk-" + s + "-" + d + "-" + i, [x, 9, z + d], [x, 11, z + d], "ivy", { tone: s > 0 ? 2 : 0 })
      }
    }
    c.box("line-" + s, [-18, 16, z], [17, 16, z], "turquoise")
    for (let i = 0; i < 4; i++) {
      const x = -14 + 8 * i
      c.box("sprinkler-" + s + "-" + i, [x, 14, z], [x, 16, z], "honey")
      c.box("spectrum-" + s + "-" + i, [x - 2, 14, z], [x + 2, 14, z], "milk")
    }
    c.box("water-" + s, [-16, 6, s * 12], [12, 7, s * 13], "glint")
    c.box("soil-" + s, [-16, 8, s * 12], [12, 9, s * 13], "herbarium", { tone: s < 0 ? 0 : 1 })
    for (let i = 0; i < 6; i++) {
      const x = -15 + 5 * i
      c.line(
        "climber-" + s + "-" + i,
        [
          [x, 9, s * 13],
          [x, 13, s * 12],
          [x + 1, 16, s * 12],
        ],
        "ivy",
        0.9,
        { tone: i % 5 },
      )
    }
    for (const x of [-28, 26]) {
      const g = c.group("grove-" + s + "-" + x, "柑橘试验床", [x, 0, s * 6])
      g.disc("pod", [0, 6, 0], 3.8, 2, "pot")
      tree(g, "citron", [0, 8, 0], x < 0 ? 12 : 9, s < 0 ? 0 : 2)
      g.disc("lemon", [0, 8, 0], 2.86, 2, "herbarium", { tone: 2 })
    }
    bench(c, "rest-" + s, [-17, 6, s * 7], 5, -90)
  }
  station(c, "counter", [31, 6, 0], -90)
}

function lotus(c: Craft) {
  c.disc("reflector", [0, 6, 0], 10.4, 1, "spring")
  c.band("rim", [0, 6, 0], 10.3, 11.5, 1, "champagne")
  c.disc("stem", [0, 7, 0], 1.8, 6, "turquoise", 1.32)
  c.disc("throat", [0, 12, 0], 2.45, 4, "lamp", 1.4)
  c.bulb("pollen", [0, 16, 0], [1.65, 1.74, 1.65], "milk")
  for (let k = 0; k < 12; k++) {
    const a = (k * tau) / 12
    const inner = k % 2 === 1
    const g = radial(c, "petal-" + k, "玉莲", a)
    const z = inner ? 4 : 8.2,
      y = inner ? 20 : 15.5
    const form = patch(
      [
        [
          [0, 10, 0],
          [0, 10, 0],
          [0, 10, 0],
        ],
        [
          [-3.65, 10.4, z * 0.59],
          [0, 10.1, z * 0.4],
          [3.65, 10.4, z * 0.59],
        ],
        [
          [-3.12, 12.7, z * 0.75],
          [0, 12.6, z],
          [3.12, 12.7, z * 0.75],
        ],
        [
          [0, y, z],
          [0, y, z],
          [0, y, z],
        ],
      ],
      { steps: [5, 7] },
    )
    g.add({
      id: "corolla",
      ...form,
      transform: { translate: [0.5, 0.5, 0.5] },
      fill: "petal",
      params: { inner: +inner },
    })
    if (!inner) {
      g.bulb("leaf", [0, 7, 6.6], [3, 0.92, 2.88], "grove")
      g.line(
        "vein",
        [
          [0, 7, 5],
          [0, 7, 8],
        ],
        "herb",
      )
    }
  }
}

function pavilion(c: Craft) {
  c.disc("path", [0, 5, 0], 20.5, 1, "tiles")
  c.band("apron", [0, 5, 0], 12.7, 17.8, 1, "elm")
  const sections = [
    [6, 17.7, 0],
    [12, 17.7, 0],
    [18, 16.85, 0.04],
    [23, 14, 0.14],
    [27, 10.1, 0.27],
    [29, 6.1, 0.37],
  ]
  for (let i = 0; i < 12; i++) {
    const a = ((i - 0.5) * tau) / 12
    const point = (row: number, u: number, extra = 0) => {
      const [y, r, twist] = sections[row]
      const lift = Math.sin(Math.PI * u) * twist
      return polar(r + lift * 5 + extra, y + lift * 8, a + twist + (u * tau) / 12)
    }
    const points = sections.flatMap((_, j) => range(5, (k) => offset(point(j, k / 4), 0.5, 0.5, 0.5)))
    const triangles: [number, number, number][] = []
    for (let j = 0; j < sections.length - 1; j++) {
      for (let k = 0; k < 4; k++) {
        const v = j * 5 + k
        triangles.push([v, v + 1, v + 6], [v + 6, v + 5, v])
      }
    }
    const b = c.group("petal-" + i, "旋瓣天窗")
    b.add({ id: "pane", kind: "face", points, triangles, fill: "shell" })
    b.line(
      "rib",
      range(6, (j) => point(j, 0)),
      "pearl",
      1.04,
    )
    b.line(
      "bead",
      range(6, (j) => point(j, 0, 0.9)),
      "champagne",
    )
    b.line(
      "crown",
      range(5, (j) => point(5, j / 4)),
      "pearl",
      0.94,
    )
    b.line(
      "rim",
      range(5, (j) => point(4, j / 4)),
      "honey",
    )
    b.line(
      "echo",
      range(5, (j) => point(2, j / 4)),
      "mist",
    )
    if (i % 3) {
      const g = radial(b, "trough", "香草窗", (i * tau) / 12)
      g.box("bench", [-3, 6, 18], [3, 7, 19], "pearl")
      g.box("bed", [-3, 8, 18], [3, 9, 19], "herbarium", { tone: i % 4 })
      g.line(
        "vine",
        [
          [0, 10, 18],
          [0, 12, 18],
          [1, 14, 18],
        ],
        "ivy",
        0.94,
        { tone: i % 5 },
      )
      if (i % 2) bench(g, "seat", [0, 6, 16], 3, 180)
      pendant(g, "lamp", [0, 17, 16], 5)
    }
  }
  for (let i = 0; i < 4; i++) {
    const g = radial(c, "porch-" + i, "门廊", (i * tau) / 4)
    g.box("portal", [-2, 6, 15], [2, 11, 20], "air")
    for (const s of [-1, 1]) g.box("jamb-" + s, [3 * s, 6, 17], [3 * s, 11, 19], "bone")
    g.box("visor", [-3, 12, 17], [3, 12, 19], "pearl")
    g.box("lamp", [-1, 12, 19], [1, 12, 19], "lamp")
  }
  c.arc("gilt", 17.8, 12, "champagne")
  c.arc("root", 5.8, 29, "champagne", 0.93)
  c.disc("crown", [0, 29, 0], 5.75, 1, "pane")
  lotus(c.group("lotus", "暖水玉莲"))
}

function pergola(c: Craft) {
  c.box("walk", [-4, 5, -8], [4, 5, 8], "tiles")
  for (const s of [-1, 1]) {
    c.box("beam-" + s, [s * 5, 13, -8], [s * 5, 14, 8], "elm")
    for (const d of [-1, 1]) {
      const f = c.group("col-" + s + "-" + d, "藤架", [5 * s, 0, 6 * d])
      f.box("column", [0, 6, 0], [0, 12, 0], "pearl")
      f.line(
        "brace",
        [
          [0, 10, 0],
          [-s * 3, 14, 0],
        ],
        "honey",
        0.9,
      )
      f.tile("lamp", [0, 9, -d], "lamp")
      f.line(
        "vine",
        [
          [0, 6, 0],
          [s, 10, 0],
          [0, 13, 0],
        ],
        "ivy",
        0.87,
        { tone: s < 0 ? 3 : 1 },
      )
    }
  }
  for (let i = -8; i <= 8; i += 2) {
    c.box("tie-" + i, [-6, 14, i], [6, 14, i], "pinewood")
    const d = Math.round(Math.sin(i * 0.53) * 3)
    c.box("crown-" + i, [d - 2, 15, i], [d + 2, 15, i + 1], "ivy", { tone: i < 0 ? 1 : 3 })
    c.line(
      "wisteria-" + i,
      [
        [d + 2, 14, i],
        [d + 2, i % 4 ? 11 : 12, i],
      ],
      "ivy",
      0,
      { tone: 3 },
    )
  }
}

export default defineBuilding({
  name: "授粉温室 · 玉莲水榭",
  namespace: "firstspring-nursery",
  seed: 279,
  palette,
  fills: nursery,
  cameras: gallery([
    camera("house", "温室花房", [-86, 53, 109], [5, 11, 25], 53),
    camera("lotus", "暖水玉莲", [13, 17, 63], [20, 13.5, 49], 75),
    camera("farm", "番茄试验场", [-23, 10, 1], [5, 11, 0], 79),
  ]),
  build() {
    const c = new Craft()
    capsule(c.group("gallery", "弧顶农场"))
    orchard(c.group("plants", "果蔬试验田"))
    pavilion(c.group("pond", "旋瓣水榭", [20, 0, 49]))
    pergola(c.group("trellis", "紫藤花架", [20, 0, 25]))
    return c.parts
  },
})
