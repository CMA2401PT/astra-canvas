import { defineBuilding, type Node } from "astra-canvas"
import { alloy, gaussian, shade, turning } from "../alloy.ts"
import {
  counterweightRadius,
  mainRadius,
  mainStations,
  rear,
  scale,
  shaftFrame,
  shaftLocal,
} from "../crankshaft/layout.ts"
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

// 轴承中心截面内的局部尺寸。第二道横隔板避开缸裙下唇，回油筋从其上方绕过。
const sections: { pad: UV; skirt: UV[] }[] = [
  {
    pad: [98, 18],
    skirt: [
      [136, 18],
      [135, 6],
      [118, -12],
      [82, -35],
      [54, -49],
    ],
  },
  {
    pad: [82, 32],
    skirt: [
      [92, 32],
      [79, 18],
      [68, 3],
      [63.2, -11],
      [67, -25],
      [54, -49],
    ],
  },
  {
    pad: [82, 17],
    skirt: [
      [93, 17],
      [85.3, 5],
      [85.3, -6],
      [71, -30],
      [54, -49],
    ],
  },
  {
    pad: [91, 14],
    skirt: [
      [105, 14],
      [101.5, 5],
      [94, -11],
      [76, -31],
      [54, -49],
    ],
  },
  {
    pad: [102, 17],
    skirt: [
      [120, 17],
      [116, 7],
      [107, -12],
      [79, -35],
      [54, -49],
    ],
  },
]
const reflect = (chain: UV[]): UV[] => chain.map(([x, y]): UV => [-x, y]).reverse()
const seatArc = (r: number) => circle(r, 0, 0, 56, Math.PI).slice(0, 29)
const seat = seatArc(mainRadius + 7)
const lining = [...seatArc(mainRadius + 2), ...seat.slice().reverse()]
const groove = [...seatArc(mainRadius + 3), ...seat.slice().reverse()]

function stud(f: Frame, side: number, x: number, y: number, outer: boolean, k: number): Node[] {
  const bolt: Frame = (u, v, h) => f(side * x + u, y + h, v)
  const tag = (outer ? "wing-" : "") + side
  const r = outer ? 5.8 : 3.7
  const foot = outer ? -12 : -40
  const shank = r * 0.78
  return [
    path("shank-" + tag, "iron", [bolt(0, 0, foot + shank), bolt(0, 0, 6 - shank)], shank * k),
    lathe(
      "column-" + tag,
      "oxide",
      bolt,
      [
        [r * 0.91, foot],
        [r * 0.91, foot + 5],
        [r * 0.8, foot + 7],
        [r * 0.8, -4],
        [r * 0.92, -2],
        [r * 0.92, 0],
      ],
      20,
    ),
    lathe(
      "washer-" + tag,
      "carbon",
      bolt,
      [
        [r * 0.94, 0],
        [r * 0.94, 1.5],
        [r * 0.8, 1.5],
      ],
      20,
    ),
    lathe(
      "hex-" + tag,
      "honed",
      bolt,
      [
        [r, 1.5],
        [r, 5.5],
        [r - 1, 6.5],
      ],
      6,
    ),
    trace("hex-edge-" + tag, "satin", bolt, circle(r, 0, 0, 6), 5.5),
    plate("cap-" + tag, "nickel", bolt, 6.5, circle(r - 1, 0, 0, 6)),
    trace("flat-" + tag, "chrome", bolt, circle(r - 1, 0, 0, 6), 6.5),
    plate("stamp-" + tag, "iron", bolt, 6.6, circle(r * 0.38, 0, 0, 6)),
  ]
}

const root = (r: number): UV[] => [
  [0, -r],
  [15, -Math.sqrt(r * r - 15 ** 2)],
  [31, -Math.sqrt(r * r - 31 ** 2)],
]

function saddle(i: number, t: number, r: number): Node {
  const f = move(shaftFrame, 0, 0, t)
  const {
    pad: [x, y],
    skirt,
  } = sections[i]
  const top: UV[] = [[38, 0], [44, -5], [51, -5], [x - 10, y], skirt[0]]
  const leg = [...top, ...skirt.slice(1), ...root(r).slice(1).reverse()]
  const web = [...seat, ...leg, ...reflect(leg)]
  const drains = [rounded(30, 18, 7, 0, -r * 0.67)]
  const parts: Node[] = []
  for (const s of [-1, 1]) {
    const width = 12 + 4 * i
    drains.push(circle(4.5, s * 24, -r * 0.76, 20), rounded(width, 14, 5, s * (39 + width / 2), -27))
  }
  parts.push(
    ...shell("web", "pewter", "iron", f, web, -2.65, 2.65, drains),
    wall("oil", "carbon", f, groove, -0.75, 0.75),
  )
  for (const s of [-1, 1]) {
    parts.push(
      ...shell("liner-" + s, "nickel", "satin", f, lining, 0.75 * s, 3 * s),
      path("ring-" + s, "graphite", points(f, seat, 3 * s)),
      path("bevel-" + s, "silver", points(f, seatArc(mainRadius + 3.5), 3 * s)),
      ...drains.map((hole, j) => trace("drain-" + s + "-" + j, "honed", f, hole, 2.65 * s)),
      ...stud(f, s, 32, 0, false, scale(t)),
      ...stud(f, s, x, y, true, scale(t)),
    )
    for (const q of [-1, 1]) {
      const key = s + "-" + q
      const edge = (u: number, v: number) => f(s * u, v, q * 2.65)
      const bend = i === 1 ? [edge(60, -9)] : []
      parts.push(
        path(
          "ledge-" + key,
          q > 0 ? "nickel" : "honed",
          top.map(([u, v]) => edge(u, v)),
        ),
        path(
          "brace-" + key,
          "oxide",
          [edge(33, -42), edge(54 + i * 4, -38), ...bend, edge(x, y - 5)],
          1.25 * scale(t),
        ),
        path("rib-" + key, "satin", [edge(34, -39), edge(53 + i * 4, -36), ...bend, edge(x - 2, y - 4)]),
      )
    }
  }
  return { id: "saddle-" + (i + 1), name: "主轴承座 " + (i + 1), kind: "group", children: parts }
}

// 首尾两道隔板向法兰和正时盖翻出翼缘。后翼绕开法兰，前翼沿第五道隔板上坡。
function endBraces(side: number): Node[] {
  const start = mainStations[0]
  const end = mainStations.at(-1)!
  const heel: Frame = (x, t, h) => shaftFrame(side * x, sections[0].pad[1] + h, t)
  const toe: Frame = (x, t, h) => shaftFrame(side * x, Math.min(17, (x - 51) * 0.54 - 5) + h, end + t)
  const back: UV[] = [
    [35, start],
    [35, rear],
    [41, rear - 5],
    [60, rear - 5],
    [92, -4],
    [92, start],
  ]
  const front: UV[] = [
    [53, 0],
    [112, 0],
    [112, 22],
    [105, 29],
    [90, 29],
    [53, 15],
  ]
  const eye = rounded(29, 9, 3, 59, 4)
  const slots = [rounded(19, 10, 4, 70, 10), rounded(14, 15, 5, 98, 14)]
  return [
    ...shell("heel-" + side, "iron", "graphite", heel, back, -8, 0, [eye]),
    trace("heel-cut-" + side, "honed", heel, eye, 0),
    path("heel-lip-" + side, "satin", points(heel, back)),
    ...shell("toe-" + side, "iron", "graphite", toe, front, -8, 0, slots),
    ...slots.map((slot, j) => trace("toe-cut-" + side + "-" + j, "honed", toe, slot, 0)),
    path("toe-lip-" + side, "satin", points(toe, front)),
    path("toe-rib-" + side, "pewter", [toe(85, 0, 0), toe(95, 28, 0)], 2),
  ]
}

// 在每跨回转圆以外合上带孔的斜拉板。纵筋顶面有两道翻边和一条下凹的回油道。
function oilReturns(side: number): Node[] {
  const parts: Node[] = []
  const rail: Frame = (x, y, i) => {
    const [u, v] = sections[i].pad
    return shaftFrame(side * (u + x), v + y, mainStations[i])
  }
  const profile: UV[] = [
    [-5, -9],
    [-5, 0],
    [-4, 1],
    [-2, 1],
    [-2, -1],
    [2, -1],
    [2, 1],
    [4, 1],
    [5, 0],
    [5, -9],
  ]
  const run = (x: number, y: number) => mainStations.map((_, i) => rail(x, y, i))
  parts.push(
    skin(
      "return-" + side,
      "oxide",
      mainStations.map((_, i) => points(rail, profile, i)),
    ),
    path("return-cut-" + side, "carbon", run(0, -1), 1.6),
    path("return-lip-" + side, "nickel", run(-4, 1)),
    path("return-edge-" + side, "honed", run(4, 1)),
  )
  for (let i = 0; i < mainStations.length - 1; i++) {
    const a = mainStations[i]
    const length = mainStations[i + 1] - a
    const [x0, y0] = sections[i].pad
    const [x1, y1] = sections[i + 1].pad
    const inner = counterweightRadius + 5
    const frame: Frame = (x, z, h) => shaftFrame(side * x, y0 + ((y1 - y0) * z) / length + h, a + z)
    const outline: UV[] = [
      [inner, 0],
      [x0, 0],
      [x1, length],
      [inner, length],
    ]
    // 孔宽跟随两端搭接面，靠近正时盖的两跨再铣一道斜口。
    const margin = 1.5
    const opening = (inset: number) => {
      const width = (x0 + x1) / 2 - inner - 4 - 2 * (margin + inset)
      return rounded(width, length - 15 - 2 * inset, Math.min(6, width * 0.4)).map(([x, z]): UV => {
        const span = width + ((x1 - x0) * z) / length
        return [inner + margin + inset + (0.5 + x / width) * span, z + length / 2]
      })
    }
    const hole = opening(0)
    const throat = i < 2 ? hole : opening(2)
    const id = "bridge-" + side + "-" + i
    parts.push(
      plate(id + "-back", "graphite", frame, -9, outline, [throat]),
      plate(id + "-front", "oxide", frame, -4, outline, [hole]),
      wall(id + "-side", "graphite", frame, outline, -9, -4),
      wall(id + "-throat", "carbon", frame, throat, -9, i < 2 ? -4 : -6),
      trace(id + "-cut", "pewter", frame, hole, -4),
      path(id + "-bevel", "satin", [frame(inner, 0, -4), frame(inner, length, -4)]),
    )
    if (i >= 2) {
      parts.push(
        skin(id + "-chamfer", "honed", [points(frame, hole, -4), points(frame, throat, -6)]),
        trace(id + "-rim", "graphite", frame, throat, -6),
      )
    }
  }
  return parts
}

// 在背板中央折出一只浅槽。两侧仍与原铸壳相接，槽底从 Y=44.5 逐渐升到 74.5。
const backY = 74.5
const foldZ = 351
const ramp = 30 / (foldZ - hood[0][1])
const floorY = (z: number) => backY + (z - foldZ) * ramp

function backing(): Node[] {
  const halfWidth = 55
  const [x0, z0] = hood[1]
  const [x1, z1] = hood[2]
  const joinZ = z0 + ((halfWidth - x0) * (z1 - z0)) / (x1 - x0)
  const notch: UV[] = [[0, foldZ], [halfWidth, foldZ], [halfWidth, joinZ]]
  const lip: UV[] = [...notch, hood[1], hood[0]]
  const floor: Frame = (x, z) => [x, floorY(z), z]
  const parts: Node[] = [
    plate(
      "wall",
      "carbon",
      front,
      74,
      mirror([...notch, ...hood.slice(2, hood.length / 2 + 1)]),
      [-1, 1].map((q) => rounded(145, 103, 13, q * 115.5, 465)),
    ),
    plate("floor", "carbon", floor, 0, mirror(lip)),
  ]
  for (const side of [-1, 1]) {
    const edge = lip.slice(2).map(([x, z]): UV => [x * side, z])
    parts.push(
      plate("cheek-" + side, "graphite", (z, y) => [halfWidth * side, y, z], 0, [
        [foldZ, backY],
        [joinZ, floorY(joinZ)],
        [joinZ, backY],
      ]),
      skin("fold-" + side, "graphite", [points(floor, edge), points(front, edge, 74)], false),
    )
  }
  return parts
}

function valley(): Node[] {
  const start = mainStations[0] - 4
  const end = mainStations.at(-1)! + 4
  const r = counterweightRadius + 6
  // 求每道法截面与两段底板的交线。竖筋在坡折处随底板转平。
  const foot = (t: number) => {
    const [, y, z] = shaftFrame(0, 0, t)
    const [, up, back] = shaftFrame(0, 1, t)
    return Math.min((backY - y) / (up - y), (floorY(z) - y) / (up - y - (back - z) * ramp))
  }
  const corner = shaftLocal([0, backY, foldZ])[2]
  const midpoints = mainStations.slice(1).map((b, i) => (mainStations[i] + b) / 2)
  const cuts = [start, ...mainStations.slice(1, -1), ...midpoints, corner, end].sort((a, b) => a - b)
  // 后两跨在缸裙下方提前收边。圆弧留六格回转余量，弧端向外翻边。
  function bed(t: number) {
    const u = (t - mainStations[1]) / (mainStations[2] - mainStations[1])
    const angle = 60 + 19 * Math.min(1, Math.max(0, u))
    const arc = (a: number, radius: number): UV => {
      const rad = (a * Math.PI) / 180
      return [radius * Math.sin(rad), -radius * Math.cos(rad)]
    }
    const flange: UV[] = [
      ...root(r),
      arc(38, r),
      arc(49, r),
      arc((49 + angle) / 2, r),
      arc(angle, r),
      arc(angle, r + 3),
      arc(angle - 4, r + 3),
    ]
    return [...reflect(flange.slice(1)), ...flange]
  }
  const railTop = root(r)[2][1]
  const side: UV[] = [
    ...cuts.map((t): UV => [t, railTop]),
    ...cuts.map((t): UV => [t, foot(t)]).reverse(),
  ]
  const windows = mainStations.slice(1).map((b, i) => {
    const a = mainStations[i]
    const bottom = Math.max(foot(a), foot(b)) + 6
    const top = railTop - 6
    return rounded(b - a - 14, top - bottom, 5, (a + b) / 2, (bottom + top) / 2)
  })
  const parts: Node[] = [
    ...backing(),
    skin("bed", "valleySteel", cuts.map((t) => points(shaftFrame, bed(t), t)), false),
  ]
  for (const [index, t] of [start, end].entries()) {
    const cap = mirror([...root(r), [35, railTop], [35, foot(t)], [0, foot(t)]])
    parts.push(
      plate("end-" + index, "iron", shaftFrame, t, cap),
      path("lip-" + index, "pewter", points(shaftFrame, bed(t), t)),
    )
  }
  for (const s of [-1, 1]) {
    const rail: Frame = (t, y, x) => shaftFrame(s * x, y, t)
    const rim = (t: number, i: number) => shaftFrame(...bed(t).at(s > 0 ? -i : i - 1)!, t)
    parts.push(
      ...shell("rail-" + s, "oxide", "graphite", rail, side, 31, 35, windows, "carbon"),
      ...windows.map((hole, i) => trace("port-" + s + "-" + i, "pewter", rail, hole, 35)),
      path("edge-" + s, "satin", cuts.map((t) => rim(t, 3))),
      path("seam-" + s, "soot", cuts.map((t) => rim(t, 1))),
      ...oilReturns(s),
      ...endBraces(s),
    )
  }
  for (const [i, t] of mainStations.entries()) parts.push(saddle(i, t, r))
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
      cheek.map(([x, z], i) =>
        front((1 - t) * x + t * left[i][0], (1 - t) * z + t * left[i][1], 231 - 157 * t),
      )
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
        return shade(
          2.4 + 2.8 * gaussian((x + 102) / 44) + 1.4 * gaussian((x - 145) / 23) + 0.35 * Math.cos(z / 3),
        )
      },
    },
  },
  build() {
    return [
      ...grouped([{ id: "valley", name: "缸间谷与主轴承盖", kind: "group", children: valley() }], 1.3),
      ...grouped(
        [
          { id: "sump", name: "散热油底壳", kind: "group", children: sump() },
          { id: "timing", name: "正时前盖", kind: "group", children: timingCover() },
          { id: "drive", name: "曲轴减振轮", kind: "group", children: damper() },
        ],
        1.03,
      ),
    ]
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
