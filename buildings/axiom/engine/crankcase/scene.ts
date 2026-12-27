import { defineBuilding, type Node } from "astra-canvas"
import { alloy, gaussian, shade, turning } from "../alloy.ts"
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
  const top: Frame = (x, d, h) => [x + 0.5, 112.5 + d, 236 + 0.33 * d + h]
  const rail: UV[] = [
    [-106, -14],
    [-97, -27],
    [-64, -27],
    [-53, -36],
    [53, -36],
    [64, -27],
    [97, -27],
    [106, -14],
    [106, 22],
    [87, 31],
    [66, 31],
    [46, 37],
    [-46, 37],
    [-66, 31],
    [-87, 31],
    [-106, 22],
  ]
  const ports = [
    rounded(89, 38, 11),
    ...[-1, 1].flatMap((s) => [circle(6.2, 59 * s, -7, 16), circle(7.9, 77 * s, 8, 18)]),
  ]
  const parts: Node[] = [
    plate(
      "wall",
      "carbon",
      front,
      74,
      hood,
      [-1, 1].map((q) => rounded(182, 103, 13, q * 97, 465)),
    ),
    ...shell("valley", "graphite", "valleySteel", top, rail, 0, 48, ports, "carbon"),
    plate("bridge", "silver", top, -0.6, rail, ports),
    trace("bridge-ink", "soot", top, rail, -0.25),
    trace("bridge-light", "chrome", top, rail, 1.3),
    trace("drill-line", "soot", top, ports[0], 0),
  ]
  for (const q of [-1, 1]) {
    const offset: Frame = (u, v, t) => [q * (91 + t * 0.35 + u), 159 + v + 0.74 * t, 271 + t]
    const boss: Frame = (u, v, t) => offset(u, v, -t)
    parts.push(
      path(
        "slope-" + q,
        "iron",
        [
          [q * 94, 131, 247],
          [q * 153, 145, 301],
          [q * 195, 154, 349],
        ],
        4.35,
      ),
      path(
        "slope-light-" + q,
        "satin",
        [
          [q * 94, 138, 247],
          [q * 153, 151, 301],
          [q * 195, 161, 349],
        ],
        1.9,
      ),
      lathe(
        "cap-stud-" + q,
        "iron",
        offset,
        [
          [7.5, 0],
          [7.5, 73],
        ],
        20,
      ),
      path("cap-shadow-" + q, "soot", [offset(5, 5, 0), offset(5, 5, 73)], 2),
      path("cap-glint-" + q, "chrome", [offset(-2, 7, 0), offset(-2, 7, 73)], 1.45),
      ...socket("cap-nut-" + q, boss, 0, 9.2, 9),
      lathe(
        "bearing-seat-" + q,
        "graphite",
        offset,
        [
          [8.2, 57],
          [11, 59],
          [11, 72],
        ],
        18,
      ),
      trace("bearing-band-" + q, "nickel", offset, circle(10.9, 0, 0, 18), 58),
    )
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
      name: "涂油谷壁",
      preview: "graphite",
      apply({ local: [x, , z] }) {
        return shade(2.3 + 4.2 * gaussian(x / 30) + gaussian((Math.abs(x) - 72) / 6) - (z - 252) / 30)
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
