import { defineBuilding, type Node } from "astra-canvas"
import { alloy, gaussian, shade, turning } from "../alloy.ts"
import { mainRadius, mainStations, shaftFrame } from "../crankshaft/layout.ts"
import {
  circle,
  grouped,
  lathe,
  move,
  path,
  plate,
  points,
  rounded,
  shell,
  skin,
  socket,
  trace,
  wall,
  type Frame,
  type UV,
  zAxis,
} from "../machine.ts"
import { damper, driveFill } from "./damper.ts"

const front: Frame = (x, z, y) => [x, y + 0.5, z]
const mirror = (loop: UV[]): UV[] => [
  ...loop,
  ...loop
    .slice(1, -1)
    .reverse()
    .map(([x, z]): UV => [-x, z]),
]
const block = mirror([
  [0, 367],
  [21, 367],
  [28, 374],
  [47, 380],
  [92, 397],
  [175, 397],
  [184, 388],
  [199, 388],
  [221, 413],
  [250, 415],
  [285, 425],
  [301, 437],
  [299, 456],
  [284, 473],
  [265, 481],
  [251, 496],
  [244, 526],
  [227, 545],
  [182, 545],
  [166, 554],
  [94, 554],
  [86, 567],
  [51, 586],
  [23, 592],
  [0, 592],
])
const hood = mirror([
  [0, 225],
  [45, 225],
  [66, 237],
  [107, 237],
  [139, 224],
  [166, 245],
  [202, 299],
  [215, 369],
  [242, 419],
  [236, 507],
  [201, 535],
  [0, 535],
])

function valley(): Node[] {
  // 油槽随轴倾斜，两道纵筋一直落到水平底板。半槽的前五个折点也是各道鞍座的根部。
  const start = mainStations[0] - 4
  const end = mainStations.at(-1)! + 4
  const rise = shaftFrame(0, 1, 0)[1] - shaftFrame(0, 0, 0)[1]
  const foot = (t: number) => (front(0, 0, 74)[1] - shaftFrame(0, 0, t)[1]) / rise
  const root: UV[] = [
    [0, -56],
    [15, -56],
    [23, -54],
    [30, -50],
    [34, -43],
  ]
  const flange: UV[] = [...root, [34, -40], [35, -39], [38, -39], [39, -40], [39, -43]]
  const reflect = (chain: UV[]): UV[] => chain.map(([x, y]): UV => [-x, y]).reverse()
  const bed = [...reflect(flange.slice(1)), ...flange]
  const side: UV[] = [
    [start, -43],
    [end, -43],
    [end, foot(end)],
    [start, foot(start)],
  ]
  const windows = mainStations.slice(1).map((b, i) => {
    const a = mainStations[i]
    const bottom = foot(a) + 7
    return rounded(b - a - 13, -53 - bottom, 5, (a + b) / 2, (bottom - 53) / 2)
  })
  const parts: Node[] = [
    plate(
      "wall",
      "carbon",
      front,
      74,
      hood,
      [-1, 1].map((q) => rounded(182, 103, 13, q * 97, 465)),
    ),
    skin("bed", "valleySteel", [points(shaftFrame, bed, start), points(shaftFrame, bed, end)], false),
  ]
  for (const [index, t] of [start, end].entries()) {
    const cap = mirror([...flange, [35, -43], [35, foot(t)], [0, foot(t)]])
    parts.push(
      plate("end-" + index, "iron", shaftFrame, t, cap),
      path("lip-" + index, "pewter", points(shaftFrame, bed, t)),
    )
  }
  for (const s of [-1, 1]) {
    const rail: Frame = (t, y, x) => shaftFrame(s * x, y, t)
    parts.push(
      ...shell("rail-" + s, "oxide", "graphite", rail, side, 35, 39, windows, "carbon"),
      ...windows.map((hole, i) => trace("port-" + s + "-" + i, "pewter", rail, hole, 39)),
      path("edge-" + s, "satin", [rail(start, -39, 35), rail(end, -39, 35)]),
      path("seam-" + s, "soot", [rail(start, -43, 39), rail(end, -43, 39)]),
    )
  }

  // 瓦面和座孔共用半圆。回油孔贯穿腹板，螺栓柱与瓦口均收在主轴颈宽度内。
  const arc = (r: number) => circle(r, 0, 0, 48, Math.PI).slice(0, 25)
  const bore = arc(mainRadius + 1.5)
  const seat = arc(mainRadius + 5.5)
  const lining = [...bore, ...seat.slice().reverse()]
  const groove = [...arc(mainRadius + 2.25), ...seat.slice().reverse()]
  const leg: UV[] = [
    [28, 0],
    [31, -3],
    [31, -14],
    [28, -21],
    [28, -31],
    [34, -39],
    ...root.slice(1).reverse(),
  ]
  const web = [...seat, ...leg, ...reflect(leg)]
  const drains = [rounded(26, 16, 6, 0, -37), ...[-1, 1].map((s) => circle(3.5, 24 * s, -43, 16))]
  for (const [i, t] of mainStations.entries()) {
    const f = move(shaftFrame, 0, 0, t)
    const saddle: Node[] = [
      ...shell("web", "pewter", "iron", f, web, -1.5, 1.5, drains),
      wall("oil", "carbon", f, groove, -0.6, 0.6),
    ]
    for (const s of [-1, 1]) {
      const bolt: Frame = (x, z, h) => f(x + 24.5 * s, h, z)
      saddle.push(
        ...shell("liner-" + s, "nickel", "satin", f, lining, 0.6 * s, 2 * s),
        path("ring-" + s, "graphite", points(f, seat, 2 * s)),
        path("bevel-" + s, "silver", points(f, arc(mainRadius + 3), 2 * s)),
        ...drains.map((hole, j) => trace("drain-" + s + "-" + j, "honed", f, hole, 1.5 * s)),
        lathe(
          "column-" + s,
          "oxide",
          bolt,
          [
            [1.5, -37],
            [2.15, -35],
            [2.15, -30],
            [1.9, -28],
            [1.9, -10],
            [2.15, -8],
            [2.15, 0],
          ],
          16,
        ),
        lathe(
          "washer-" + s,
          "carbon",
          bolt,
          [
            [2.15, 0],
            [2.15, 1.2],
            [1.9, 1.2],
          ],
          16,
        ),
        lathe(
          "hex-" + s,
          "honed",
          bolt,
          [
            [2.4, 1.2],
            [2.4, 3.8],
            [1.9, 4.5],
          ],
          6,
        ),
        plate("cap-" + s, "chrome", bolt, 4.5, circle(1.9, 0, 0, 6)),
      )
    }
    parts.push({ id: "saddle-" + (i + 1), name: "主轴承座 " + (i + 1), kind: "group", children: saddle })
  }
  return parts
}

function ribs(q: number): UV[][] {
  return [
    [
      [99, 417],
      [106, 411],
      [164, 411],
      [181, 432],
      [181, 446],
      [169, 456],
      [116, 456],
    ],
    [
      [119, 467],
      [166, 467],
      [178, 478],
      [158, 502],
      [116, 502],
    ],
    [
      [205, 473],
      [226, 477],
      [238, 488],
      [232, 515],
      [220, 527],
      [179, 527],
      [169, 513],
    ],
    [
      [119, 516],
      [148, 516],
      [158, 528],
      [150, 538],
      [107, 538],
    ],
  ].map((loop) => loop.map(([x, z]): UV => [q * x, z]))
}

function timingCover(): Node[] {
  const pockets = [...ribs(1), ...ribs(-1)]
  const holes = [-1, 1].flatMap((q) => [circle(8.9, 208 * q, 446, 18), circle(7.4, 269 * q, 448, 18)])
  const opening = circle(96, 0, 485, 80)
  const panel: Node[] = [
    plate("face", "caseSteel", front, 247, block, [opening, ...pockets, ...holes]),
    wall("return", "oxide", front, block, 231, 247),
    trace("case-line", "soot", front, block, 230),
    trace("case-light", "chrome", front, block, 247),
    trace("rim", "ink", front, opening, 247),
  ]
  for (const [i, loop] of pockets.entries()) {
    const cx = loop.reduce((a, [x]) => a + x, 0) / loop.length
    const cz = loop.reduce((a, [, z]) => a + z, 0) / loop.length
    const smaller: UV[] = loop.map(([x, z]) => [cx + 0.83 * (x - cx), cz + 0.78 * (z - cz)])
    panel.push(
      skin("web-" + i, "iron", [points(front, loop, 247), points(front, smaller, 232)]),
      plate("well-" + i, "graphite", front, 231.6, smaller),
      trace("well-shadow-" + i, "soot", front, smaller, 232),
      trace("well-light-" + i, "silver", front, loop, 247),
    )
  }
  for (const [i, hole] of holes.entries()) {
    panel.push(
      wall("duct-" + i, "carbon", front, hole, 211, 247),
      trace("duct-line-" + i, "soot", front, hole, 245),
      trace("duct-lip-" + i, "chrome", front, hole, 247),
    )
  }
  for (const q of [-1, 1]) {
    const cheek = block.slice(9, 19).map(([x, z]): UV => [x * q, z])
    const rear = hood.slice(6, 11).map(([x, z]): UV => [x * q, z])
    const left: UV[] = [
      [216 * q, 391],
      [230 * q, 397],
      [238 * q, 405],
      rear[2],
      [244 * q, 434],
      [240 * q, 462],
      [240 * q, 490],
      rear[3],
      [220 * q, 525],
      rear[4],
    ]
    // 曲轴箱两侧开观察口。两排筋板在端盖后面保持连接。
    const section = (t: number) =>
      cheek.map(([x, z], i) => front((1 - t) * x + t * left[i][0], (1 - t) * z + t * left[i][1], 231 - 157 * t))
    const a = section(0.18),
      b = section(0.83)
    panel.push(
      skin("outer-front-" + q, "iron", [section(0), a], false),
      skin("outer-back-" + q, "iron", [b, section(1)], false),
      skin("outer-top-" + q, "iron", [a.slice(0, 3), b.slice(0, 3)], false),
      skin("outer-bottom-" + q, "iron", [a.slice(7), b.slice(7)], false),
      path("edge-" + q, "pewter", [...a.slice(2, 8), ...b.slice(2, 8).reverse(), a[2]], 1.4),
      path("strut-" + q, "oxide", [a[3], b[6]], 2.25),
      path(
        "reinforcing-" + q,
        "pewter",
        [
          [q * 290, 230, 439],
          [q * 259, 179, 422],
          [q * 237, 74, 404],
        ],
        4.1,
      ),
      path(
        "upper-light-" + q,
        "silver",
        [
          [q * 22, 251, 370],
          [q * 42, 251, 380],
          [q * 94, 251, 400],
          [q * 177, 251, 400],
        ],
        1.5,
      ),
      ...socket("case-bolt-" + q, move(front, q * 119, 400), 247, 9.8, 13),
      ...socket("foot-bolt-" + q, move(front, q * 224, 534), 247, 6.3, 8, false),
      ...socket("rib-bolt-" + q, move(front, q * 191, 464), 247, 5.5, 6),
    )
  }
  return panel
}

function sump(): Node[] {
  const lip = rounded(440, 189, 19, 0, 139)
  const upper = rounded(417, 172, 23, 0, 135)
  const lower = rounded(354, 141, 26, 0, 132)
  const parts: Node[] = [
    plate("shelf", "iron", zAxis, 538.5, lip, [rounded(402, 158, 22, 0, 135)]),
    wall("seam", "graphite", zAxis, lip, 538.5, 550.5),
    trace("edge", "silver", zAxis, lip, 541.5),
    skin("pan", "sumpSteel", [points(zAxis, upper, 550.5), points(zAxis, lower, 619.5)]),
    plate("floor", "graphite", zAxis, 619.5, lower),
    trace("base", "pewter", zAxis, lower, 619.5),
    trace("base-line", "ink", zAxis, lower, 621.5),
  ]
  for (let j = 0; j < 5; j++) {
    const z = 560 + j * 12
    const rim = rounded(430 - j * 12, 180 - j * 6, 28, 0, 135 - j)
    const next = rounded(418 - j * 12, 168 - j * 6, 25, 0, 135 - j)
    parts.push(
      skin("fin-" + j, "honed", [points(zAxis, next, z - 2.5), points(zAxis, rim, z + 0.5)]),
      trace("fin-ink-" + j, "soot", zAxis, rim, z + 2.5, 1.08),
      trace("fin-light-" + j, j % 2 ? "satin" : "nickel", zAxis, rim, z + 0.5),
    )
  }
  for (let x = -195; x <= 195; x += 39) {
    for (const y of [55, 224]) {
      parts.push(...socket("stud-" + x + "-" + y, move(zAxis, x, y), 550.5, 5.6, 6.8, false))
    }
  }
  parts.push(
    lathe(
      "plug",
      "iron",
      move(zAxis, 117, 158),
      [
        [14.5, 619],
        [14.5, 624],
        [9, 626],
      ],
      20,
    ),
    ...socket("drain", move(zAxis, 117, 158), 625.5, 10.6, 11, false),
  )
  return parts
}

export default defineBuilding({
  name: "曲轴箱与减振轮",
  namespace: "axiom-v8-case",
  palette: alloy,
  fills: {
    ...turning,
    ...driveFill,
    valleySteel: {
      name: "谷底油膜",
      preview: "graphite",
      apply({ local: [x, , z] }) {
        const ripple = x + 1.2 * Math.sin(z / 17) + 0.45 * Math.sin(z / 5)
        return shade(
          1.9 +
            3.1 * gaussian((ripple + 16) / 6) +
            2.3 * gaussian((ripple + 18) / 1.7) +
            3.8 * gaussian((ripple - 23) / 2.1) +
            2.7 * gaussian((Math.abs(x) - 36) / 2) -
            1.1 * gaussian(x / 8),
        )
      },
    },
    caseSteel: {
      name: "精铣前盖",
      preview: "honed",
      apply({ local: [x, , z] }) {
        return shade(
          5.8 +
            3.1 * gaussian(x / 68) +
            0.62 * Math.cos(x / 17) +
            0.3 * Math.cos(z / 15) +
            2.8 * gaussian((z - 401) / 14),
        )
      },
    },
    sumpSteel: {
      name: "铸铝油底壳",
      preview: "graphite",
      apply({ local: [x, , z] }) {
        return shade(2.4 + 2.8 * gaussian((x + 102) / 44) + 1.4 * gaussian((x - 145) / 23) + 0.35 * Math.cos(z / 3))
      },
    },
  },
  build() {
    return grouped(
      [
        { id: "valley", name: "缸间谷与主轴承盖", kind: "group", children: valley() },
        { id: "sump", name: "散热油底壳", kind: "group", children: sump() },
        { id: "timing", name: "正时前盖", kind: "group", children: timingCover() },
        { id: "drive", name: "曲轴减振轮", kind: "group", children: damper() },
      ],
      1.03,
    )
  },
  cameras: [
    {
      id: "housing",
      name: "前盖",
      target: [0, 178, 426],
      eye: [0, 922, 426.1],
      ortho: 475,
      fov: 40,
      rect: [0, 0, 1, 1],
    },
  ],
})
