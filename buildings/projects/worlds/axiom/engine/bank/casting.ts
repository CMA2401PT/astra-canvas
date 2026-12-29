import type { Fills, Node } from "astra-canvas"
import { gaussian, shade } from "../alloy.ts"
import {
  circle,
  lathe,
  move,
  path,
  plate,
  points,
  rounded,
  shell,
  skin,
  trace,
  wall,
  type Frame,
  type UV,
} from "../machine.ts"

// u 横过缸体，l 沿四个气缸，h 沿活塞行程。远端缩小，近端向外张开，
// 使两列在正投影中也呈现拆装图的透视感。缸盖与活塞单独抬起。
export const deck: Frame = (u, l, h) => [
  253 + 0.523 * l + 0.000396 * l * l + (0.922 + 0.00128 * l) * u + (0.66 + 0.00044 * l) * h,
  180 + 0.326 * l - 0.5 * u + (0.23 - 0.001 * u) * h,
  235 + 0.392 * l + 0.00029 * l * l - (0.078 + 0.00024 * l) * u - (0.77 + 0.0005 * l) * h,
]
export const centres = [-156, -52, 52, 156]
const face: Frame = (u, h, l) => deck(u, l, h)
const side: Frame = (l, h, u) => deck(u, l, h)

export const castingFills: Fills = {
  liner: {
    name: "缸孔珩磨纹",
    preview: "graphite",
    apply({ local: [x, y, z], params }) {
      const v = (x - params.x + 0.855 * (z - params.z)) / params.width
      const depth = Math.max(0, params.y - y)
      const a = 2.5 + gaussian((v + 0.52) / 0.29) + 1.8 * gaussian((v - 0.52) / 0.16)
      const cut = Math.cos(49 * v) * 0.39
      return shade(a + cut - Math.max(0, depth - 30) / 23)
    },
  },
  deckFace: {
    name: "铣削光带",
    preview: "silver",
    apply({ local: [x, y, z] }) {
      const band = (x - 250) * 0.013 + (y - 180) * 0.011 - (z - 235) * 0.007
      return shade(11.1 + 1.05 * Math.sin(4.4 * band) + 0.46 * Math.sin(11 * band))
    },
  },
}

function cylinder(l: number): Node[] {
  const f = move(deck, 0, l)
  const [x, y, z] = f(0, 0, 0)
  return [
    {
      ...lathe(
        "sleeve",
        "liner",
        f,
        [
          [44, -97],
          [44, -2.2],
        ],
        56,
      ),
      params: { x, y, z, width: 48 + 0.072 * l },
    },
    lathe("heel", "graphite", f, [
      [44, -97],
      [47, -97],
      [47, -91],
    ]),
    lathe(
      "seal",
      "soot",
      f,
      [
        [44, -3],
        [44.7, -0.2],
        [46.8, 0.35],
      ],
      56,
    ),
    lathe(
      "seating",
      "silver",
      f,
      [
        [46.8, 0.35],
        [48.7, 0.5],
      ],
      56,
    ),
    trace("lip-light", "honed", f, circle(44.6, 0, 0, 56), -2.5),
    trace("lip-ink", "ink", f, circle(47.7, 0, 0, 56), 0.8),
    trace("rim-light", "flash", f, circle(49, 0, 0, 56), 0.9),
    trace("base", "oxide", f, circle(44.5), -91),
    trace("oil-groove", "soot", f, circle(43.9), -72),
  ]
}

function deckPlate(): Node[] {
  const boltPattern: UV[][] = []
  for (const s of [-1, 1]) {
    for (const l of [-194, -104, 0, 104, 194]) {
      boltPattern.push(circle(8.2, s * 51, l, 18))
      boltPattern.push(circle(4.1, s * 33, l, 14))
    }
    for (const l of centres) boltPattern.push(rounded(7.6, 21, 3.4, 56.7 * s, l))
  }
  const bores = centres.map((l) => circle(46, 0, l, 56))
  const outline: UV[] = [
    [-52, -208],
    [52, -208],
    [62, -202],
    [66, -192],
    [64, -159],
    [65, -138],
    [68, -117],
    [68, -92],
    [64, -70],
    [64, -40],
    [68, -15],
    [68, 15],
    [64, 40],
    [64, 70],
    [68, 92],
    [68, 117],
    [64, 138],
    [64, 167],
    [68, 185],
    [68, 197],
    [60, 208],
    [34, 208],
    [27, 203],
    [-27, 203],
    [-34, 208],
    [-60, 208],
    [-68, 197],
    [-68, 185],
    [-64, 167],
    [-64, 138],
    [-68, 117],
    [-68, 92],
    [-64, 70],
    [-64, 40],
    [-68, 15],
    [-68, -15],
    [-64, -40],
    [-64, -70],
    [-68, -92],
    [-68, -117],
    [-65, -138],
    [-64, -159],
    [-66, -192],
    [-62, -202],
  ]
  const parts: Node[] = [
    plate("gasket", "iron", deck, -12, outline, [...bores, ...boltPattern]),
    wall("deck-skirt", "honed", deck, outline, -12, 0),
    trace("deck-seam", "soot", deck, outline, -12.5),
    plate("machined", "deckFace", deck, 0, outline, [...bores, ...boltPattern]),
    trace("deck-light", "flash", deck, outline, -1),
    trace("deck-line", "iron", deck, outline, 0.15),
  ]
  boltPattern.forEach((loop, i) => {
    parts.push(
      wall("duct-" + i, "soot", deck, loop, -14, 0),
      trace("bevel-" + i, "oxide", deck, loop, -1),
      trace("edge-" + i, "carbon", deck, loop, 0.3),
    )
  })
  for (const [i, l] of centres.entries()) {
    parts.push({ id: "bore-" + (i + 1), kind: "group", name: "气缸套 " + (i + 1), children: cylinder(l) })
  }
  return parts
}

function flanks(s: number): Node[] {
  const parts: Node[] = []
  const inner = 50.2 * s
  const outer = 66 * s
  for (const [i, l] of centres.entries()) {
    const profile: UV[] = [
      [l - 52, -123],
      [l + 52, -123],
      [l + 52, -12],
      [l - 52, -12],
    ]
    const window = rounded(66, 74, 10, l, -66)
    const edge = rounded(74, 83, 13, l, -66)
    const recess = rounded(57, 61, 8, l, -66)
    const cut = s > 0 && i > 0
    const partsHere: Node[] = [
      plate("web", "iron", side, inner, profile, [window]),
      skin("relief", s > 0 ? "oxide" : "pewter", [points(side, window, inner), points(side, edge, 56 * s)]),
      trace("lip", "nickel", side, edge, 56.4 * s),
      trace("cut", "carbon", side, window, inner),
    ]
    if (!cut) {
      partsHere.push(
        skin("cast", "graphite", [points(side, window, inner), points(side, recess, 47 * s)]),
        plate("socket", "carbon", side, 47 * s, recess),
        path("ridge", "oxide", [side(l - 17, -34, inner), side(l - 6, -112, inner)], 1.75),
        path("ridge-shadow", "soot", [side(l - 14, -34, inner), side(l - 3, -112, inner)]),
      )
    }
    parts.push({ id: "pocket-" + (i + 1), kind: "group", children: partsHere })
  }
  for (const l of [-200, -104, 0, 104, 198]) {
    const gusset: UV[] = [
      [l - 15, -12],
      [l + 15, -12],
      [l + 5, -35],
      [l + 5, -97],
      [l + 14, -119],
      [l - 14, -119],
      [l - 5, -97],
      [l - 5, -35],
    ]
    const ridge = gusset.slice(1, 5)
    parts.push(
      plate("rib-" + l, "satin", side, outer, gusset),
      wall("rib-wall-" + l, "oxide", side, gusset, inner, outer),
      path("rib-highlight-" + l, "chrome", points(side, ridge, outer)),
      path("rib-shadow-" + l, "soot", points(side, gusset.slice(5), inner)),
    )
  }
  const ledge = rounded(423, 15, 6, 0, -125)
  parts.push(...shell("lower-lip", "pewter", "graphite", side, ledge, 44 * s, 68 * s))
  parts.push(
    trace("lower-lip-shine", "silver", side, ledge, 68 * s),
    path(
      "under-edge",
      "soot",
      [-208, -104, 0, 104, 208].map((l) => side(l, -132, 65 * s)),
      1.2,
    ),
  )
  return parts
}

function ends(s: number): Node[] {
  const outline: UV[] = [
    [-65, -10],
    [65, -10],
    [66, -39],
    [55, -47],
    [49, -79],
    [61, -99],
    [64, -123],
    [59, -134],
    [40, -140],
    [29, -131],
    [-29, -131],
    [-40, -140],
    [-59, -134],
    [-64, -123],
    [-61, -99],
    [-49, -79],
    [-55, -47],
    [-66, -39],
  ]
  const upper: UV[] = [
    [-33, -16],
    [33, -16],
    [40, -29],
    [31, -64],
    [22, -70],
    [-22, -70],
    [-31, -64],
    [-40, -29],
  ]
  const lower: UV[] = [
    [-23, -79],
    [23, -79],
    [37, -103],
    [28, -117],
    [-28, -117],
    [-37, -103],
  ]
  const drills: UV[][] = []
  for (const j of [-1, 1]) {
    drills.push(circle(8, 53 * j, -26, 20), circle(8.8, 47 * j, -120, 20))
  }
  const through = [upper, lower, ...drills]
  const t = 211 * s
  const parts: Node[] = [
    ...shell("end", "honed", "iron", face, outline, 199 * s, t, through, "carbon"),
    trace("outline", "silver", face, outline, t),
    trace("ink", "carbon", face, outline, t - 2 * s),
    plate("boss", "graphite", face, 198.7 * s, outline, drills),
  ]
  for (const [i, loop] of through.entries()) {
    parts.push(
      trace("line-" + i, "soot", face, loop, t - 1.5 * s),
      trace("rim-" + i, i < 2 ? "nickel" : "flash", face, loop, t),
    )
  }
  for (const j of [-1, 1]) {
    const rib: UV[] = [
      [48, -40],
      [40, -74],
      [48, -100],
    ]
    parts.push(
      path(
        "brace-" + j,
        "pewter",
        rib.map(([x, h]) => face(j * x, h, t)),
        3.5,
      ),
      path(
        "brace-light-" + j,
        "silver",
        rib.map(([x, h]) => face(j * (x - 2), h, t + 3 * s)),
      ),
      path("upper-corner-" + j, "oxide", [face(23 * j, -16, 202 * s), face(12 * j, -68, 202 * s)], 2.3),
    )
  }
  return parts
}

export function casting(): Node[] {
  return [
    { id: "inner", kind: "group", name: "内侧铸筋", children: flanks(-1) },
    { id: "outer", kind: "group", name: "水套剖面", children: flanks(1) },
    { id: "rear", kind: "group", name: "后端板", children: ends(-1) },
    { id: "front", kind: "group", name: "前端板", children: ends(1) },
    { id: "deck", kind: "group", name: "缸套与水道", children: deckPlate() },
  ]
}
