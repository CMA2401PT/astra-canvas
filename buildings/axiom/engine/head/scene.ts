import { defineBuilding, type Node, type Point } from "astra-canvas"
import { alloy, turning } from "../alloy.ts"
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
  rounded,
  shell,
  skin,
  socket,
  trace,
  wall,
  xAxis,
  yAxis,
  zAxis,
  type UV,
} from "../machine.ts"

export const headPose = { translate: [417, 184, 54] as Point, rotate: [14, -13.5, 25] as Point }
const stations = [-107, -39, 29, 97]
const studs = [-137, -73, -5, 63, 131]

function port(x: number): Node[] {
  // 外露的排气法兰和内壁共用一圈倒圆矩形。向内逐渐收成圆管。
  const f = move(yAxis, x, 5)
  const outer: UV[] = [
    [-27, 21],
    [-25, 17],
    [-25, 4],
    [-21, -10],
    [-14, -16],
    [10, -16],
    [20, -12],
    [24, 0],
    [25, 11],
    [31, 19],
    [27, 23],
    [-24, 23],
  ]
  const cut = rounded(40, 26, 9, 0, 1)
  const neck = rounded(35, 23, 9, 0, -1)
  const inner = rounded(26, 18, 8, -2, -3)
  return [
    plate("flange", "silver", f, 39, outer, [cut]),
    wall("flange-base", "pewter", f, outer, 26, 39),
    trace("flange-shadow", "graphite", f, outer, 26),
    trace("flange-glint", "flash", f, outer, 39),
    skin("taper", "soot", [
      points(f, cut, 39),
      points(f, neck, 23),
      points(f, inner, 1),
      points(f, neck, -21),
      points(f, cut, -29),
    ]),
    trace("bevel", "oxide", f, cut, 38),
    trace("port-light", "chrome", f, cut, 40),
    trace("port-ink", "ink", f, neck, 24),
    path("lower-shadow", "carbon", [f(-21, 18, 41), f(19, 18, 41)]),
  ]
}

function valve(x: number, y: number): Node[] {
  const f = move(zAxis, x, y)
  const p = { x, y }
  return [
    {
      ...lathe(
        "stem",
        "mantle",
        f,
        [
          [3.1, -45],
          [3.1, -28],
        ],
        12,
      ),
      params: p,
    },
    {
      ...lathe(
        "neck",
        "mantle",
        f,
        [
          [3.1, 19],
          [3.1, 28],
          [6, 32],
          [10.5, 34],
        ],
        20,
      ),
      params: p,
    },
    lathe(
      "poppet",
      "graphite",
      f,
      [
        [10.5, 34],
        [10.5, 36],
        [8.5, 37],
      ],
      20,
    ),
    disk("face", "pewter", f, 8.5, 37, 20),
    trace("edge", "silver", f, circle(10.4, 0, 0, 20), 34.6),
    helix("return-spring", "honed", f, 7.8, -42.5, -32, 3.5, 1.2),
    {
      ...lathe(
        "retainer",
        "mantle",
        f,
        [
          [9.8, -42],
          [9.8, -46.5],
        ],
        20,
      ),
      params: p,
    },
    disk("collar", "silver", f, 9.8, -46.7, 20),
    disk("cap", "oxide", f, 4.5, -47, 16),
    trace("crown", "flash", f, circle(9, 0, 0, 20), -46.4),
  ]
}

function chamber(x: number): Node[] {
  const f = move(zAxis, x, 0)
  const flip = (u: number, v: number, t: number): Point => f(u, v, -t)
  const left = x - 12,
    right = x + 12
  return [
    lathe(
      "roof",
      "graphite",
      f,
      [
        [22.6, 30],
        [18, 18],
      ],
      24,
    ),
    plate("combustion", "carbon", zAxis, 18, circle(18, x, 0, 24), [
      circle(3.1, left, -4, 12),
      circle(3.1, right, 4, 12),
    ]),
    { id: "in", name: "进气门", kind: "group", children: valve(left, -4) },
    { id: "out", name: "排气门", kind: "group", children: valve(right, 4) },
    ...socket("plug", move(flip, 1, 23), 33, 8.5, 9),
  ]
}

function web(x: number): Node[] {
  const f = move(yAxis, x, 0)
  const profile: UV[] = [
    [-11, -23],
    [11, -23],
    [6, -11],
    [4, 5],
    [9, 19],
    [-9, 19],
    [-4, 5],
    [-6, -11],
  ]
  const drill = circle(3.2, 0, 18, 14)
  const bracket = rounded(15, 17, 3.8, 0, 18)
  return [
    ...shell("rib", "satin", "oxide", f, profile, 25, 35),
    ...shell("pad", "nickel", "honed", f, bracket, 33, 41, [drill]),
    trace("pad-light", "chrome", f, bracket, 41.3),
    trace("hole", "carbon", f, drill, 41.4),
    path("bright-rib", "chrome", [f(-6, -20, 35), f(-4, 5, 35), f(-7, 16, 35)]),
    path("shade-rib", "graphite", [f(7, -20, 27), f(5, 5, 27), f(8, 16, 27)]),
  ]
}

function end(s: number): Node[] {
  const shoulder: UV[] = [
    [-43, -23],
    [43, -23],
    [42, -3],
    [34, 1],
    [29, 22],
    [22, 29],
    [-21, 29],
    [-32, 21],
    [-38, 9],
    [-60, 7],
    [-65, 0],
    [-44, -5],
  ]
  const oil = rounded(35, 28, 9, 1, 0)
  const holes = [
    oil,
    circle(4.3, 30, -13, 16),
    circle(4.3, -33, -13, 16),
    circle(3.4, 22, 18, 16),
    circle(3.4, -22, 18, 16),
  ]
  const t = 151 * s
  const braces = [
    [-18, -16],
    [18, 17],
  ]
  return [
    ...shell("trunnion", "satin", "pewter", xAxis, shoulder, 138 * s, t, holes, "graphite"),
    trace("seam", "soot", xAxis, shoulder, 139 * s),
    trace("cut", "silver", xAxis, shoulder, t),
    trace("lip", "oxide", xAxis, oil, t),
    path(
      "brace",
      "oxide",
      braces.map(([y, z]) => xAxis(y, z, t)),
      4,
    ),
    path(
      "brace-light",
      "nickel",
      braces.map(([y, z]) => xAxis(y, z - 2, t + 3 * s)),
    ),
  ]
}

export default defineBuilding({
  name: "缸盖与配气机构",
  namespace: "axiom-v8-head",
  palette: alloy,
  fills: turning,
  build() {
    const top = rounded(293, 84, 7)
    const bottom = rounded(286, 71, 6)
    const rib = rounded(280, 47, 5)
    const ports = stations.map((x) => rounded(40, 26, 9, x, 6))
    const bores = stations.map((x) => circle(22.6, x, 0, 24))
    const coolant = studs.flatMap((x) => [-1, 1].map((s) => circle(4, x, 26 * s, 14)))
    const guides = stations.flatMap((x) => [-1, 1].map((s) => circle(8.6, x + 12 * s, 4 * s, 16)))
    const parts: Node[] = [
      plate("body", "oxide", yAxis, 26, rib, ports),
      plate("back", "iron", yAxis, -29, rib, ports),
      plate("intake", "nickel", yAxis, -31, rib, ports),
      wall("intake-edge", "oxide", yAxis, rib, -31, -29),
      ...shell("deck", "silver", "satin", zAxis, top, -23, -32, [...coolant, ...guides]),
      trace("top", "chrome", zAxis, top, -32.4),
      trace("deck-line", "soot", zAxis, top, -22.8),
      ...shell("sole", "honed", "pewter", zAxis, bottom, 21, 30, [...coolant, ...bores]),
      trace("base", "silver", zAxis, bottom, 21),
      trace("seat", "soot", zAxis, bottom, 30.5, 1.2),
    ]
    for (const s of [-1, 1]) {
      parts.push(
        { id: "end-" + s, kind: "group", name: "端部支座", children: end(s) },
        path(
          "polish-" + s,
          "flash",
          [
            [-138, 42, s > 0 ? -31 : -24],
            [138, 42, s > 0 ? -31 : -24],
          ],
          1.25,
        ),
        path(
          "rail-" + s,
          "silver",
          [
            [-139, 21 * s, -32],
            [139, 21 * s, -32],
          ],
          1.6,
        ),
      )
    }
    for (const [i, x] of stations.entries()) {
      parts.push(
        { id: "port-" + i, kind: "group", name: "气道与法兰", children: port(x) },
        { id: "valves-" + i, kind: "group", name: "气门组件", children: chamber(x) },
      )
    }
    for (const [i, x] of studs.entries()) {
      parts.push({ id: "web-" + i, kind: "group", name: "螺栓座", children: web(x) })
      for (const s of [-1, 1]) {
        parts.push(
          lathe(
            "stud-" + i + "-" + s,
            "graphite",
            move(zAxis, x, 26 * s),
            [
              [4.8, -23],
              [4.8, 21],
            ],
            12,
          ),
          trace("stud-rim-" + i + "-" + s, "silver", zAxis, circle(6, x, 26 * s, 12), -32.7),
        )
      }
    }
    return grouped(parts, 1.04)
  },
  cameras: [
    {
      id: "ports",
      name: "排气道",
      target: [0, 0, -6],
      eye: [96, 395, 227],
      ortho: 240,
      fov: 40,
      rect: [0, 0, 1, 1],
    },
  ],
})
