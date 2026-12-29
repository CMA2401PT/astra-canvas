import { defineBuilding, type Node } from "astra-canvas"
import { firstDial, gauge, instruments, pitch } from "./instruments.ts"
import {
  basePhase,
  boreRadius,
  counterweightRadius,
  driveEnd,
  galleryFloor,
  galleryLength,
  galleryPoint,
  galleryPose,
  mainRadius,
  mainStations,
  mainWidth,
  oilRadius,
  pinRadius,
  rear,
  scale,
  shaftFrame,
  shaftLocal,
  throwRadius,
  tread,
  webWidth,
} from "./layout.ts"
import { alloy, gaussian, polished, shade } from "../alloy.ts"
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

// 走道与仪表沿轴使用世界尺寸。只有外层锻件随透视收缩，孔壁和各片钻口同径。
function gallery(): Node[] {
  const length = galleryLength
  const middle = length / 2
  const parts: Node[] = [
    wall("barrel", "carbon", zAxis, circle(oilRadius), 0, length),
    {
      kind: "box",
      id: "walk",
      fill: "pewter",
      size: [10, 2, length],
      center: [0, galleryFloor - 1 + tread / 2, middle],
    },
    { kind: "box", id: "guide", fill: "emerald", size: [1, tread, length], center: [0.5, galleryFloor, middle] },
    { id: "station", name: "八缸相位刻度", kind: "group", children: instruments() },
  ]
  for (const s of [-1, 1]) {
    parts.push({
      kind: "box",
      id: "lip-" + s,
      fill: "silver",
      center: [s * 4.5, galleryFloor, middle],
      size: [1, tread, length],
    })
  }
  for (let i = 0; i < 8; i++) {
    const t = firstDial + pitch * i
    parts.push(
      { kind: "box", id: "tick-" + i, fill: "mint", center: [0.5, galleryFloor, t], size: [1, tread, 4] },
      { kind: "box", id: "lamp-" + i, fill: "beacon", center: [4.5, galleryFloor, t - 4], size: [1, tread, 2] },
      {
        kind: "box",
        id: "lamp-b-" + i,
        fill: "beacon",
        center: [-4.5, galleryFloor, t + 4],
        size: [1, tread, 2],
      },
    )
  }
  return parts
}

// 两肩各车一道内凹退刀槽，亮边留在轴瓦跑合面一侧。
function journal(a: number, b: number, r: number, x = 0, y = 0): Node[] {
  const f = move(shaftFrame, x, y)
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

// +a 指向销心，扇弧从背向曲柄销的射线向两翼量角。臂根和锤头共用肩线。
const polar = (r: number, deg: number): UV => {
  const angle = (deg * Math.PI) / 180
  return [-r * Math.cos(angle), r * Math.sin(angle)]
}
const arc = (r: number, halfAngle: number): UV[] =>
  Array.from({ length: 37 }, (_, i) => polar(r, halfAngle * (1 - i / 18)))

function neck(bevel: number): UV[] {
  const waist: UV[] = [
    polar(29, -72 + 2 * bevel),
    [-5, -24 + bevel],
    [3, -21 + bevel],
    [12, -18.5 + bevel],
    [21, -19 + bevel],
  ]
  const cap: UV[] = Array.from({ length: 25 }, (_, i) => {
    const a = Math.PI * (i / 24 - 0.5)
    const r = pinRadius + 4 - bevel
    return [throwRadius + r * Math.cos(a), r * Math.sin(a)]
  })
  return [...waist, ...cap, ...waist.map(([x, y]): UV => [x, -y]).reverse()]
}

function bell(radius: number, bevel: number): UV[] {
  const angle = 72 - 2 * bevel
  const edge: UV[] = [
    polar(32, angle),
    polar(radius - 4, angle),
    polar(radius - 1.5 - bevel, 71 - 1.5 * bevel),
  ]
  return [...edge, ...arc(radius - bevel, 68), ...edge.map(([x, y]): UV => [x, -y]).reverse()]
}

// 两条扇形凹槽保留中央锻筋，槽底与口沿同拓扑，沿深度收坡。
function pocket(radius: number, side: number, inset: number): UV[] {
  const inner = 35 + inset
  const outer = radius - 6 - inset
  const lo = 4 + inset * 1.5
  const hi = 33 - inset * 1.5
  const sweep = (r: number) =>
    Array.from({ length: 9 }, (_, i) => polar(r, side * (lo + 4 + ((hi - lo - 8) * i) / 8)))
  return [
    polar(inner + 3, side * lo),
    ...sweep(inner),
    polar(inner + 3, side * hi),
    polar(outer - 3, side * hi),
    ...sweep(outer).reverse(),
    polar(outer - 3, side * lo),
  ]
}

function web(f: Frame, centre: number, radius: number, towardPin: number): Node[] {
  const half = webWidth / 2
  // 轴瓦侧外鼓一格，双连杆销侧三格。两侧各留一格车削倒角，外圆净亮带宽十二格。
  const face = (q: number) => centre + q * (half + (q === towardPin ? 3 : 1))
  const arm = neck(0)
  const cheek = neck(1)
  const rim = bell(radius, 0)
  const lip = bell(radius, 1)
  const shoulder = arc(29, 70)
  const step = arc(32, 70)
  const balance = [-1, 1].map((s) => polar(radius - 13.5, s * 46))
  const holes = balance.map(([x, y]) => circle(6, x, y, 28))
  const mouths = balance.map(([x, y]) => circle(7.25, x, y, 28))
  const slots = [-1, 1].map((s) => pocket(radius, s, 0))
  const parts: Node[] = [
    {
      ...skin(
        "forging",
        "mantle",
        [points(f, arm, centre - half + 1), points(f, arm, centre + half - 1)],
        false,
      ),
      params: { bias: -1.2 },
    },
    {
      ...skin("turn", "turnedRim", [points(f, rim, face(-1) + 1), points(f, rim, face(1) - 1)], false),
      params: { centre: centre + towardPin, radius },
    },
  ]
  for (const q of [-1, 1]) {
    const t = centre + q * half
    const end = face(q)
    const land = end - q
    parts.push(
      skin("chamfer-" + q, q < 0 ? "nickel" : "honed", [points(f, arm, t - q), points(f, cheek, t)], false),
      plate("face-" + q, "weight", f, t, [...cheek, ...shoulder.slice(1, -1)], [circle(boreRadius(t))]),
      skin("shoulder-" + q, "oxide", [points(f, shoulder, t), points(f, step, end)], false),
      path("seam-" + q, "carbon", points(f, shoulder, t)),
      path("step-" + q, "nickel", points(f, step, end)),
      plate("bob-" + q, "weight", f, end, [...lip, ...step.slice(1, -1).reverse()], [...mouths, ...slots]),
      skin("bevel-" + q, q < 0 ? "silver" : "nickel", [points(f, rim, land), points(f, lip, end)], false),
      path("arris-" + q, "nickel", points(f, lip, end), 0.8 * scale(end)),
      path("cut-" + q, "chrome", points(f, rim, land)),
      path("mill-" + q, "silver", points(f, arc(radius - 3.5, 67), end)),
      path("tool-" + q, q > 0 ? "pewter" : "honed", points(f, arc(radius, 68), land - q * 1.6)),
    )
    for (const [i, hole] of holes.entries()) {
      const key = q + "-" + i
      const base = pocket(radius, i ? 1 : -1, 1.5)
      parts.push(
        skin("countersink-" + key, "pewter", [points(f, mouths[i], end), points(f, hole, land)]),
        trace("bore-edge-" + key, "silver", f, mouths[i], end),
        skin("slot-" + key, "carbon", [points(f, slots[i], end), points(f, base, end - 2.5 * q)]),
        plate("well-" + key, "graphite", f, end - 2.5 * q, base),
        trace("ridge-" + key, "honed", f, slots[i], end),
      )
    }
  }
  for (const [i, hole] of holes.entries()) {
    parts.push(wall("bore-" + i, "soot", f, hole, face(-1) + 1, face(1) - 1))
  }
  // 补齐两翼侧面从臂根过渡到鼓腹的短斜面和倒角。
  for (const i of [0, 1]) {
    const flank = (q: number, bevel: number) => {
      const a = (bevel ? cheek : arm).at(i ? -1 : 0)!
      const b = (bevel ? lip : rim).at(i ? 0 : -1)!
      return [f(...a, centre + q * (half - 1 + bevel)), f(...b, face(q) - q * (1 - bevel))]
    }
    parts.push(skin("flank-" + i, "honed", [flank(-1, 1), flank(-1, 0), flank(1, 0), flank(1, 1)], false))
  }
  return parts
}

function crank(i: number, phase: number): Node[] {
  const c = Math.cos(phase)
  const s = Math.sin(phase)
  const f: Frame = (a, b, t) => shaftFrame(a * c - b * s, a * s + b * c, t)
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
    {
      id: "left",
      kind: "group",
      name: "后曲柄臂",
      children: web(f, a - webWidth / 2, counterweightRadius, 1),
    },
    {
      id: "right",
      kind: "group",
      name: "前曲柄臂",
      children: web(f, b + webWidth / 2, counterweightRadius, -1),
    },
    trace("oil", "carbon", pin, circle(pinRadius), centre),
    trace("pin-light", "nickel", pin, circle(pinRadius), centre - 1),
    plate("oil-port", "ink", drill, 0.2, circle(2.35, 0, 0, 16)),
    trace("oil-lip", "honed", drill, circle(2.5, 0, 0, 16), 0.35),
  ]
}

function flywheel(phase: number): Node[] {
  const t = mainStations[0] - mainWidth / 2
  const bolts = circle(23, 0, 0, 8, phase).map(([x, y]) => circle(3, x, y, 16))
  const face = circle(29, 0, 0, 56)
  const parts: Node[] = [
    lathe("flange--1", "mantle", shaftFrame, [
      [29, rear],
      [30.5, rear + 1.5],
      [30.5, t - 1.5],
      [29, t],
    ]),
    plate("rear-face", "satin", shaftFrame, rear, face, [circle(boreRadius(rear)), ...bolts]),
    plate("shoulder", "oxide", shaftFrame, t, face, [circle(mainRadius), ...bolts]),
    trace("hub--1", "chrome", shaftFrame, circle(boreRadius(rear)), rear),
    trace("seal--1", "ink", shaftFrame, circle(30.5), rear + 2.5),
    trace("seal-band--1", "silver", shaftFrame, face, t),
  ]
  for (const [i, hole] of bolts.entries()) {
    parts.push(
      wall("stud-" + i, "soot", shaftFrame, hole, rear, t),
      trace("stud-lip-" + i, "silver", shaftFrame, hole, rear),
    )
  }
  return parts
}

function drive(phase: number): Node[] {
  const start = mainStations[4] + mainWidth / 2
  const parts: Node[] = [
    lathe("flange-1", "mantle", shaftFrame, [
      [mainRadius, start],
      [16.5, start + 1],
      [16.5, start + 4],
      [12, start + 8],
      [12, driveEnd - 1],
      [11, driveEnd],
      [boreRadius(driveEnd), driveEnd],
    ]),
    trace("seal-1", "carbon", shaftFrame, circle(16.5), start + 2),
    trace("seal-band-1", "silver", shaftFrame, circle(16.5), start + 4),
    trace("hub-1", "nickel", shaftFrame, circle(11), driveEnd),
  ]
  for (let i = 0; i < 14; i++) {
    const a = phase + (i * tau) / 14
    const rail = (r: number, t: number) => shaftFrame(r * Math.cos(a), r * Math.sin(a), t)
    parts.push(
      path(
        "spline-" + i,
        i % 2 ? "honed" : "nickel",
        [rail(12, start + 7), rail(13, start + 9), rail(13, driveEnd - 3), rail(12, driveEnd - 1)],
        1.25 * scale((start + driveEnd) / 2),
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
    mantle: {
      name: "轴颈反光",
      preview: "nickel",
      apply({ local, params: p }) {
        const [x, y] = shaftLocal(local)
        return polished(x - (p.x ?? 0), y - (p.y ?? 0), p.bias ?? 0)
      },
    },
    gauge,
    turnedRim: {
      name: "配重外圆精车",
      preview: "silver",
      apply({ local, params: { centre, radius } }) {
        const [x, y, z] = shaftLocal(local)
        const u = x / radius
        const depth = z - centre
        if (Math.hypot(x, y) < radius - 1.5) return shade(5.5 + 2 * u + Math.cos(depth / 2))
        return shade(
          8.7 +
            3.2 * gaussian((u + 0.37) / 0.24) +
            2.6 * gaussian((u - 0.71) / 0.11) -
            3.1 * gaussian((u - 0.34) / 0.18) -
            2.7 * u * u +
            0.65 * Math.cos(2.5 * depth) +
            (0.6 * y) / radius,
        )
      },
    },
    weight: {
      name: "配重铣面",
      preview: "graphite",
      apply({ local }) {
        const [x, y] = shaftLocal(local)
        const r = Math.hypot(x, y)
        return shade(4.5 + Math.max(0, r - 30) / 10 + Math.sin(0.45 * r) * 0.65)
      },
    },
  },
  build({ params }) {
    const phase = ((basePhase + params.phase) * Math.PI) / 180
    const throws: Node[] = []
    for (const [i, angle] of [0, 90, 270, 180].entries()) {
      throws.push({
        id: "throw-" + (i + 1),
        kind: "group",
        name: "曲拐 " + (i + 1),
        children: crank(i, phase + (angle * Math.PI) / 180),
      })
    }
    const journals: Node[] = []
    for (const [i, t] of mainStations.entries()) {
      journals.push({
        id: "main-" + i,
        kind: "group",
        name: "主轴颈 " + (i + 1),
        children: journal(t - mainWidth / 2, t + mainWidth / 2, mainRadius),
      })
    }
    const shaft: Node[] = [
      ...journals,
      ...flywheel(phase),
      ...drive(phase),
      { id: "gallery", name: "轴心主油孔", kind: "group", transform: galleryPose, children: gallery() },
    ]
    // 斜倒角和钻孔壁用薄面逐格相交，避免远端收缩后产生孤立体素。
    return [...grouped(throws), ...grouped(shaft, 1.06)]
  },
  cameras: [
    {
      id: "shaft",
      name: "十字曲轴",
      target: shaftFrame(0, 0, 150),
      eye: [435, 355, 325],
      ortho: 216,
      fitAspect: 1.68,
      fov: 40,
      rect: [0, 0, 1, 1],
    },
    {
      id: "phase",
      name: "油道刻度",
      target: galleryPoint(7.5, 0.5, firstDial),
      eye: galleryPoint(-4.5, 0.5, firstDial),
      fov: 69,
      rect: [0, 0, 1, 1],
    },
    {
      id: "gallery",
      name: "油道内",
      target: shaftFrame(0, 0, driveEnd - 10),
      eye: shaftFrame(0, -1.5, rear + 6),
      fov: 67,
      rect: [0, 0, 1, 1],
    },
  ],
})
