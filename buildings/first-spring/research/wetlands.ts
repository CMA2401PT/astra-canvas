import { seedFor, type Point } from "astra-canvas"
import { Craft, offset, polar, radial, range, tau } from "./craft.ts"
import { bench, lantern, tree } from "./garden.ts"

// Free-hanging racemes are rooted at the tips of bent scaffold branches.
// Their lower ends follow smooth changes in the direction and length of each bough.
function weeping(c: Craft, h: number, warm: boolean) {
  const rand = (key: number) => seedFor(h * 937, key) / 4294967296
  const trunk: Point[] = [
    [0, 6, 0],
    [1, 6 + 0.28 * h, 0],
    [2, 6 + 0.4 * h, 1],
    [1, 6 + 0.67 * h, 1],
  ]
  const bark = warm ? "bark" : "coffee"
  c.line("trunk", trunk, bark, 1.46)
  for (let j = 0; j < 9; j++) {
    const g = c.group("bough-" + j, "簇枝")
    const a = 2.399963 * j
    const r = (0.29 + 0.13 * rand(j)) * h
    const y = 6 + h * (0.59 + j * 0.034)
    const elbow = polar(r * 0.67, y - h * 0.14, a + 0.2)
    const tip = polar(r, y, a)
    g.line("arm", [trunk[j < 5 ? 2 : 3], elbow, tip], bark, 0.99)
    g.line("root", [[0, 7, 0], polar(3.7, 6, a)], bark)
    g.bulb("heart", tip, [r * 0.74, h * 0.19, r * 0.76], "crown", { tone: warm && j % 4 ? 1 : 0 })
    g.bulb("veil", offset(elbow, 0, h * 0.18, 0), [r * 0.58, h * 0.14, r * 0.62], "crown", {
      tone: warm && j % 3 ? 1 : 0,
    })
    for (let k = 0; k < 8; k++) {
      const angle = a - 1.9 + k * 0.49
      const p = offset(polar(r * 0.52, y, angle), tip[0], -h * 0.012, tip[2])
      const hang = (0.19 + 0.34 * rand(81 * j + k + 177)) * h
      const [dx, , dz] = polar(1, 0, angle)
      const q = offset(p, dx, -hang * 0.58, dz)
      const end = offset(q, -0.55 * dx, -hang * 0.42, -0.55 * dz)
      const f = warm ? ((j + k) % 3 === 0 ? "rose" : "sakura") : (j + k) % 3 === 0 ? "herb" : "fern"
      g.line("spray-" + k, [p, q, end], f, k % 2 ? 0 : 0.91)
      if (k % 3 === 0) g.line("tuft-" + k, [end, offset(end, 0, -2, 0)], warm ? "blush" : "herb")
    }
  }
  c.bulb("crest", [1, 6 + 0.87 * h, 1], [0.28 * h, 0.16 * h, 0.28 * h], "crown", { tone: +warm })
}

function swan(c: Craft, turn: number) {
  c.bulb("body", [0, 0, 0], [1.76, 1.15, 2.72], "pearl")
  for (const d of [-1, 1]) {
    c.line(
      "wing-" + d,
      [
        [d, 0, 1],
        [d, 1, -1],
        [d, 1, -2],
      ],
      "mist",
      0.88,
    )
    c.line(
      "feathers-" + d,
      [
        [d, 1, 0],
        [d, 1, -2],
        [0, 1, -3],
      ],
      "pearl",
    )
  }
  c.line(
    "neck",
    [
      [0, 0, 2],
      [0, 2, 2],
      [0, 3, 1],
      [0, 4, 2],
    ],
    "pearl",
  )
  c.tile("face", [turn, 4, 2], "pitch")
  c.tile("beak", [turn * 2, 4, 2], "saffron")
}

function wetland(c: Craft) {
  const reeds = [
    [-88, 58],
    [-84, 50],
    [-68, 56],
    [-72, 69],
    [-82, 72],
    [-91, 67],
    [-59, 65],
    [53, 77],
    [57, 70],
    [69, 66],
    [79, 70],
    [78, 80],
    [89, 65],
    [67, 84],
    [18, -57],
    [5, -62],
  ]
  for (const [x, z] of reeds) {
    const g = c.group("reed-" + x + "-" + z, "蒲草", [x, 6, z])
    g.bulb("clump", [0, 0, 0], [2.4, 1.35, 2.3], "crown", { tone: 0 })
    for (const d of [-1, 0, 1]) {
      const height = 1 + Math.abs((x + z * d) % 3)
      g.box("stem-" + d, [d, 0, d], [d, height, d], "herb")
      g.tile("cap-" + d, [d, height + 1, d], "honey")
    }
  }
  // Side by side, with their necks turned into the current.
  swan(c.group("swan-north", "天鹅", [-80, 6, 60]), 1)
  swan(c.group("swan-south", "天鹅", [-73, 6, 64], 180), 1)
  for (let i = 0; i < 3; i++) {
    c.box("duckling-" + i, [-84 + i * 2, 6, 54 - (i % 2)], [-84 + i * 2, 6, 55 - (i % 2)], "bone")
    c.tile("head-" + i, [-84 + i * 2, 7, 55 - (i % 2)], "pearl")
  }
  for (const [x, z] of [
    [-88, 62],
    [-87, 65],
    [-83, 67],
    [-67, 65],
    [57, 76],
    [63, 80],
    [75, 74],
    [72, 78],
    [12, -62],
  ]) {
    c.disc("lily-" + x + "-" + z, [x, 6, z], 1.73, 1, x % 2 ? "grove" : "fern")
    if (z % 2 === 0) c.tile("blush-" + x + "-" + z, [x, 7, z], "sakura")
  }
  // A sheltered platform on the sampling walk.
  c.box("pier", [-69, 5, 57], [-61, 5, 65], "pinewood")
  c.box("sunward", [-69, 6, 57], [-69, 6, 65], "fence")
  for (const z of [57, 65]) {
    c.box("edge-" + z, [-69, 6, z], [-66, 6, z], "fence")
    lantern(c, "light-" + z, [-69, 6, z], 4)
  }
  c.box("rail", [-61, 6, 54], [-61, 6, 71], "fence")
  bench(c, "bench", [-65, 6, 61], 3, -90)
}

function sculpture(c: Craft) {
  c.disc("paving", [0, 5, 0], 8.95, 1, "tiles")
  c.disc("basin", [0, 6, 0], 7.4, 1, "spring")
  c.band("rim", [0, 6, 0], 6.32, 7.6, 1, "pearl")
  c.disc("base", [0, 7, 0], 2.66, 1, "turquoise")
  for (let j = 0; j < 6; j++) {
    const a = (tau * j) / 6
    c.line(
      "stream-" + j,
      range(12, (i) => polar(1 + (4.9 * i) / 11, 7 + Math.sin((i / 11) * Math.PI) * 2.3, a)),
      "jet",
    )
    c.tile("spray-" + j, polar(5.8, 7, a), "foam")
  }
  c.line(
    "jet",
    [
      [0, 7, 0],
      [-1, 10, 0],
      [0, 13, 0],
    ],
    "tide",
    1.34,
  )
  for (let i = 0; i < 3; i++) {
    const a = 1.72 + (i * tau) / 3
    c.line(
      "stem-" + i,
      [polar(1.7, 7, a), polar(2, 10, a - 0.78), polar(1.55, 12, a - 1.52), [0, 14, 0]],
      "champagne",
      0.93,
    )
  }
  const g = radial(c, "swallow", "青铜归燕", -0.32, [0, 14, 0])
  g.line(
    "body",
    [
      [0, -1, -3],
      [0, 0, 0],
      [0, 1, 3],
    ],
    "turquoise",
    1.55,
  )
  g.bulb("throat", [0, 1, 3], [1.56, 1.36, 1.74], "champagne")
  g.tile("beak", [0, 1, 5], "honey")
  for (const s of [-1, 1]) {
    g.tile("eye-" + s, [s, 2, 3], "pitch")
    g.line(
      "tail-" + s,
      [
        [0, -1, -2],
        [s, -2, -4],
        [3 * s, -1, -7],
      ],
      "turquoise",
      0.94,
    )
    g.line(
      "edge-" + s,
      [
        [0, -1, -3],
        [2 * s, -2, -5],
        [3 * s, -1, -7],
      ],
      "champagne",
    )
    g.line(
      "shoulder-" + s,
      [
        [0, 0, 0],
        [3 * s, 1, 1],
        [6 * s, 3, 0],
        [9 * s, 6, -3],
      ],
      "champagne",
      1.06,
    )
    g.line(
      "leading-" + s,
      [
        [0, 0, 1],
        [3 * s, 1, 2],
        [6 * s, 3, 1],
        [9 * s, 6, -3],
      ],
      "honey",
    )
    g.line(
      "trailing-" + s,
      [
        [0, -1, -1],
        [3 * s, 0, -1],
        [6 * s, 2, -2],
        [9 * s, 6, -3],
      ],
      "turquoise",
      1.16,
    )
    g.line(
      "feather-" + s,
      [
        [0, -1, -2],
        [4 * s, 0, -3],
        [8 * s, 4, -3],
      ],
      "glint",
      0.95,
    )
  }
}

export function gardens(c: Craft) {
  wetland(c.group("marsh", "天鹅观察池"))
  sculpture(c.group("fountain", "归燕涌泉", [30, 0, 59]))
  for (const [x, z, h, warm] of [
    [-87, 50, 18, 0],
    [-56, 60, 14, 1],
    [47, 77, 16, 0],
    [87, 58, 17, 1],
    [0, -57, 19, 0],
    [-81, -77, 13, 1],
    [1, 27, 16, 1],
    [66, 28, 16, 0],
  ]) {
    weeping(c.group("willow-" + x, warm ? "垂枝海棠" : "暖泉垂柳", [x, 0, z]), h, !!warm)
  }
  for (const [x, z, h, tone] of [
    [-89, 31, 11, 1],
    [-54, 46, 13, 2],
    [-58, 75, 9, 0],
    [-19, 82, 10, 1],
    [3, 56, 12, 2],
    [42, 78, 12, 1],
    [90, 36, 13, 2],
    [65, 51, 11, 1],
    [4, 76, 10, 0],
    [-10, -79, 15, 0],
    [-53, -72, 11, 1],
    [45, -81, 12, 1],
    [56, -56, 15, 0],
    [-43, -8, 12, 1],
    [-93, -10, 10, 0],
  ]) {
    tree(c, "tree-" + x + "-" + z, [x, 6, z], h, tone, 0.51)
  }
}
