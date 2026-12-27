import { defineBuilding, loft, regular, type Fills } from "astra-canvas"
import { Craft, camera, gallery, fills, mod, palette, polar, radial, range, tau } from "../craft.ts"
import { bench, glazing, lantern, pendant, station, tree } from "../garden.ts"

const fins: Fills = {
  ...fills,
  ...glazing,
  filter: {
    name: "日冕观测罩",
    preview: "cobalt",
    apply({ local: [x, y, z] }) {
      const a = Math.atan2(x, z)
      if (Math.abs(x) < 4.8 && z > -0.8 && y > 28) return
      if ((Math.abs(x) < 6.5 && z > -0.8 && y > 28) || y > 40) return "pearl"
      if (y < 26) return Math.abs(x) < 3.5 && z > 0 ? undefined : "lagoon"
      const strip = mod((a * 16) / tau + 0.5, 1)
      if (strip < 0.09 || strip > 0.91) return "honey"
      if (y < 28 || (y > 34 && y < 35)) return "mist"
      return Math.cos(a * 8) > 0.45 ? "turquoise" : "cobalt"
    },
  },
  intake: {
    name: "换热壁",
    preview: "lagoon",
    apply({ local: [x, y, z] }) {
      x -= 0.5
      z -= 0.5
      if (Math.hypot(x, z) < 15.9) return
      const a = Math.atan2(x, z)
      if (y < 7 || y > 16) return "iron"
      if (Math.cos(a * 16) < -0.71) return "pearl"
      return y > 14 ? "sun" : "lagoon"
    },
  },
}

function recovery(c: Craft, hot: boolean) {
  const r = hot ? 6.2 : 4.85,
    top = hot ? 30 : 26
  const color = hot ? "saffron" : "indicator"
  c.disc("shoe", [0, 6, 0], r + 0.8, 2, "shark")
  c.disc("sump", [0, 8, 0], r + 0.55, 1, "honey")
  c.disc("jacket", [0, 9, 0], r - 1.55, top - 10, "iron")
  c.disc("cap", [0, top - 1, 0], r + 0.55, 2, "pearl", r - 1.4)
  c.disc("head", [0, top + 1, 0], r - 1.4, 1, "honey")
  c.disc("skylight", [0, top + 2, 0], r - 2.3, 1, "lagoon")
  c.line(
    "coil",
    range(116, (i) => polar(r - 0.54, 9 + (i / 115) * (top - 11), i * 0.31)),
    color,
    1.03,
  )
  for (const y of [9, 15, top - 2]) {
    c.arc("hoop-" + y, r + 0.05, y, "honey", 0.95)
    c.arc("ridge-" + y, r + 0.27, y + 1, "champagne")
  }
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) * tau) / 8
    c.line(
      "support-" + i,
      [polar(r + 0.5, 8, a), polar(r + 0.5, top - 2, a), polar(r - 1, top, a)],
      i % 2 ? "mist" : "pearl",
      0.97,
    )
    c.line("sensor-" + i, [polar(r + 1, 11, a), polar(r + 1, 13, a)], "milk")
    c.line("slat-" + i, [polar(r - 2.4, top + 2, a), polar(r - 2.4, top + 2, a + Math.PI)], "shark")
  }
  const height = hot ? 23 : 20
  c.arc("catwalk", r + 1.3, 16, "mist", 1, -0.92, 0.92)
  c.arc("rail", r + 2.1, 18, "fence", 0, -0.92, 0.92)
  for (const i of [-1, 0, 1]) {
    const a = i * 0.86
    c.line("bracket-" + i, [polar(r, 13, a), polar(r + 2, 16, a)], "honey", 0.89)
    c.line("post-" + i, [polar(r + 2, 16, a), polar(r + 2, 18, a)], "iron")
  }
  c.box("gauge", [-2, height - 2, r + 1], [2, height + 2, r + 1], "iron")
  c.box("face", [-1, height - 1, r + 2], [1, height + 1, r + 2], "milk")
  c.line(
    "needle",
    [
      [0, height, r + 2],
      [hot ? 1 : -1, height + 1, r + 2],
    ],
    "tea",
  )
  c.disc("spindle", [0, top + 2, 0], 1.45, 2, "champagne")
}

function heat(c: Craft) {
  // The 3 × 3 primary line matches the main viaduct exactly at X = −98.
  recovery(c.group("hot", "高温储罐", [-10, 0, 23]), true)
  recovery(c.group("cold", "回水罐", [10, 0, 23]), false)
  c.box("primary", [-26, 21, 16], [-10, 23, 18], "saffron")
  c.box("elbow", [-11, 21, 17], [-9, 23, 23], "saffron")
  for (const x of [-23, -17]) {
    c.box("plate-" + x, [x, 20, 15], [x, 24, 19], "honey")
    c.box("coupling-" + x, [x + 1, 21, 16], [x + 1, 23, 18], "champagne")
    for (const y of [20, 24]) c.tile("bolt-" + x + "-" + y, [x, y, 15], "milk")
  }
  for (const y of [10, 14]) {
    c.line(
      "distributor-" + y,
      [
        [-10, y, 22],
        [-10, y, 12],
        [-4, y, 7],
        [0, y, 4],
      ],
      "honey",
      1.52,
    )
    c.line(
      "return-" + y,
      [
        [10, y, 22],
        [10, y, 12],
        [4, y, 7],
        [0, y, 4],
      ],
      "glint",
      1.34,
    )
  }
  c.line(
    "manifold",
    [
      [-10, 25, 22],
      [-4, 25, 22],
      [-1, 24, 22],
      [2, 22, 22],
      [10, 22, 22],
    ],
    "tea",
    1.57,
  )
  c.line(
    "gauge",
    [
      [-1, 24, 22],
      [-1, 27, 22],
    ],
    "honey",
    0.94,
  )
  c.arc("valve", 2.5, 27, "seed", 0, 0, tau, -1, 22)
  c.line(
    "stem",
    [
      [-3, 27, 22],
      [1, 27, 22],
    ],
    "seed",
  )
  c.line(
    "stem-2",
    [
      [-1, 27, 20],
      [-1, 27, 24],
    ],
    "seed",
  )
  c.box("east-wall", [8, 20, 18], [18, 20, 18], "fence")
  for (const sign of [-1, 1]) {
    const x = sign * 11
    c.line(
      "secondary-" + sign,
      [
        [x, 10, 23],
        [x, 10, 31],
        [x + 3 * sign, 8, 32],
        [x + 8 * sign, 8, 32],
        [x + 10 * sign, 6, 31],
      ],
      "honey",
      1.1,
    )
    c.disc("port-" + sign, [x + 10 * sign, 6, 31], 1.7, 1, "shark")
    c.box("trough-" + sign, [x, 6, 34], [x + 6 * sign, 7, 35], "herbarium", { tone: sign < 0 ? 1 : 0 })
    lantern(c, "signal-" + sign, [x + 8 * sign, 6, 34], 5)
  }
  c.box("west-wall", [-26, 20, 8], [-15, 20, 8], "fence")
}

function telescope(c: Craft) {
  const rings: [number, number][] = [
    [20, 15.9],
    [27, 15.9],
    [31, 15.2],
    [35, 13.2],
    [38, 10.2],
    [40, 6.9],
    [41.4, 0.6],
  ]
  const shell = loft(
    rings.map(([y, r]) => ({ y: y + 0.02, profile: regular(16, r, 11.25) })),
    { solid: false },
  )
  c.add({ id: "shell", ...shell, fill: "filter", transform: { translate: [0.5, 0, 0.5] } })
  for (let j = 1; j < 15; j++) {
    const a = ((j + 0.5) * tau) / 16
    const points = rings
      .map(([y, r]) => polar(r + 0.22, y, a))
      .filter(([x, y, z]) => z <= 0 || y < 28 || Math.abs(x) > 5.3)
    c.line("arch-" + j, points, j % 2 ? "pearl" : "champagne", 0.96)
  }
  for (const d of [-1, 1]) {
    c.line(
      "guide-" + d,
      [
        [d * 5, 27, 15],
        [d * 5, 32, 14],
        [d * 5, 37, 10],
        [d * 5, 40, 5],
        [d * 5, 41, 0],
      ],
      "pearl",
      1.2,
    )
    c.line(
      "rack-" + d,
      [
        [d * 5, 29, 16],
        [d * 5, 34, 14],
        [d * 5, 39, 9],
        [d * 5, 42, 1],
      ],
      "champagne",
    )
    c.box("jamb-" + d, [d * 4, 20, 15], [d * 4, 25, 16], "pearl")
  }
  c.box("lintel", [-4, 26, 15], [4, 27, 16], "pearl")
  c.arc("base-band", 16.25, 27, "honey", 1.23)
  c.arc("lightwell", 16, 26, "milk")
  c.disc("pedestal", [0, 20, 0], 5.5, 2, "iron")
  c.disc("turret", [0, 22, 0], 4.56, 2, "champagne", 3.7)
  for (const d of [-1, 1]) {
    c.box("arm-" + d, [d * 4, 23, -1], [d * 5, 28, 1], "shark")
    c.bulb("pivot-" + d, [d * 5, 28, 0], [1.4, 2.4, 2.4], "honey")
    c.tile("marker-" + d, [d * 6, 28, 0], "milk")
  }
  const angle = 48,
    a = (angle / 360) * tau
  const barrel = c.group(
    "lens",
    "日冕望远镜",
    [0, 28.5 + 0.5 * Math.sin(a), 0.5 - 0.5 * Math.cos(a)],
    [angle, 0, 0],
  )
  barrel.disc("core", [0, -4, 0], 3.25, 26, "shark")
  barrel.disc("sleeve", [0, 6, 0], 3.64, 15, "pearl")
  barrel.disc("baffle", [0, 20, 0], 4.36, 4, "iron")
  barrel.disc("glass", [0, 24, 0], 4.1, 1, "cobalt")
  barrel.disc("glint", [-1, 24, 1], 1.16, 1, "lagoon")
  barrel.band("rim", [0, 24, 0], 3.75, 4.58, 1, "champagne")
  for (const i of [-4, 4, 12, 17, 21])
    barrel.disc("ferrule-" + i, [0, i, 0], i === 21 ? 4.64 : 4.2, 1, i === 17 ? "turquoise" : "honey")
  barrel.line(
    "finder",
    [
      [0, 6, -3],
      [0, 8, -5],
      [0, 18, -5],
    ],
    "iron",
    0.9,
  )
  barrel.disc("finder-lens", [0, 18, -5], 1.18, 1, "lamp")
  station(c, "weather", [-3, 20, -11])
  station(c, "telescope", [6, 20, -9])
  bench(c, "controls", [10, 20, 2], 5, -90)
}

function ground(c: Craft) {
  c.disc("floor", [0, 5, 0], 21.4, 1, "tiles")
  c.disc("walls", [0, 6, 0], 17.4, 12, "intake")
  c.disc("cornice", [0, 17, 0], 19.9, 1, "iron")
  c.disc("ceiling", [0, 18, 0], 21.2, 1, "champagne")
  c.disc("terrace", [0, 19, 0], 21.6, 1, "pearl")
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) * tau) / 8
    const b = radial(c, "wing-" + i, "花架", a)
    b.box("foot", [-2, 6, 17], [2, 7, 20], "bone")
    b.box("pier", [-1, 8, 18], [1, 13, 19], "pearl")
    for (const d of [-1, 1])
      b.line(
        "span-" + d,
        [
          [0, 13, 19],
          [d * 3, 17, 20],
          [d * 7, 18, 20],
        ],
        "pearl",
        1.23,
      )
    if (i === 0 || i === 7) continue
    b.box("planter", [-4, 20, 19], [4, 20, 20], "mist")
    b.box("cushion", [-4, 21, 19], [4, 22, 20], "herbarium", { tone: i % 4 })
    if (i === 2 || i === 5) tree(b, "blossom", [0, 22, 20], 9, 1)
    b.line(
      "ivy",
      [
        [1, 22, 20],
        [1, 21, 22],
        [1, 14, 22],
      ],
      "ivy",
      0.84,
      { tone: i % 5 },
    )
  }
  c.arc("rail", 20.9, 20, "fence", 0, 0.54, tau - 0.58)
  for (let i = 0; i < 4; i++) {
    const d = radial(c, "entrance-" + i, "门厅", (i * tau) / 4)
    d.box("gate", [-2, 6, 14], [2, 11, 18], "air")
    d.box("visor", [-3, 12, 16], [3, 12, 20], "champagne")
    d.box("light", [-2, 11, 18], [2, 11, 18], "milk")
    const g = radial(c, "counter-" + i, "水质实验", ((i + 0.5) * tau) / 4)
    station(g, "lab", [0, 6, 12], 180)
    pendant(g, "pendant", [0, 16, 10])
    g.box("test", [-3, 6, 6], [3, 6, 7], "pearl")
    for (const x of [-2, 0, 2]) {
      g.box("vial-" + x, [x, 7, 7], [x, 9, 7], x === 0 ? "sun" : "lagoon")
      g.tile("cap-" + x, [x, 10, 7], "glint")
    }
  }
  c.disc("reactor", [0, 6, 0], 3.52, 11, "indicator")
  for (let y = 6; y < 17; y += 3) c.arc("ring-" + y, 4, y, "turquoise", 0.92)
}

export default defineBuilding({
  name: "日冕台 · 热交换与水质实验室",
  namespace: "firstspring-corona",
  seed: 4192,
  palette,
  fills: fins,
  cameras: gallery(
    [
      camera("corona", "日冕台", [-11, 52, 92], [0, 23, 0], 44),
      camera("lens", "校准", [-68, 54, -38], [-8, 36, -4], 48),
    ],
    0.58,
  ),
  build() {
    const c = new Craft()
    ground(c.group("lab", "水质实验室", [0, 0, -10]))
    c.box("deck", [-26, 18, 8], [18, 19, 18], "pearl")
    c.box("path", [-26, 19, 9], [18, 19, 17], "elm")
    c.box("joint", [-11, 18, 4], [11, 19, 9], "bone")
    c.box("gold", [-26, 18, 8], [18, 18, 8], "champagne")
    for (const x of [-23, -5, 14]) {
      c.box("pier-" + x, [x - 1, 6, 12], [x + 1, 15, 14], "bone")
      c.box("flange-" + x, [x - 2, 16, 11], [x + 2, 17, 15], "honey")
    }
    heat(c.group("tanks", "一级换热器"))
    telescope(c.group("corona", "日冕台", [0, 0, -10], -58))
    lantern(c, "entry", [-24, 20, 8], 6)
    return c.parts
  },
})
