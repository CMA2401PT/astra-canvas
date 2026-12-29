import { patch, type Point } from "astra-canvas"
import { Craft, polar, tau } from "./craft.ts"
import { bench, lantern, pendant, station, tree } from "./garden.ts"

// The south wall is open to the reed bed. Two glulam bows and six ribs carry
// the scarved roof, with the ridge lifted just above the observation window.
function blind(c: Craft) {
  c.box("platform", [-9, 5, -6], [9, 5, 6], "pinewood")
  c.box("mat", [-8, 5, -5], [8, 5, 5], "elm")
  c.box("desk", [-5, 6, 4], [5, 6, 5], "pinewood")
  c.box("table", [-5, 7, 4], [5, 7, 5], "elm")
  c.box("library", [1, 6, -5], [6, 9, -4], "books")
  c.box("shelf", [1, 10, -5], [6, 10, -4], "pinewood")
  c.box("back", [-7, 6, -6], [7, 11, -6], "lagoon")
  c.box("door", [-6, 6, -6], [-3, 10, -6], "air")
  const grid: Point[][] = [
    [
      [-10, 14, -7],
      [-4, 12, -8],
      [2, 11, -8],
      [10, 13, -6],
    ],
    [
      [-10, 12, -2],
      [-5, 13, -3],
      [5, 11, -2],
      [10, 13, -2],
    ],
    [
      [-10, 13, 3],
      [-4, 11, 4],
      [4, 12, 4],
      [10, 14, 4],
    ],
    [
      [-10, 16, 7],
      [-5, 14, 8],
      [4, 14, 8],
      [10, 17, 7],
    ],
  ]
  const cover = patch(grid, { steps: [18, 12] })
  c.add({ id: "cover", ...cover, fill: "turquoise", transform: { translate: [0.5, 0.5, 0.5] } })
  for (const i of [0, 3, 6, 9, 12, 15, 18]) {
    c.line("rib-" + i, cover.points.slice(i * 13, i * 13 + 13), i % 6 ? "champagne" : "pearl", 0.89)
  }
  for (const k of [0, 12])
    c.line(
      "eaves-" + k,
      cover.points.filter((_, i) => i % 13 === k),
      "pearl",
      1.06,
    )
  for (const s of [-1, 1]) {
    const x = s * 8
    c.box("louvre-" + s, [x, 6, -5], [x, 7, 4], "pinewood")
    c.box("screen-" + s, [x, 8, -4], [x, 11, 4], "pane")
    c.box("bough-" + s, [x, 11, -5], [x, 12, 4], "elm")
    for (const z of [-5, -1, 4]) {
      c.box("pillar-" + s + "-" + z, [x, 6, z], [x, 12, z], "coffee")
      c.line(
        "brace-" + s + "-" + z,
        [
          [x, 10, z],
          [s * 5, 12, z + 1],
        ],
        "honey",
      )
    }
    c.box("flowerbox-" + s, [x + s, 6, -4], [x + s, 7, 4], "herbarium", { tone: s < 0 ? 1 : 2 })
    c.tile("stool-" + s, [s * 3, 6, 2], "linen")
    c.tile("stand-" + s, [s * 3, 8, 4], "honey")
    c.box("binoculars-" + s, [s * 3, 9, 3], [s * 4, 9, 5], "iron")
    c.box("glass-" + s, [s * 3, 9, 5], [s * 4, 9, 5], "indicator")
    pendant(c, "lamp-" + s, [s * 4, 12, 0], 2)
    c.line(
      "vine-" + s,
      [
        [x, 14, 7],
        [x, 13, 8],
        [x, 10, 8],
      ],
      "ivy",
      0.91,
      { tone: s < 0 ? 4 : 0 },
    )
  }
  c.line(
    "bent",
    [
      [-8, 11, 4],
      [-5, 12, 4],
      [5, 12, 4],
      [8, 11, 4],
    ],
    "elm",
    0.93,
  )
  c.box("path", [5, 5, 6], [8, 5, 13], "elm")
  c.box("plaque", [1, 7, -3], [6, 7, -3], "honey")
  c.box("catalogue", [2, 8, -3], [5, 8, -3], "glint")
  bench(c, "seat", [-1, 6, -2], 3)
}

function plots(c: Craft) {
  // Matched cold frames hold untreated and warmed specimens side by side.
  c.box("field", [-10, 5, -5], [10, 5, 5], "tiles")
  c.box("aisle", [-1, 5, -5], [1, 5, 5], "elm")
  for (const s of [-1, 1]) {
    for (const d of [-1, 1]) {
      const g = c.group("bed-" + s + "-" + d, "对照样本", [s * 6, 0, d * 3])
      g.box("frame", [-3, 6, -2], [3, 6, 2], "pinewood")
      g.box("bulbs", [-2, 6, -1], [2, 7, 1], "herbarium", { tone: s < 0 ? 1 : d < 0 ? 0 : 2 })
      g.box("light", [-2, 7, 2], [2, 7, 2], s < 0 ? "saffron" : "indicator")
      g.box("lid", [-3, 8, -1], [3, 8, 2], "pane")
      g.box("hood", [-3, 9, -2], [3, 9, 0], "lagoon")
      g.box("back", [-3, 7, -2], [3, 8, -2], "mist")
      for (const side of [-1, 1]) {
        g.box("rail-" + side, [3 * side, 7, -2], [3 * side, 8, 2], "pearl")
        g.tile("knob-" + side, [3 * side, 9, -2], "honey")
      }
    }
  }
  c.box("duct", [-10, 6, -5], [-10, 6, 5], "honey")
  c.box("line", [10, 6, -5], [10, 6, 5], "turquoise")
}

function metering(c: Craft) {
  c.disc("plinth", [0, 5, 0], 5.78, 1, "tiles")
  c.disc("base", [0, 6, 0], 2.2, 1, "iron")
  c.box("mast", [0, 6, 0], [0, 22, 0], "mist")
  for (const y of [8, 13, 18]) c.tile("band-" + y, [0, y, 0], "saffron")
  c.tile("beacon", [0, 23, 0], "lamp")
  c.box("anemometer", [-4, 19, 0], [3, 19, 0], "honey")
  c.box("rod", [-4, 19, 0], [-4, 21, 0], "iron")
  for (let i = 0; i < 3; i++) {
    const [x, , z] = polar(2.5, 0, (i * tau) / 3)
    c.line(
      "spoke-" + i,
      [
        [-4, 21, 0],
        [-4 + x, 21, z],
      ],
      "mist",
    )
    c.bulb("cup-" + i, [-4 + x, 21, z], [1.05, 0.93, 1.05], "pearl")
  }
  c.box("gauge", [3, 19, 0], [3, 21, 0], "iron")
  c.disc("funnel", [3, 21, 0], 0.8, 2, "pearl", 1.74)
  c.box("boom", [-2, 14, 0], [4, 14, 0], "honey")
  c.box("screen", [2, 10, -1], [4, 13, 1], "mist")
  for (const y of [10, 12]) c.box("louvre-" + y, [2, y, -1], [4, y, 1], "pearl")
  c.line(
    "cable",
    [
      [3, 10, -1],
      [3, 8, -1],
      [0, 7, 0],
    ],
    "shark",
  )
  for (let i = 0; i < 3; i++) {
    const a = ((i + 0.5) * tau) / 3
    c.line("stay-" + i, [[0, 17, 0], polar(4.6, 6, a)], "shark")
    c.disc("anchor-" + i, polar(4.6, 6, a), 1.3, 1, "bone")
  }
  station(c, "readout", [0, 6, 6])
}

function cargo(c: Craft) {
  // A nursery handcart carries a tray of cuttings and a single young sapling.
  c.box("chassis", [-1, 7, -3], [1, 7, 3], "shark")
  c.box("load", [-1, 8, -2], [1, 8, 2], "elm")
  c.box("tray", [-1, 9, 1], [1, 10, 2], "herbarium", { tone: 1 })
  c.box("pot", [-1, 9, -2], [1, 9, -1], "tea")
  tree(c, "sapling", [0, 10, -1], 5, 0)
  for (const s of [-1, 1]) {
    for (const z of [-2, 2]) {
      c.box("wheel-" + s + "-" + z, [s * 2, 6, z], [s * 2, 7, z], "pitch")
      c.tile("hub-" + s + "-" + z, [s, 6, z], "iron")
    }
    c.box("handle-" + s, [s, 7, 3], [s, 9, 4], "honey")
  }
  c.tile("grip", [0, 9, 4], "coffee")
}

function rills(c: Craft) {
  // Feed the paired shallow rills from the copper header just underneath the
  // south terrace. The little cascades are solid glass to keep the steps dry.
  for (const d of [-1, 1]) {
    const x = 30 + 7 * d
    const g = c.group("pool-" + d, "温泉浅渠", [x, 0, 0])
    g.box("rim", [-2, 6, 34], [2, 6, 45], "bone")
    g.box("flow", [-1, 6, 34], [1, 6, 44], "spring")
    g.box("header", [-1, 11, 32], [1, 12, 34], "honey")
    g.box("gate", [-1, 10, 34], [1, 10, 34], "turquoise")
    g.box("water", [-1, 7, 34], [1, 10, 34], "jet")
    g.box("foam", [-1, 6, 35], [1, 6, 35], "foam")
    g.box("flowers", [2 * d, 7, 36], [2 * d, 8, 43], "herbarium", { tone: d < 0 ? 1 : 0 })
    g.box("moss", [-2 * d, 7, 38], [-2 * d, 8, 41], "herbarium", { tone: 2 })
    g.tile("lily", [d, 7, 40], "grove")
    g.tile("bud", [d, 8, 40], "blush")
  }
}

function arcade(c: Craft) {
  for (const side of [-1, 1]) {
    const z = -30 + 4 * side
    c.line(
      "support-" + side,
      [
        [-52, 7, z],
        [-52, 12, z],
        [-48, 16, z],
        [-43, 17, z],
        [-39, 16, z],
      ],
      "pearl",
      1.26,
    )
    c.line(
      "inner-" + side,
      [
        [-51, 9, z],
        [-49, 14, z],
        [-45, 16, z],
        [-40, 16, z],
        [-37, 13, z],
      ],
      "honey",
    )
    c.box("base-" + side, [-53, 6, z - 1], [-51, 8, z + 1], "bone")
    c.box("light-" + side, [-53, 9, z], [-53, 12, z], "lamp")
    c.box("header-" + side, [-54, 17, z], [-41, 17, z], "champagne")
    if (side === 1) {
      c.box("bloom", [-51, 20, z], [-41, 21, z], "herbarium", { tone: 1 })
      for (let j = 0; j < 6; j++) {
        const x = -51 + 2 * j
        c.line(
          "vine-" + j,
          [
            [x, 21, z],
            [x, 21, z + 2],
            [x, 17 - (j % 3), z + 2],
          ],
          "ivy",
          0,
          { tone: j % 5 },
        )
      }
    }
  }
}

export function fieldwork(c: Craft) {
  blind(c.group("hide", "观鸟廊", [64, 0, 45]))
  plots(c.group("sample", "北园对照床", [44, 0, -60]))
  metering(c.group("met", "自动气象站", [20, 0, -82]))
  cargo(c.group("wagon", "育苗手推车", [-13, 0, 29], 90))
  rills(c.group("rills", "温泉水道"))
  arcade(c.group("arch", "换热连廊"))
  for (const [x, z, h] of [
    [14, 84, 6],
    [26, 84, 6],
    [-92, 45, 5],
    [-82, 35, 5],
    [-43, 35, 5],
    [-22, 45, 5],
    [2, 51, 5],
    [1, 60, 5],
    [52, 62, 5],
    [79, 57, 5],
    [-39, -12, 6],
    [34, -68, 5],
    [65, -63, 5],
  ]) {
    lantern(c, "post-" + x + "-" + z, [x, 6, z], h)
  }
}
