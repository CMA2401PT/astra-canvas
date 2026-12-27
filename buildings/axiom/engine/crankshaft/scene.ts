import { defineBuilding, type Node, type Point } from "astra-canvas"
import { gauge, instruments } from "./instruments.ts"
import { alloy, shade, turning } from "../alloy.ts"
import {
  circle,
  grouped,
  lathe,
  move,
  path,
  plate,
  points,
  skin,
  tau,
  trace,
  wall,
  xAxis,
  type Frame,
  type UV,
} from "../machine.ts"

export const crankOrigin: Point = [0, 198, 355]

// 主油孔与曲柄销互通。中间一段在正上方开径向进油孔，轴向保留通路。
function windowed(radius: number, half: number, gap: number, fill: string): Node[] {
  const arcStart = Math.asin(gap / radius)
  const edge = (x: number) =>
    Array.from({ length: 42 }, (_, i): Point => {
      const a = arcStart + ((tau - 2 * arcStart) * i) / 41
      return [x, radius * Math.cos(a), radius * Math.sin(a)]
    })
  const f: Frame = (x, z, t) => [x, Math.sqrt(radius * radius - z * z) + t, z]
  const cover: UV[] = [
    [-half, -gap],
    [half, -gap],
    [half, gap],
    [-half, gap],
  ]
  const hole = circle(7.4, 0, 0, 26)
  return [
    skin("barrel", fill, [edge(-half), edge(half)], false),
    plate("cover", fill, f, 0, cover, [hole]),
    trace("edge", "chrome", f, hole, 0.3),
    trace("oil-line", "carbon", f, hole, -1.1),
  ]
}

function gallery(): Node[] {
  const parts: Node[] = [
    ...windowed(9, 13, 8, "iron"),
    wall("port", "graphite", (x, z, y) => [x, y, z], circle(7.4, 0, 0, 26), 6, 23),
    { kind: "box", id: "walk", fill: "pewter", size: [424, 1, 9], center: [0, -5.5, 0.5] },
    { kind: "box", id: "guide", fill: "emerald", size: [424, 1, 1], center: [0, -5.5, 0.5] },
  ]
  for (const s of [-1, 1]) {
    parts.push(
      lathe(
        "feed-" + s,
        "graphite",
        xAxis,
        [
          [9, 13 * s],
          [9, 211 * s],
        ],
        22,
      ),
      path("lip-" + s, "silver", [
        [-211, -5.5, 4 * s],
        [211, -5.5, 4 * s],
      ]),
    )
  }
  for (let i = -10; i <= 10; i++)
    parts.push(
      { kind: "box", id: "tick-" + i, fill: "mint", center: [i * 20, -5.5, 0.5], size: [3, 1, 1] },
      { kind: "box", id: "lamp-" + i, fill: "beacon", center: [i * 20, -5.5, 4.5], size: [2, 1, 1] },
      { kind: "box", id: "lamp-b-" + i, fill: "beacon", center: [i * 20 + 6, -5.5, -3.5], size: [2, 1, 1] },
      trace("baffle-" + i, "oxide", xAxis, circle(9, 0, 0, 22), 20 * i + 10),
    )
  parts.push({ id: "station", name: "八缸相位刻度", kind: "group", children: instruments() })
  return parts
}

function journal(a: number, b: number, y = 0, z = 0, r = 24.5): Node[] {
  const f = move(xAxis, y, z)
  const p = { y, z }
  const loop = circle(r, 0, 0, 36)
  const body: Node[] =
    a < 0 && b > 0
      ? windowed(r, b, 10, "spindle")
      : [
          {
            ...lathe("barrel", "spindle", f, [
              [r, a],
              [r, b],
            ]),
            params: p,
          },
        ]
  for (const [i, start] of [a, b].entries()) {
    const s = i === 0 ? 1 : -1
    body.push(
      lathe("undercut-" + i, "carbon", f, [
        [r + 2.4, start],
        [r + 2.4, start + 3.6 * s],
        [r, start + 4 * s],
      ]),
      trace("groove-" + i, "ink", f, loop, start + 5 * s),
      trace("glint-" + i, "nickel", f, loop, start + 6 * s),
    )
  }
  return body
}

function web(centre: number, phase: number): Node[] {
  const c = Math.cos(phase),
    s = Math.sin(phase)
  const f: Frame = (a, b, x) => [x, a * c - b * s, a * s + b * c]
  const rim: UV[] = [
    [-65, -10],
    [-62, -23],
    [-56, -34],
    [-47, -43],
    [-36, -49],
    [-23, -45],
    [-9, -32],
    [18, -28],
    [28, -26],
    [39, -20],
    [45, -10],
    [46, 0],
    [45, 10],
    [39, 20],
    [28, 26],
    [18, 28],
    [-9, 32],
    [-23, 45],
    [-36, 49],
    [-47, 43],
    [-56, 34],
    [-62, 23],
    [-65, 10],
  ]
  const inner: UV[] = rim.map(([a, b]) => [a * 0.958, b * 0.958])
  const balance = [-1, 1].map((q) => circle(7.4, -41, q * 18, 20))
  const gallery = circle(9, 0, 0, 20)
  const parts: Node[] = [
    { ...wall("turn", "spindle", f, rim, centre - 6.6, centre + 6.6), params: { bias: -2.15 } },
  ]
  for (const q of [-1, 1]) {
    const t = centre + q * 8.4
    parts.push(
      skin("chamfer-" + q, q < 0 ? "nickel" : "honed", [points(f, rim, centre + q * 6.6), points(f, inner, t)]),
      plate("face-" + q, "weight", f, t, inner, [gallery, ...balance]),
      trace("seam-" + q, "carbon", f, inner, t),
      trace("cut-" + q, q > 0 ? "silver" : "chrome", f, rim, centre + q * 6.7),
    )
    for (const [i, hole] of balance.entries()) {
      parts.push(trace("bore-edge-" + q + "-" + i, "satin", f, hole, t))
    }
  }
  for (const [i, hole] of balance.entries()) {
    parts.push(wall("bore-" + i, "soot", f, hole, centre - 8.4, centre + 8.4))
  }
  return parts
}

function crank(centre: number, phase: number): Node[] {
  const y = Math.cos(phase) * 15,
    z = Math.sin(phase) * 15
  const f = move(xAxis, y, z)
  return [
    { id: "pin", kind: "group", name: "曲柄销", children: journal(centre - 15, centre + 15, y, z, 25) },
    { id: "left", kind: "group", name: "左曲柄臂", children: web(centre - 23, phase) },
    { id: "right", kind: "group", name: "右曲柄臂", children: web(centre + 23, phase) },
    trace("oil", "graphite", f, circle(25), centre),
    trace("pin-light", "nickel", f, circle(24.8), centre - 1),
  ]
}

// 轴线本身保持笔直。沿径向稍稍放大投影，露出曲柄臂的侧面和倒角。
function foreshorten(items: Node[]): Node[] {
  const project = ([x, y, z]: Point): Point => {
    const influence = Math.max(0, Math.min(1, (Math.hypot(y, z) - 10) / 16))
    return [x * (1 + (y + 0.43 * z) * 0.0011 * influence), y, z]
  }
  return items.map((part) => {
    if (part.kind === "group") return { ...part, children: foreshorten(part.children) }
    if (part.kind === "line" || part.kind === "face") return { ...part, points: part.points.map(project) }
    return part
  })
}

export default defineBuilding({
  name: "十字曲轴",
  namespace: "axiom-v8-crankshaft",
  palette: alloy,
  params: { phase: 0 },
  fills: {
    ...turning,
    gauge,
    weight: {
      name: "配重铣面",
      preview: "graphite",
      apply({ local: [, y, z] }) {
        const r = Math.hypot(y, z)
        return shade(1.9 + Math.max(0, r - 45) / 7 + Math.sin(0.13 * r) * 0.45)
      },
    },
  },
  build({ params }) {
    const parts: Node[] = []
    for (const [i, centre] of [-132, -44, 44, 132].entries()) {
      const a = ((params.phase + [68, -22, 158, 248][i]) * Math.PI) / 180
      parts.push({ id: "throw-" + (i + 1), kind: "group", name: "曲拐 " + (i + 1), children: crank(centre, a) })
    }
    for (const [i, [a, b]] of [
      [-211, -163],
      [-101, -75],
      [-13, 13],
      [75, 101],
      [163, 211],
    ].entries()) {
      parts.push({ id: "main-" + i, kind: "group", name: "主轴颈", children: journal(a, b) })
    }
    for (const q of [-1, 1]) {
      parts.push(
        lathe("seal-" + q, "carbon", xAxis, [
          [24.5, 190 * q],
          [28.5, 194 * q],
          [28.5, 209 * q],
        ]),
        trace("seal-band-" + q, "silver", xAxis, circle(28.8), 197 * q),
        lathe("flange-" + q, "satin", xAxis, [
          [28.5, 209 * q],
          [28, 211 * q],
          [9, 211 * q],
        ]),
        trace("hub-" + q, "chrome", xAxis, circle(10), 211.3 * q),
      )
    }
    return [
      {
        id: "drill",
        name: "打通轴心",
        kind: "cylinder",
        radius: 9.4,
        height: 424,
        center: [0, 0, 0],
        transform: { rotate: [0, 0, 90] },
        fill: "air",
      },
      ...grouped(foreshorten(parts), 1.08),
      ...grouped([{ id: "gallery", name: "轴心主油孔", kind: "group", children: gallery() }]),
    ]
  },
  cameras: [
    { id: "shaft", name: "曲轴", target: [0, 0, 0], eye: [86, 540, 341], ortho: 205, fov: 40, rect: [0, 0, 1, 1] },
    {
      id: "phase",
      name: "油道刻度",
      target: [30.5, -0.5, -7.5],
      eye: [30.5, -0.5, 5.5],
      fov: 76,
      rect: [0, 0, 1, 1],
    },
    { id: "gallery", name: "油道内", target: [140, 0, 0], eye: [-193, -2, 0], fov: 62, rect: [0, 0, 1, 1] },
  ],
})
