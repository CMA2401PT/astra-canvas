import { defineBuilding, type Node, type Point } from "astra-canvas"
import { alloy, gaussian, shade, turning } from "../alloy.ts"
import {
  circle,
  disk,
  grouped,
  helix,
  lathe,
  move,
  path,
  plate,
  points,
  shell,
  skin,
  tau,
  trace,
  wall,
  xAxis,
  zAxis,
  type UV,
} from "../machine.ts"

export const spindlePose = { translate: [463, 176, -13] as Point, rotate: [0, -11, 27] as Point }
const positions = [-86, -30, 26, 82]

function gear(): Node[] {
  // 26 个齿的两侧均留倒角。小孔贯穿齿轮腹板，中央穿轴。
  const toothCount = 26
  const rim: UV[] = []
  const lip: UV[] = []
  for (let i = 0; i < toothCount; i++) {
    for (const [d, r] of [
      [-0.47, 33.1],
      [-0.27, 37.1],
      [0.25, 37.1],
      [0.47, 33.1],
    ]) {
      const a = ((i + d) * tau) / toothCount
      rim.push([r * Math.cos(a), r * Math.sin(a)])
      lip.push([(r - 1) * Math.cos(a), (r - 1) * Math.sin(a)])
    }
  }
  const windows = circle(20, 0, 0, 5, tau / 12).map(([y, z]) => circle(6.5, y, z, 20))
  const bore = circle(7, 0, 0, 24)
  const hub = circle(30, 0, 0, 48)
  const parts: Node[] = [
    plate("back", "oxide", xAxis, 138, rim, [...windows, bore]),
    wall("cuts", "spindle", xAxis, rim, 138, 154),
    skin("tooth-lip", "silver", [points(xAxis, rim, 154), points(xAxis, lip, 155.5)]),
    plate("teeth", "satin", xAxis, 155.5, lip, [hub]),
    wall("seat", "graphite", xAxis, hub, 153.5, 155.5),
    trace("outer-glint", "flash", xAxis, lip, 155.8),
    trace("inner-glint", "nickel", xAxis, hub, 155.8),
    trace("edge-shadow", "ink", xAxis, rim, 138),
    plate("gear-face", "mill", xAxis, 153.5, hub, [...windows, bore]),
    wall("axle-hole", "ink", xAxis, bore, 138, 156),
    lathe("axle-nose", "silver", xAxis, [
      [10, 153],
      [9, 156],
      [7, 156],
    ]),
    disk("boss", "carbon", xAxis, 7, 145),
  ]
  windows.forEach((window, i) =>
    parts.push(
      wall("lightening-" + i, "soot", xAxis, window, 138, 153.5),
      trace("rim-" + i, "nickel", xAxis, window, 154),
      trace("line-" + i, "ink", xAxis, window, 152.5),
    ),
  )
  for (let i = 0; i < toothCount; i++) {
    const [y, z] = rim[i * 4 + 1]
    const [a, b] = rim[i * 4]
    parts.push(
      path("tooth-glint-" + i, "chrome", [
        [138, y, z],
        [154, y, z],
      ]),
      path("tooth-shadow-" + i, "ink", [
        [138, a, b],
        [154, a, b],
      ]),
    )
  }
  return parts
}

// 椭圆偏心轮的升程沿相位角分布，每组吸气、排气凸轮错开。
function lobe(centre: number, phase: number): Node[] {
  const loop: UV[] = circle(1, 0, 0, 28).map(([y, z]) => {
    const lift = Math.max(0, Math.cos(phase) * y + Math.sin(phase) * z)
    const r = 12.6 + 6.5 * lift ** 5
    return [y * r, z * r]
  })
  return [
    ...shell("lobe", "oxide", "spindle", xAxis, loop, centre - 6.6, centre + 6.6, [circle(9.6)]),
    trace("leading", "soot", xAxis, loop, centre - 6.7),
    trace("polish", "silver", xAxis, loop, centre - 5.5),
    trace("trailing", "ink", xAxis, loop, centre + 6.7),
  ]
}

function bolt(i: number): Node[] {
  const x = positions[i]
  const f = move(zAxis, x, 0)
  const t = -34 - 6 * i
  const r = 7.7 + i * 0.55
  const base = -17.5 - 1.7 * i
  const head = circle(r, 0, 0, 6, tau / 12)
  const socket = circle(0.38 * r, 0, 0, 6)
  return [
    {
      ...lathe(
        "thread-core",
        "mantle",
        f,
        [
          [r * 0.55, t + 9],
          [r * 0.55, base],
        ],
        18,
      ),
      params: { x },
    },
    helix("thread", "graphite", f, r * 0.57, t + 9.5, base - 0.5, 3 + i),
    lathe(
      "seat",
      "oxide",
      f,
      [
        [r * 0.58, t + 10],
        [r * 1.01, t + 9],
        [r * 1.01, t + 7],
      ],
      20,
    ),
    { ...wall("hex", "mantle", f, head, t + 7.5, t), params: { x } },
    plate("head", "chrome", f, t, head, [socket]),
    wall("socket", "graphite", f, socket, t, t + 4),
    plate("key", "ink", f, t + 4, socket),
    trace("edge", "ink", f, head, t + 7),
    trace("bevel", "flash", f, head, t),
    path(
      "axis",
      "mint",
      [
        [x, 0, base],
        [x, 0, -10],
      ],
      1,
    ),
    path(
      "alignment",
      "mint",
      [
        [x, 0, 12],
        [x, 0, 19],
      ],
      0.95,
    ),
  ]
}

export default defineBuilding({
  name: "配气凸轮轴",
  namespace: "axiom-v8-camshaft",
  palette: alloy,
  params: { phase: 0 },
  fills: {
    ...turning,
    mill: {
      name: "磨光齿轮端面",
      preview: "honed",
      apply({ local: [, y, z] }) {
        return shade(6.2 + gaussian((z + 17 - 0.2 * y) / 12) * 2.7 - gaussian((z - 11) / 8) * 2)
      },
    },
  },
  build({ params }) {
    const parts: Node[] = [
      lathe("bar", "spindle", xAxis, [
        [8, -149],
        [10, -147],
        [10, 141],
      ]),
      disk("plug", "pewter", xAxis, 8, -149),
      { id: "gear", name: "正时齿轮", kind: "group", children: gear() },
    ]
    for (const x of [-141, -108, -53, 3, 59, 115, 129]) {
      parts.push(
        lathe(
          "journal-" + x,
          "spindle",
          xAxis,
          [
            [10, x - 5],
            [12.8, x - 4],
            [12.8, x + 4],
            [10, x + 5],
          ],
          24,
        ),
        trace("oil-" + x, "ink", xAxis, circle(12.6, 0, 0, 24), x + 4.2),
        trace("glint-" + x, "silver", xAxis, circle(12.6, 0, 0, 24), x - 3.9),
      )
    }
    for (const [i, x] of positions.entries()) {
      const phase = (params.phase * Math.PI) / 180 + ([0, 3, 1, 2][i] * Math.PI) / 2
      parts.push(
        { id: "inlet-" + i, name: "进气凸轮", kind: "group", children: lobe(x - 7, phase) },
        { id: "outlet-" + i, name: "排气凸轮", kind: "group", children: lobe(x + 12, phase + 1.82) },
        { id: "bolt-" + i, name: "分离的螺栓", kind: "group", children: bolt(i) },
      )
    }
    return grouped(parts, 1.04)
  },
  cameras: [
    {
      id: "timing",
      name: "正时齿轮",
      target: [14, 0, -5],
      eye: [150, 425, 234],
      ortho: 235,
      fov: 40,
      rect: [0, 0, 1, 1],
    },
  ],
})
