import { defineBuilding, type Node, type Point } from "astra-canvas"
import { alloy, gaussian, polished, shade, turning } from "../alloy.ts"
import {
  circle,
  lathe,
  move,
  path,
  plate,
  shell,
  skin,
  socket,
  trace,
  wall,
  yAxis,
  zAxis,
  type Frame,
  type UV,
} from "../machine.ts"

// 曲柄端孔与活塞销贯通。工字截面的两条翼缘在大端向外张开。
function conrod(end: number): Node[] {
  const wrist: Frame = move(yAxis, 0, 6)
  const journal: Frame = move(yAxis, 0, end)
  const beam: UV[] = [
    [-10, 15],
    [-7, 31],
    [-7, end - 31],
    [-13, end - 11],
    [13, end - 11],
    [7, end - 31],
    [7, 31],
    [10, 15],
  ]
  const parts: Node[] = [
    ...shell("shank", "iron", "carbon", yAxis, beam, -3.6, 3.6),
    ...shell("little-end", "satin", "graphite", wrist, circle(14), -12, 12, [circle(9.6)]),
    ...shell("big-end", "nickel", "graphite", journal, circle(21), -10, 10, [circle(12.8)]),
    lathe("bearing", "honed", journal, [
      [12.9, -10.4],
      [11.8, -9.4],
      [11.8, 9.4],
      [12.9, 10.4],
    ]),
    trace("bearing-line", "ink", journal, circle(14.5), 10.3),
    trace("bearing-lip", "flash", journal, circle(19.5), 10.3),
    trace("bearing-rim", "soot", journal, circle(21), 10.1),
    path(
      "drill",
      "graphite",
      [
        [0, 3.8, 24],
        [0, 3.8, end - 25],
      ],
      1.4,
    ),
  ]
  for (const s of [-1, 1]) {
    const flange: UV[] = [
      [12, 13],
      [9, 30],
      [9, end - 31],
      [18, end - 12],
      [13, end - 15],
      [5, end - 30],
      [5, 28],
      [8, 13],
    ].map(([x, z]) => [s * x, z])
    const lip = flange.slice(0, 4).map(([x, z]): Point => [x, 7.3, z])
    parts.push(
      ...shell("rib-" + s, s < 0 ? "silver" : "honed", "oxide", yAxis, flange, -7, 7),
      path("rib-edge-" + s, s < 0 ? "flash" : "chrome", lip),
      path(
        "rib-shadow-" + s,
        "carbon",
        flange.slice(4).map(([x, z]) => [x, 6.1, z]),
      ),
      path("split-" + s, "ink", [
        [13 * s, 10.45, end + 2],
        [21 * s, 10.45, end + 2],
      ]),
      {
        ...lathe(
          "stud-" + s,
          "mantle",
          move(zAxis, 18.6 * s, 0),
          [
            [3, end - 12],
            [3, end + 8],
          ],
          12,
        ),
        params: { x: 18.6 * s },
      },
      ...socket("cap-" + s, move(zAxis, 18.6 * s, 0), end + 7, 4.5, 5.5),
    )
  }
  return parts
}

function crown(): Node[] {
  const pockets = [-1, 1].flatMap((s) => [-1, 1].map((q) => circle(9.3, s * 19, q * 17, 20, 0, 7.5)))
  const parts: Node[] = [
    lathe("crown-shoulder", "silver", zAxis, [
      [46, -22],
      [46, -25.5],
      [44, -27.5],
      [38, -27.5],
    ]),
    lathe("dome", "honed", zAxis, [
      [38, -27.5],
      [36, -25.5],
    ]),
    plate("crown", "satin", zAxis, -25.5, circle(36), pockets),
    trace("crown-contour", "soot", zAxis, circle(44), -27.6),
    trace("crown-facet", "flash", zAxis, circle(45.5), -26),
    // 顶部内侧铣出减重腔。留四根筋连接碗口与销座，背面可见环槽。
    ...[-1, 1].flatMap((q) =>
      [-1, 1].map((s) =>
        path(
          "rib-" + q + "-" + s,
          "oxide",
          [
            [q * 9, s * 35, 1],
            [q * 21, s * 29, -14],
            [q * 19, s * 12, -24],
          ],
          1.8,
        ),
      ),
    ),
  ]
  pockets.forEach((loop, i) => {
    parts.push(
      wall("valve-pocket-" + i, "iron", zAxis, loop, -25.6, -22),
      plate("relief-" + i, "pewter", zAxis, -22, loop),
      trace("valve-facet-" + i, "chrome", zAxis, loop, -25.5),
    )
  })
  // 三道独立的环槽。最下一道是带回油孔的组合油环。
  for (const [i, z] of [-21, -14.7, -8.4].entries()) {
    parts.push(
      lathe(
        "groove-" + i,
        "ink",
        zAxis,
        [
          [46, z - 1.8],
          [44.2, z - 1],
          [44.2, z + 2.4],
          [46, z + 2.9],
        ],
        52,
      ),
      {
        ...lathe(
          "compression-" + i,
          "mantle",
          zAxis,
          [
            [44.2, z - 0.1],
            [46.6, z - 0.1],
            [46.6, z + 1.7],
            [44.2, z + 1.7],
          ],
          52,
        ),
        params: { bias: i === 2 ? -4 : -1 },
      },
      {
        ...lathe(
          "land-" + i,
          "mantle",
          zAxis,
          [
            [46, z + 2.8],
            [46, z + 4.8],
          ],
          52,
        ),
        params: { bias: 1 },
      },
      trace("ring-shadow-" + i, "ink", zAxis, circle(46.3, 0, 0, 52), z - 0.7),
      trace("ring-gleam-" + i, i === 2 ? "nickel" : "chrome", zAxis, circle(46.6, 0, 0, 52), z + 1.75),
    )
  }
  for (const [i, [x, y]] of circle(46.6, 0, 0, 18).entries()) {
    parts.push({ id: "return-" + i, kind: "point", fill: "soot", center: [x, y, -7.4], radius: 1.2 })
  }
  return parts
}

function skirt(): Node[] {
  const parts: Node[] = []
  for (const s of [-1, 1]) {
    // 活塞销孔穿过内外两层裙壁。中间截面向上收，给连杆留出摆动空间。
    const pin =
      (r: number): Frame =>
      (x, z) => [x, s * Math.sqrt(r * r - x * x), z]
    const bust: UV[] = [
      [-14, -4],
      [14, -4],
      [14, 23],
      [9, 20],
      [-9, 20],
      [-14, 23],
    ]
    const axis = move(yAxis, 0, 6.7)
    const outer = circle(9, 0, 6.7, 24)
    for (const [r, mat] of [
      [46, "skirt"],
      [42, "iron"],
    ] as const) {
      parts.push(plate("boss-" + r + "-" + s, mat, pin(r), 0, bust, [outer]))
    }
    parts.push(
      trace("pin-line-" + s, "ink", pin(46.3), circle(10.1, 0, 6.7, 32), 0),
      trace("pin-edge-" + s, "flash", pin(46.5), outer, 0),
      lathe(
        "pin-recess-" + s,
        "soot",
        axis,
        [
          [9, s * 45],
          [9, s * 39.5],
        ],
        24,
      ),
      lathe(
        "pin-retainer-" + s,
        "oxide",
        axis,
        [
          [9, s * 40],
          [7, s * 40.6],
        ],
        24,
      ),
      trace("pin-lock-" + s, "honed", axis, circle(7.2, 0, 0, 24), s * 40.5),
      path(
        "pin-shadow-" + s,
        "ink",
        bust.slice(2).map(([x, z]) => pin(46)(x, z, 0)),
      ),
    )

    const arc = (r: number, lower: boolean): Point[] =>
      Array.from({ length: 33 }, (_, i) => {
        const a0 = Math.asin(14 / r)
        const a = a0 + ((Math.PI - 2 * a0) * i) / 32
        const z = lower ? 23 + Math.min(i, 32 - i, 5) * 1.3 : -4
        return [s * r * Math.sin(a), r * Math.cos(a), z]
      })
    parts.push(
      skin("skirt-" + s, "skirt", [arc(46, false), arc(46, true)], false),
      skin("skirt-inside-" + s, "iron", [arc(42, false), arc(42, true)], false),
      skin("skirt-foot-" + s, "satin", [arc(42, true), arc(46, true)], false),
      path("skirt-cut-" + s, "ink", arc(46, true)),
      path(
        "skirt-facet-" + s,
        "nickel",
        arc(46, true).map(([x, y, z]) => [x, y, z - 1.3]),
      ),
    )
  }
  parts.push(
    lathe(
      "pin",
      "graphite",
      move(yAxis, 0, 6.7),
      [
        [9, -40],
        [9, 40],
        [6.1, 40],
        [6.1, -40],
        [9, -40],
      ],
      24,
    ),
    lathe("backing", "oxide", zAxis, [
      [42, -4],
      [42, -7],
      [45, -7],
    ]),
  )
  return parts
}

export default defineBuilding({
  name: "活塞与连杆",
  namespace: "axiom-v8-piston",
  palette: alloy,
  params: { rod: 115 },
  fills: {
    ...turning,
    skirt: {
      name: "铝合金裙壁",
      preview: "silver",
      apply({ local: [x, y, z] }) {
        const v = x / 46
        if (z < -2.5) return "graphite"
        if (v > 0.985 || v < -0.985) return "ink"
        if (z > 27.5) return "oxide"
        if (Math.abs(y) < 8) return "carbon"
        if (Math.abs(v) > 0.82) return polished(x, y)
        return shade(
          6.7 -
            v * 3.2 +
            6 * gaussian((v + 0.22) / 0.29) +
            2.9 * gaussian((v - 0.64) / 0.13) -
            1.5 * gaussian((v + 0.7) / 0.08),
        )
      },
    },
  },
  build({ params: { rod } }) {
    return [
      { id: "rod", kind: "group", name: "工字连杆", children: conrod(Math.max(72, rod)) },
      { id: "skirt", kind: "group", name: "裙部与活塞销", children: skirt() },
      { id: "rings", kind: "group", name: "气环与油环", children: crown() },
    ]
  },
  cameras: [
    {
      id: "bore",
      name: "活塞销",
      target: [0, 0, 43],
      eye: [0, 380, 43.1],
      fov: 39,
      ortho: 190,
      rect: [0, 0, 1, 1],
    },
    {
      id: "crown",
      name: "气门避让坑",
      target: [0, 0, 3],
      eye: [128, 140, -114],
      fov: 39,
      ortho: 130,
      rect: [0, 0, 1, 1],
    },
  ],
})
