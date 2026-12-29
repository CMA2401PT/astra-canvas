import { defineBuilding, type Node } from "astra-canvas"
import { firstDial, gauge, instruments, pitch } from "./instruments.ts"
import {
  exitStation,
  galleryFloor,
  mainRadius,
  mainStations,
  mainWidth,
  oilRadius as bore,
  webWidth,
} from "./layout.ts"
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
  zAxis,
  type Frame,
  type UV,
} from "../machine.ts"

const throwRadius = 26.5
const pinRadius = 13.5
const rear = -3
const driveEnd = 198

// 轴孔贯通法兰、五道主轴颈与八片曲柄臂，偏心销的内缘在孔壁外三格半。
// 花键之后的管口按世界 Z 平面斜切，踏面到这里恰好接平。
function gallery(): Node[] {
  const rim = circle(bore)
  const end = exitStation(galleryFloor)
  const middle = (end + rear) / 2
  const length = end - rear
  const parts: Node[] = [
    skin("barrel", "carbon", [points(zAxis, rim, rear), rim.map(([x, y]) => zAxis(x, y, exitStation(y)))]),
    { kind: "box", id: "walk", fill: "pewter", size: [10, 1, length], center: [0, galleryFloor, middle] },
    { kind: "box", id: "guide", fill: "emerald", size: [1, 1, length], center: [0.5, galleryFloor, middle] },
    { id: "station", name: "八缸相位刻度", kind: "group", children: instruments() },
  ]
  for (const s of [-1, 1]) {
    parts.push({
      kind: "box",
      id: "lip-" + s,
      fill: "silver",
      center: [s * 4.5, galleryFloor, middle],
      size: [1, 1, length],
    })
  }
  for (let i = 0; i < 8; i++) {
    const t = firstDial + pitch * i
    parts.push(
      { kind: "box", id: "tick-" + i, fill: "mint", center: [0.5, galleryFloor, t], size: [1, 1, 4] },
      { kind: "box", id: "lamp-" + i, fill: "beacon", center: [4.5, galleryFloor, t - 4], size: [1, 1, 2] },
      { kind: "box", id: "lamp-b-" + i, fill: "beacon", center: [-4.5, galleryFloor, t + 4], size: [1, 1, 2] },
    )
  }
  return parts
}

// 两肩各车一道内凹退刀槽，亮边留在轴瓦跑合面一侧。
function journal(a: number, b: number, r: number, x = 0, y = 0): Node[] {
  const f = move(zAxis, x, y)
  const parts: Node[] = [
    {
      ...lathe("barrel", "mantle", f, [
        [r, a + 1.1],
        [r, b - 1.1],
      ]),
      params: { x, y, bias: 0.9 },
    },
  ]
  for (const [i, start] of [a, b].entries()) {
    const s = i === 0 ? 1 : -1
    parts.push(
      lathe("undercut-" + i, "graphite", f, [
        [r + 0.5, start],
        [r - 0.9, start + 0.45 * s],
        [r - 0.9, start + 0.8 * s],
      ]),
      lathe("glint-" + i, i === 0 ? "chrome" : "nickel", f, [
        [r - 0.9, start + 0.8 * s],
        [r, start + 1.1 * s],
      ]),
      trace("groove-" + i, "soot", f, circle(r + 0.45), start),
    )
  }
  return parts
}

// 截面 +a 指向曲柄销。销座是半圆，腰部内收，背面按主轴圆心展开 104° 的扇弧。
function web(f: Frame, centre: number): Node[] {
  const waist: UV[] = [
    [-25, -36],
    [-19, -26],
    [-12, -20],
    [-5, -18.5],
    [6, -16.5],
    [14, -15],
    [21, -16],
  ]
  const arc = (x: number, r: number, angle: number, span: number): UV[] =>
    Array.from({ length: 19 }, (_, i) => {
      const a = ((angle + (i * span) / 18) * Math.PI) / 180
      return [x + r * Math.cos(a), r * Math.sin(a)]
    })
  const rim: UV[] = [
    ...waist,
    ...arc(throwRadius, 16.5, -90, 180),
    ...waist.map(([a, b]): UV => [a, -b]).reverse(),
    ...arc(0, 48, 128, 104),
  ]
  const inner: UV[] = rim.map(([a, b]) => [a * 0.96, b * 0.96])
  const balance = [-1, 1].map((s) => circle(4.8, -33, s * 15, 20))
  const holes = [circle(bore), ...balance]
  const half = webWidth / 2
  const land = half - 0.75
  const parts: Node[] = [
    { ...wall("turn", "mantle", f, rim, centre - land, centre + land), params: { bias: -1.8 } },
  ]
  for (const q of [-1, 1]) {
    const t = centre + q * half
    const bevel = centre + q * land
    parts.push(
      skin("chamfer-" + q, q < 0 ? "nickel" : "honed", [points(f, rim, bevel), points(f, inner, t)]),
      plate("face-" + q, "weight", f, t, inner, holes),
      trace("seam-" + q, "carbon", f, inner, t),
      trace("cut-" + q, q > 0 ? "silver" : "chrome", f, rim, bevel),
      path("mill-" + q, "pewter", points(f, arc(0, 43, 135, 90), t)),
    )
    for (const [i, hole] of balance.entries()) {
      parts.push(trace("bore-edge-" + q + "-" + i, "satin", f, hole, t))
    }
  }
  for (const [i, hole] of balance.entries()) {
    parts.push(wall("bore-" + i, "soot", f, hole, centre - half, centre + half))
  }
  return parts
}

function crank(i: number, phase: number): Node[] {
  const c = Math.cos(phase)
  const s = Math.sin(phase)
  const f: Frame = (a, b, t) => [a * c - b * s, a * s + b * c, t]
  const a = mainStations[i] + mainWidth / 2 + webWidth
  const b = mainStations[i + 1] - mainWidth / 2 - webWidth
  const centre = (a + b) / 2
  const pin = move(f, throwRadius, 0)
  const drill: Frame = (u, v, h) => pin(Math.sqrt(pinRadius ** 2 - u * u) + h, u, centre + v)
  return [
    {
      id: "pin",
      kind: "group",
      name: "双连杆曲柄销",
      children: journal(a, b, pinRadius, throwRadius * c, throwRadius * s),
    },
    { id: "left", kind: "group", name: "后曲柄臂", children: web(f, a - webWidth / 2) },
    { id: "right", kind: "group", name: "前曲柄臂", children: web(f, b + webWidth / 2) },
    trace("oil", "carbon", pin, circle(pinRadius), centre),
    trace("pin-light", "nickel", pin, circle(pinRadius), centre - 1),
    plate("oil-port", "ink", drill, 0.2, circle(2.35, 0, 0, 16)),
    trace("oil-lip", "honed", drill, circle(2.5, 0, 0, 16), 0.35),
  ]
}

function flywheel(phase: number): Node[] {
  const t = mainStations[0] - mainWidth / 2
  const bolts = circle(21, 0, 0, 8, phase).map(([x, y]) => circle(2.8, x, y, 16))
  const face = circle(26.5, 0, 0, 56)
  const parts: Node[] = [
    lathe("flange--1", "mantle", zAxis, [
      [26.5, rear],
      [28, rear + 1.5],
      [28, t - 1.5],
      [26.5, t],
    ]),
    plate("rear-face", "satin", zAxis, rear, face, [circle(bore), ...bolts]),
    plate("shoulder", "oxide", zAxis, t, face, [circle(mainRadius), ...bolts]),
    trace("hub--1", "chrome", zAxis, circle(bore), rear),
    trace("seal--1", "ink", zAxis, circle(28), rear + 2.5),
    trace("seal-band--1", "silver", zAxis, face, t),
  ]
  for (const [i, hole] of bolts.entries()) {
    parts.push(
      wall("stud-" + i, "soot", zAxis, hole, rear, t),
      trace("stud-lip-" + i, "silver", zAxis, hole, rear),
    )
  }
  return parts
}

function drive(phase: number): Node[] {
  const start = mainStations[4] + mainWidth / 2
  const parts: Node[] = [
    lathe("flange-1", "mantle", zAxis, [
      [mainRadius, start],
      [16.5, start + 1],
      [16.5, start + 4],
      [12, start + 8],
      [12, driveEnd - 1],
      [11, driveEnd],
      [bore, driveEnd],
    ]),
    trace("seal-1", "carbon", zAxis, circle(16.5), start + 2),
    trace("seal-band-1", "silver", zAxis, circle(16.5), start + 4),
    trace("hub-1", "nickel", zAxis, circle(11), driveEnd),
  ]
  for (let i = 0; i < 14; i++) {
    const a = phase + (i * tau) / 14
    const rail = (r: number, t: number) => zAxis(r * Math.cos(a), r * Math.sin(a), t)
    parts.push(
      path(
        "spline-" + i,
        i % 2 ? "honed" : "nickel",
        [rail(12, start + 7), rail(13, start + 9), rail(13, driveEnd - 3), rail(12, driveEnd - 1)],
        1.25,
      ),
    )
  }
  return parts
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
      apply({ local: [x, y] }) {
        const r = Math.hypot(x, y)
        return shade(3.5 + Math.max(0, r - 34) / 4 + Math.sin(0.45 * r) * 0.65)
      },
    },
  },
  build({ params }) {
    const phase = ((36 + params.phase) * Math.PI) / 180
    const parts: Node[] = []
    for (const [i, angle] of [0, 90, 270, 180].entries()) {
      parts.push({
        id: "throw-" + (i + 1),
        kind: "group",
        name: "曲拐 " + (i + 1),
        children: crank(i, phase + (angle * Math.PI) / 180),
      })
    }
    for (const [i, t] of mainStations.entries()) {
      parts.push({
        id: "main-" + i,
        kind: "group",
        name: "主轴颈 " + (i + 1),
        children: journal(t - mainWidth / 2, t + mainWidth / 2, mainRadius),
      })
    }
    return grouped(
      [
        ...parts,
        ...flywheel(phase),
        ...drive(phase),
        { id: "gallery", name: "轴心主油孔", kind: "group", children: gallery() },
      ],
      1.06,
    )
  },
  cameras: [
    {
      id: "shaft",
      name: "十字曲轴",
      target: [0, 0, 95],
      eye: [435, 320, 224],
      ortho: 151,
      fitAspect: 1.68,
      fov: 40,
      rect: [0, 0, 1, 1],
    },
    {
      id: "phase",
      name: "油道刻度",
      target: [7.5, 0.5, firstDial],
      eye: [-5.25, 0.5, firstDial],
      fov: 69,
      rect: [0, 0, 1, 1],
    },
    { id: "gallery", name: "油道内", target: [0, 0, 180], eye: [0, -1.5, 0], fov: 67, rect: [0, 0, 1, 1] },
  ],
})
