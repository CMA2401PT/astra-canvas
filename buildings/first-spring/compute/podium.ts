import type { BuildContext, Fills, Node, Point } from "astra-canvas"
import { Assembly, contour, horizontal, type Plan } from "./kit.ts"
import { Garden } from "./gardens.ts"
import { mod } from "./finishes.ts"

export const plates: Fills = {
  pavement: {
    name: "灰白陶砖与嵌缝",
    preview: "silk",
    apply({ local: [x, , z], random }) {
      const u = Math.floor(x),
        v = Math.floor(z)
      if (mod(v, 16) === 0) return mod(u, 16) < 3 ? "brass" : "column"
      if (mod(u, 16) === 0 && mod(v, 8) === 2) return "lamp"
      if (mod(u, 8) === 0 || mod(v, 8) === 0) return "silk"
      return random() > 0.92 ? "silk" : "milk"
    },
  },
  eaves: {
    name: "悬挑平台檐口",
    preview: "milk",
    apply({ local: [x, y, z], params: { top } }) {
      const row = top - Math.floor(y)
      const k = mod(Math.floor(x + z), 16)
      if (row === 1) return k === 0 ? "silk" : "milk"
      if (row === 2) return k === 0 ? "brass" : k < 4 ? "lamp" : "gilt"
      if (row === 3) return k === 0 ? "column" : "silk"
      return "ink"
    },
  },
  screen: {
    name: "横向鳍片幕墙",
    preview: "mist",
    apply({ local: [x, y, z], params: { deck, top } }) {
      const u = Math.floor(x),
        v = Math.floor(z),
        h = Math.floor(y)
      const k = mod(u + v, 10)
      if (k === 0) return "lead"
      if (h === top - 5 || h === deck) return k === 1 ? "brass" : "ink"
      if (h === deck + 2) return k === 2 ? "lamp" : "clear"
      if (h === top - 6 && k < 4) return "aegean"
      if (deck === 20 && z > 8 && x > -24) return "clear"
      return k === 5 ? "ocean" : "mist"
    },
  },
  curb: {
    name: "玻璃扶栏灯位",
    preview: "rail",
    apply({ local: [x, , z] }) {
      const u = mod(Math.floor(x - z), 13)
      return u === 0 ? "brass" : u === 1 ? "lamp" : "rail"
    },
  },
}

type Level = {
  id: string
  name: string
  deck: number
  top: number
  profile: Plan[]
  radii: number[]
}

const tiers: Level[] = [
  {
    id: "islet",
    name: "暖水基台",
    deck: 10,
    top: 20,
    profile: [
      [-97, -90],
      [93, -90],
      [95, 22],
      [50, 72],
      [-71, 72],
      [-97, 47],
    ],
    radii: [25, 19, 12, 15, 12, 12],
  },
  {
    id: "porch",
    name: "算法展厅",
    deck: 20,
    top: 35,
    profile: [
      [-95, -89],
      [63, -89],
      [63, 14],
      [39, 57],
      [-74, 57],
      [-95, 39],
    ],
    radii: [20, 11, 10, 14, 10, 14],
  },
  {
    id: "vault",
    name: "星形路由器层",
    deck: 35,
    top: 49,
    profile: [
      [-94, -86],
      [68, -86],
      [68, -55],
      [-5, 44],
      [-93, 44],
    ],
    radii: [18, 9, 7, 12, 12],
  },
]

function perimeter(points: Plan[], spacing: number) {
  const locations: { x: number; z: number; nx: number; nz: number }[] = []
  let s = spacing * 0.5
  for (let i = 0; i < points.length; i++) {
    const [x, z] = points[i],
      [a, b] = points[(i + 1) % points.length]
    const len = Math.hypot(x - a, z - b)
    while (s < len) {
      locations.push({
        x: x + ((a - x) * s) / len,
        z: z + ((b - z) * s) / len,
        nx: (z - b) / len,
        nz: (a - x) / len,
      })
      s += spacing
    }
    s -= len
  }
  return locations
}

function terrace({ id, name, deck, top, profile, radii }: Level): Node {
  const node = new Assembly(id)
  const loop = (y: number, inset = 0) => horizontal(contour(profile, radii, inset), y)
  node.panel("slab", "pavement", loop(top - 1))
  node.sleeve("rim", "eaves", loop(top - 0.05), loop(top - 3.8), { top })
  node.sleeve("soffit", "ink", loop(top - 4), loop(top - 4, 5))
  node.sleeve("under", "silk", loop(top - 3.4, 0.4), loop(top - 5, 2.3))
  node.sleeve("wall", "screen", loop(deck, 4.8), loop(top - 3, 4.8), { deck, top })
  node.sleeve("sill", "lead", loop(deck, 4.2), loop(deck + 1, 4.2))
  node.sleeve("guard", "curb", loop(top + 0.1, 0.74), loop(top + 0.9, 0.74))
  // Tapered piers hold the long projections clear of the glazing.
  for (const [i, { x, z, nx, nz }] of perimeter(contour(profile, radii, 2.9), 17).entries()) {
    if (deck === 20 && z > 51 && Math.abs(x - 8) < 10) continue
    if (deck === 20 && x > 54 && Math.abs(z + 2) < 7) continue
    if (deck === 35 && z > 14 && x > 1 && x < 25) continue
    const pt = (n: number, y: number, lateral = 0): Point => [
      x + n * nx + lateral * nz,
      y,
      z + n * nz - lateral * nx,
    ]
    const [footX, , footZ] = pt(0.6, deck)
    node.disk("shoe-" + i, "lead", footX, deck, footZ, 2.05, 1.4, 1.62)
    node.line("pier-" + i, "silk", [pt(0.6, deck + 0.5), pt(0.8, top - 7), pt(-0.7, top - 3)], 1.44)
    node.line("strip-" + i, "brass", [pt(-0.67, deck + 0.9), pt(-0.57, top - 7.5), pt(-1.87, top - 4)], 0.72)
    for (const side of [-1, 1]) {
      node.line(
        "arch-" + i + "-" + side,
        "milk",
        [pt(0.54, top - 7.6), pt(-0.17, top - 5.4, side * 2), pt(-0.72, top - 4.17, side * 5.6)],
        0.96,
      )
      node.line("trim-" + i + "-" + side, "lamp", [pt(0.16, top - 6.4, side * 1.3), pt(-0.5, top - 4, side * 4.1)])
    }
  }
  return node.group(name)
}

function rooftop(random: BuildContext["random"]) {
  const node = new Garden("roofs", random)
  // The canopies get smaller nearer the blade glass. Leave a clear inspection walk.
  node.bed("west", -65, 20, 60, -13, 71, [
    [-59, 66, 14],
    [-47, 64, -18],
    [-41, 66, -12],
    [-23, 65, 17],
    [-32, 66, 10],
  ])
  node.bed("east", 26, 20, 59, 50, 70, [
    [31, 62, -13],
    [37, 65, 12],
    [46, 64, 8],
  ])
  node.bed("south", -66, 35, 47, -14, 56, [
    [-54, 51, 14],
    [-37, 51, 11],
    [-27, 51, -13],
    [-23, 51, -9],
  ])
  node.bed("loft", -83, 49, 36, -16, 43, [
    [-76, 39, -12],
    [-69, 39, 10],
    [-45, 39, 13],
    [-23, 39, 8],
  ])
  node.bed("apron", 36, 35, -1, 56, 13, [
    [41, 7, 11],
    [50, 2, -16],
    [52, 7, -10],
  ])
  node.bed("bluff", 30, 35, 36, 40, 49, [
    [33, 43, 13],
    [36, 39, -12],
  ])
  node.bed("slope", 62, 20, 22, 76, 37, [
    [66, 29, -13],
    [72, 26, 13],
    [69, 33, 8],
  ])
  node.bed("tips", 53, 20, 41, 64, 51, [[57, 45, 10]])
  node.bed("side", 34, 49, -34, 44, -25, [[38, -29, 10]])
  node.bed("crest", 17, 49, -4, 24, 3, [[20, -1, -12]])
  node.bed("sill", -8, 49, 8, 3, 15, [[-3, 11, -12]])
  node.bed("receiver", -88, 49, -46, -68, -25, [
    [-84, -38, -12],
    [-79, -31, 10],
    [-74, -39, 11],
  ])
  node.bed("back", 3, 49, -85, 43, -79, [
    [9, -82, -9],
    [21, -82, 11],
    [37, -82, -10],
  ])
  node.bed("strip", 4, 49, 7, 14, 14, [[9, 10, 8]])
  node.bed("garden", 5, 35, 31, 16, 44, [[11, 37, 11]])
  node.bed("cool", 76, 20, 9, 88, 21, [
    [82, 15, 8],
    [79, 18, -12],
  ])
  node.trail("corner", [48, 40.5], [40, 54.4], 35, 7)
  node.trail("loading", [-97.68, -26], [-97.68, -54], 20, 5)
  node.trail("rack", [68.57, -79], [68.57, -62], 49, 6)
  node.trail("foothill", [-12, 72.62], [-62, 72.62], 20, 5)
  node.trail("footeast", [43, 72.62], [24, 72.62], 20, 6)
  node.trail("upper", [-15, 57.62], [-69, 57.62], 35, 8)
  node.trail("corbel", [27, 57.62], [18, 57.62], 35, 6)
  node.trail("top", [-19, 44.62], [-77, 44.62], 49, 7, 0.67)
  node.trail("eastbank", [87.3, 31.6], [59.6, 62.3], 20, 6, 0.64)
  node.trail("blade", [57.1, -39], [18, 13.95], 49, 6, 0.62)
  node.box("pool", "lead", 63, 20, 8, 76, 21, 21)
  node.box("water", "basin", 64, 20, 9, 75, 21, 20)
  node.box("head", "silk", 56, 35, 7, 65, 36, 16)
  node.box("lip", "basin", 57, 35, 8, 65, 36, 15)
  node.box("currents", "basin", 64, 21, 8, 65, 36, 15)
  node.box("mist", "froth", 64, 21, 9, 66, 22, 15)
  node.box("veil", "clear", 65, 21, 9, 66, 35, 15)
  for (const z of [8, 11, 14])
    node.line("foam-" + z, "froth", [
      [64, 35, z],
      [65, 30, z],
      [65, 22, z],
    ])
  return node.group("花阶与垂藤")
}

function atriumSteps() {
  const a = new Assembly("stairs")
  // The central staircase climbs from the heated gallery to the roof promenade.
  a.box("shaft-a", "air", 20, 27, 30, 28, 36, 41)
  a.box("shaft-b", "air", 2, 35, 20, 23, 50, 28)
  for (let i = 0; i < 15; i++) {
    const z = 44 - i,
      h = 20 + i
    a.box("a-" + i, "silk", 20, h - 1, z, 28, h + 1, z + 1)
    for (const x of [19, 28]) {
      a.box("a-lip-" + x + "-" + i, "lead", x, h - 1, z, x + 1, h + 1, z + 1)
      a.box("a-rail-" + x + "-" + i, i % 4 === 0 ? "lamp" : "rail", x, h + 1, z, x + 1, h + 2, z + 1)
    }
  }
  for (let i = 0; i < 14; i++) {
    const x = 19 - i,
      h = 35 + i
    a.box("b-" + i, "milk", x, h - 1, 20, x + 1, h + 1, 28)
    for (const z of [19, 28]) {
      a.box("b-lip-" + z + "-" + i, "lead", x, h - 1, z, x + 1, h + 1, z + 1)
      a.box("b-rail-" + z + "-" + i, i % 4 === 0 ? "lamp" : "rail", x, h + 1, z, x + 1, h + 2, z + 1)
    }
  }
  a.box("turn", "silk", 19, 34, 27, 29, 35, 30)
  a.box("southguard", "rail", 19, 35, 41, 29, 36, 42)
  for (const x of [19, 28]) a.box("sideguard-" + x, "rail", x, 35, 31, x + 1, 36, 41)
  a.box("landing", "pavement", 1, 48, 20, 6, 49, 28)
  return a.group("两折登顶长阶")
}

export function podium({ random }: BuildContext) {
  return [...tiers.map(terrace), rooftop(random), atriumSteps()]
}
