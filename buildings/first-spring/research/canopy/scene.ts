import { defineBuilding, type Fills } from "astra-canvas"
import { Craft, camera, gallery, fills, mod, palette, polar, radial, tau } from "../craft.ts"
import { bench, glasshouse, glazing, lantern, pendant, station, tree } from "../garden.ts"
import { motherTree } from "./tree.ts"

const hall: Fills = {
  ...fills,
  ...glazing,
  compass: {
    name: "种库的八瓣拼花",
    preview: "bone",
    apply({ local: [x, , z] }) {
      const a = Math.atan2(x - 0.5, z - 0.5),
        r = Math.hypot(x - 0.5, z - 0.5)
      const rose = r - 18 - 5 * Math.cos(8 * a)
      if (Math.abs(rose) < 0.75 || Math.abs(r - 10) < 0.5 || Math.abs(r - 28) < 0.7) return "honey"
      if (Math.abs(rose) < 2.4 && r < 19) return "turquoise"
      if (Math.abs(Math.sin(a * 4)) * r < 4.4) return "pearl"
      return rose > 0 ? "bone" : "elm"
    },
  },
  windows: {
    name: "恒温库拱窗",
    preview: "lagoon",
    apply({ local: [x, y, z] }) {
      const a = Math.atan2(x - 0.5, z - 0.5),
        r = Math.hypot(x - 0.5, z - 0.5)
      if (r < 34) return
      const q = mod((a * 20) / tau + 0.5, 1) - 0.5
      if (y < 7 || y > 16.1 || Math.abs(q) > 0.42) return "iron"
      if (y > 16 - 12 * q * q) return "honey"
      if (Math.abs(q) < 0.046) return "champagne"
      return y > 14.2 ? "sun" : "lagoon"
    },
  },
  researchBooks: {
    name: "种质档案",
    preview: "books",
    apply({ local: [x, y], random }) {
      if (Math.floor(y) % 4 === 0 || (Math.abs(x - 0.5) + 0.1) % 3 < 1) return "coffee"
      return random() < 0.3 ? "desk" : "books"
    },
  },
  walk: {
    name: "树冠回廊",
    preview: "elm",
    apply({ local: [x, y, z] }) {
      x -= 0.5
      z -= 0.5
      const a = Math.atan2(x, z),
        r = Math.hypot(x, z)
      if (r < 25.6 || (a < -0.34 && a > -1.86)) return
      const edge = r < 26.75 || r > 29.6
      if (y > 33) return edge ? "fence" : undefined
      if (y > 32) return edge ? "pearl" : "elm"
      return edge ? "honey" : "iron"
    },
  },
  fruit: {
    name: "花架",
    preview: "sakura",
    apply({ random, params: p, uvw: [, v] }) {
      if (v < 0.4) return "grove"
      const petal = ["sakura", "rose", "nasturtium", "clematis"][p.tone]
      return random() < 0.51 ? petal : random(1) < 0.6 ? "herb" : "fern"
    },
  },
}

function archive(c: Craft) {
  c.disc("floor", [0, 5, 0], 42.5, 1, "compass")
  c.disc("glazing", [0, 6, 0], 35.55, 12, "windows")
  c.band("clerestory", [0, 17, 0], 31.5, 38, 1, "champagne")
  c.disc("soffit", [0, 18, 0], 41, 1, "bone")
  c.disc("cornice", [0, 19, 0], 42.2, 1, "compass")
  c.band("crown", [0, 19, 0], 39, 42.25, 1, "pearl")
  c.band("flashing", [0, 18, 0], 40.3, 42.35, 1, "champagne")
  c.band("edge", [0, 17, 0], 39.8, 41.7, 1, "iron")
  c.arc("lightwell", 32.4, 17, "milk")
  for (let j = 0; j < 20; j++) {
    const a = ((j + 0.5) * tau) / 20
    const g = radial(c, "arch-" + j, "双曲拱座", a)
    g.box("keel", [-2, 6, 36], [2, 7, 40], "bone")
    g.box("shoe", [-1, 8, 37], [1, 8, 39], "honey")
    g.box("pilaster", [-1, 9, 37], [1, 13, 39], "pearl")
    g.line(
      "lamp",
      [
        [0, 9, 39],
        [0, 13, 39],
      ],
      "lamp",
    )
    for (const d of [-1, 1]) {
      g.line(
        "fork-" + d,
        [
          [0, 13, 38],
          [2 * d, 15, 39],
          [5 * d, 17, 39],
        ],
        "pearl",
        1.44,
      )
      g.line(
        "gold-" + d,
        [
          [0, 13, 40],
          [3 * d, 16, 40],
          [5 * d, 17, 40],
        ],
        "honey",
      )
    }
    g.line(
      "brace",
      [
        [0, 13, 38],
        [0, 17, 33],
      ],
      "bone",
      1.25,
    )
    if (j === 0 || j === 19 || j === 4 || j === 5 || j === 12 || j === 13) continue
    g.box("flowerbox", [-4, 20, 39], [4, 20, 41], "bone")
    g.box("bouquet", [-4, 21, 39], [4, 22, 41], "fruit", { tone: j % 4 })
    for (let i = 0; i < 4; i++) {
      const x = 2 * i - 3
      g.line(
        "vine-" + i,
        [
          [x, 21, 41],
          [x, 21, 42],
          [x, 13 + ((j + 3 * i) % 6), 42],
        ],
        "ivy",
        0,
        { tone: (i + j) % 5 },
      )
    }
    if (j % 2 === 1) tree(g, "crown", [0, 22, 40], j % 3 ? 9 : 12, 1)
  }
  for (let i = 0; i < 4; i++) {
    const g = radial(c, "gate-" + i, "恒温入口", (i * tau) / 4)
    g.box("open", [-3, 6, 32], [3, 12, 37], "air")
    for (const s of [-1, 1]) g.box("jamb-" + s, [s * 4, 6, 34], [s * 4, 12, 36], "pearl")
    g.box("porch", [-4, 13, 34], [4, 13, 38], "champagne")
    g.box("light", [-2, 12, 36], [2, 12, 36], "milk")
  }
  // A transparent seed archive surrounds the growing chamber below the tree.
  c.disc("core", [0, 6, 0], 6, 12, "iron")
  c.band("drum", [0, 6, 0], 6, 8.4, 12, "lagoon")
  for (let y = 6; y < 18; y += 3) {
    c.band("label-" + y, [0, y, 0], 6.9, 8.9, 1, "honey")
    c.band("light-" + y, [0, y + 1, 0], 5, 6.8, 1, "indicator")
  }
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) * tau) / 8
    const g = radial(c, "desk-" + i, "树种档案与研究台", a)
    g.disc("plinth", [0, 6, 16], 2.2, 2, "pearl")
    g.disc("vein", [0, 8, 16], 1.45, 8, "turquoise")
    g.disc("flare", [0, 16, 16], 1.5, 2, "champagne", 3.2)
    g.box("files", [-5, 6, 29], [5, 12, 30], "researchBooks")
    g.box("cornice", [-6, 13, 29], [6, 13, 30], "elm")
    g.box("lights", [-4, 13, 28], [4, 13, 28], "milk")
    for (const d of [-1, 1]) g.box("stack-" + d, [6 * d, 6, 29], [6 * d, 12, 30], "pinewood")
    if (i % 2 === 1) {
      station(g, "instrument", [0, 6, 20])
      pendant(g, "pendant", [0, 17, 22], 5)
    } else {
      bench(g, "seating", [0, 6, 21], 7)
      g.box("table", [-3, 6, 24], [3, 6, 25], "pinewood")
      g.tile("sample", [2, 7, 24], "sun")
      g.tile("tray", [1, 7, 24], "glint")
      pendant(g, "pendant", [0, 17, 24], 5)
    }
  }
}

function conservatory(c: Craft) {
  const rings: [number, number][] = [
    [0, 31.5],
    [6, 31.6],
    [14, 32],
    [20, 31.7],
    [26, 30.6],
    [32, 28.4],
    [38, 25],
    [43, 20.6],
    [47, 15.3],
    [50, 9.6],
    [51, 5.4],
  ]
  glasshouse(c, 20, rings, 20, true)
  for (let j = 0; j < 20; j++) {
    const a = ((j + 0.5) * tau) / 20
    const g = radial(c, "shell-" + j, "回廊桁架", a)
    if (j < 14 || j > 18)
      g.line(
        "brace",
        [
          [0, 27, 31],
          [0, 30, 29],
          [0, 31, 26],
        ],
        "champagne",
        0.87,
      )
    if (j % 2) {
      // Hanging gold and pearl arches trace the spring line of the dome.
      g.line(
        "promenade",
        [
          [-7, 22, 34],
          [-6, 28, 34],
          [0, 34, 33],
          [6, 28, 34],
          [7, 22, 34],
        ],
        "pearl",
        1.08,
      )
      g.line(
        "spine",
        [
          [-5, 28, 35],
          [0, 33, 34],
          [5, 28, 35],
        ],
        "honey",
      )
      g.bulb("lock", [0, 33, 34], [1.3, 2, 1.2], "lamp")
      g.line(
        "joint",
        [
          [0, 20, 34],
          [0, 26, 34],
          [0, 33, 33],
        ],
        "pearl",
        1.05,
      )
    }
  }
  // Orient one opening towards the high-level walkway to the weather tower.
  for (const j of [0, 5, 10, 13, 15]) {
    const g = radial(c, "gate-" + j, "风斗", (j * tau) / 20)
    g.box("door", [-3, 20, 29], [3, 27, 36], "air")
    for (const s of [-1, 1]) {
      g.box("arch-" + s, [s * 4, 20, 31], [s * 4, 26, 35], "pearl")
      g.box("bar-" + s, [s * 4, 21, 35], [s * 4, 25, 35], "honey")
    }
    g.line(
      "visor",
      [
        [-4, 26, 35],
        [0, 29, 35],
        [4, 26, 35],
      ],
      "honey",
      1.12,
    )
    g.box("visor-cap", [-4, 27, 31], [4, 27, 34], "sun")
    g.box("lintel", [-1, 28, 35], [1, 28, 35], "lamp")
  }
  // A public gallery among the branches, reached on a stair winding around
  // the western wall. The flight and its opening are on the same radius.
  c.disc("catwalk", [0, 31, 0], 30.6, 3, "walk")
  for (let t = 0; t < 13; t++) {
    const a = -1.68 + t * 0.112
    const step = radial(c, "step-" + t, "上层步道", a)
    step.box("tread", [-2, 19 + t, 26], [2, 20 + t, 30], t % 4 ? "elm" : "pinewood")
    step.box("guard", [-2, 21 + t, 26], [2, 21 + t, 26], "fence")
    step.box("fascia", [-2, 19 + t, 26], [2, 19 + t, 26], "honey")
  }
  c.disc("vent", [0, 72, 0], 5.65, 2, "turquoise")
  c.disc("oculus", [0, 74, 0], 4.82, 2, "milk")
  c.disc("rim", [0, 76, 0], 5.8, 2, "champagne", 4.4)
  c.disc("filament", [0, 78, 0], 2.46, 8, "lamp", 0.5)
  for (let j = 0; j < 7; j++) {
    const a = (j * tau) / 7
    c.line(
      "shoot-" + j,
      [polar(4, 77, a), polar(5, 80, a), polar(4, 82, a + 0.25), polar(2, 86, a + 0.43)],
      "pearl",
      0.94,
    )
  }
  c.tile("tip", [0, 85, 0], "champagne")
}

function visitors(c: Craft) {
  c.box("forecourt", [-21, 18, 33], [21, 19, 41], "pearl")
  c.box("cap", [-21, 18, 41], [21, 18, 41], "champagne")
  c.box("stripe", [-20, 19, 38], [20, 19, 38], "honey")
  c.box("rail", [-9, 20, 41], [9, 20, 41], "lagoon")
  c.box("planter", [-8, 20, 40], [8, 21, 40], "herbarium", { tone: 1 })
  for (const d of [-1, 1]) {
    c.box("brace-" + d, [8 * d, 6, 39], [9 * d, 17, 40], "bone")
    c.line(
      "rib-" + d,
      [
        [8 * d, 11, 41],
        [6 * d, 15, 41],
        [3 * d, 17, 41],
        [0, 18, 41],
      ],
      "pearl",
      1.42,
    )
    c.line(
      "arch-" + d,
      [
        [9 * d, 8, 42],
        [8 * d, 13, 42],
        [5 * d, 16, 42],
        [0, 18, 42],
      ],
      "champagne",
    )
    const center = 15 * d
    for (let i = 0; i < 14; i++) {
      const y = 6 + i,
        z = 55 - i
      c.box("tread-" + d + "-" + i, [center - 4, 6, z], [center + 4, y, z], i % 7 === 6 ? "bone" : "pearl")
      for (const j of [-1, 1]) {
        const x = center + 5 * j
        c.box("wall-" + d + "-" + i + "-" + j, [x, 6, z], [x, y + 1, z], "bone")
        c.tile("rail-" + d + "-" + i + "-" + j, [x, y + 2, z], i % 4 ? "honey" : "lamp")
      }
    }
    lantern(c, "post-" + d, [center + 5 * d, 6, 57], 6)
    c.box("doorstep-" + d, [10 * d, 5, 56], [20 * d, 5, 58], "tiles")
  }
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) * tau) / 8
    if (i === 6) continue
    const g = radial(c, "court-" + i, "林下观赏席", a)
    g.box("flowers", [-4, 20, 20], [4, 21, 21], "herbarium", { tone: i % 4 })
    bench(g, "bench", [0, 20, 18], 5, 180)
    lantern(g, "lantern", [5, 20, 20], 4)
    if (i === 5 || i === 7) continue
    g.disc("pot", [0, 20, 24], 2.6, 2, "pot")
    tree(g, "fruit", [0, 22, 24], 8, i === 4 ? 1 : 2)
  }
}

export default defineBuilding({
  name: "暖泉种库 · 千枝母树",
  namespace: "firstspring-rose",
  seed: 1513,
  palette,
  fills: hall,
  cameras: gallery([
    camera("garden", "花房穹顶", [-79, 53, 126], [0, 37, 4], 43),
    camera("tree", "穹下春天", [0.5, 23, 30], [1, 36, 0], 78),
    camera("archive", "种质档案", [-2, 9, 31], [3, 11, 0], 76),
  ]),
  build({ random }) {
    const c = new Craft()
    archive(c.group("seedbank", "暖泉种库"))
    conservatory(c.group("crystal", "母树花房"))
    visitors(c.group("stairs", "正门与花坛"))
    motherTree(c.group("sakura", "千枝母树"), random)
    return c.parts
  },
})
