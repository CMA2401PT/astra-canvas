import type { Fill, Leaf, Node, Point } from "astra-canvas"
import { curve, mix, sat, surface, xyz } from "../form.ts"
import { brushTip, etching, inkEdge, shade } from "./ink.ts"

// 每指沿指骨轴线放样。每节描述中心、指宽半径和掌背方向的半径。
type Bone = [number, number, number, number, number]
type Finger = {
  id: string
  name: string
  bones: Bone[]
  joints: number[]
  nail: [base: number, angle: number, arc: number]
  light: number
}

const fingers: Finger[] = [
  {
    id: "index",
    name: "食指",
    light: 0.05,
    joints: [1.08, 3.35, 5.85],
    nail: [6.19, 2.19, 0.43],
    bones: [
      [425, 270, 153, 6, 7],
      [426, 254, 162, 9.4, 10],
      [426.8, 237, 170, 8.6, 9.2],
      [427.1, 217, 179, 9.7, 10.2],
      [431.6, 208, 185, 9.5, 9.2],
      [437, 201, 191, 8.5, 9],
      [443, 195.8, 196, 8.9, 9.4],
      [453, 190.3, 201, 8.1, 8.3],
      [458.6, 185.5, 204.5, 5.7, 6],
      [461.6, 180.6, 206.5, 2.8, 3],
      [461.8, 177.8, 207.6, 0.46, 0.6],
    ],
  },
  {
    id: "middle",
    name: "中指",
    light: -2.55,
    joints: [1.1, 3.3, 5.6],
    nail: [6.32, 2.26, 0.48],
    bones: [
      [409, 278, 154, 7, 7],
      [410, 263, 169, 9.7, 10],
      [411.5, 247, 179, 8.6, 9],
      [413, 229, 189, 9.5, 10],
      [417.2, 222.9, 197, 9.7, 9.3],
      [424.5, 220.1, 202, 8.7, 9],
      [433.7, 218.8, 207, 9, 9.2],
      [445.4, 215.8, 210, 8, 8.4],
      [450.8, 212.5, 211, 5.3, 5.9],
      [454.2, 208.3, 212, 0.45, 0.6],
    ],
  },
  {
    id: "ring",
    name: "无名指",
    light: 0.15,
    joints: [1.1, 3.16, 7],
    nail: [7.71, 2.21, 0.51],
    bones: [
      [394, 291, 163, 6, 7],
      [394, 273, 174, 10, 10.1],
      [395, 259, 183, 9.3, 9.6],
      [396.7, 244, 194, 10.2, 10.2],
      [400.2, 237, 203, 9.6, 9.2],
      [404.6, 228.6, 213, 9.4, 9.1],
      [411.2, 224.2, 222, 9, 8.8],
      [422.9, 220, 229, 9.65, 9.7],
      [438.8, 220.6, 233, 8.5, 8.5],
      [446, 219.7, 234, 7.2, 7.5],
      [451.3, 217.3, 234.3, 4.6, 5.1],
      [454.1, 214.9, 234, 0.5, 0.6],
    ],
  },
  {
    id: "little",
    name: "小指",
    light: -0.12,
    joints: [1.1, 3.06, 5.05],
    nail: [6.47, 2.17, 0.42],
    bones: [
      [386, 302, 160, 7, 6],
      [376.7, 289, 169, 9, 9],
      [370, 277, 177, 7.6, 8.1],
      [365.5, 269, 182, 8, 8.4],
      [365.6, 258, 189, 7.4, 7.7],
      [366.4, 248.7, 196, 7.5, 8],
      [369.7, 240.6, 203, 7.3, 7.7],
      [371, 232.4, 209, 6.5, 6.6],
      [370.3, 225.1, 213, 4.4, 5],
      [369.5, 220.7, 214, 0.58, 0.63],
    ],
  },
  {
    id: "thumb",
    name: "拇指",
    light: 0.4,
    joints: [1.86, 4.82],
    nail: [6, 0.7, 0.28],
    bones: [
      [447, 322, 163, 9, 9],
      [459, 306, 170, 14.6, 13.8],
      [469, 293.3, 181, 12.1, 12.2],
      [473.1, 282.5, 190, 10.5, 10.9],
      [478.4, 270.1, 196, 10.4, 10.8],
      [482.7, 260.2, 201, 10.9, 11.7],
      [488, 248.9, 209, 10.1, 10.4],
      [495.6, 237.7, 217, 8.7, 9.6],
      [499.6, 232, 221, 5.8, 6.6],
      [501.7, 229, 222, 0.58, 0.61],
    ],
  },
]

function frame(bones: Bone[], at: number) {
  const [u, v, h, w, d] = curve(bones, at)
  const a = curve(bones, Math.max(0, at - 0.23)),
    b = curve(bones, Math.min(bones.length - 1, at + 0.23))
  const dx = b[0] - a[0],
    dz = b[1] - a[1],
    dy = b[2] - a[2]
  const span = Math.hypot(dx, dz),
    length = Math.hypot(span, dy)
  const left = -dz / span,
    down = dx / span,
    tilt = dy / length,
    rise = span / length
  return {
    u,
    v,
    h,
    left,
    down,
    w,
    d,
    point(angle: number, offset = 0) {
      const across = Math.cos(angle) * (w + offset),
        out = Math.sin(angle) * (d + offset)
      return xyz(u + left * across - down * tilt * out, v + down * across + left * tilt * out, h + rise * out)
    },
  }
}

type Face = Extract<Leaf, { kind: "face" }>

// 从网格正反面交界取轮廓线。这样转动、弯曲和变细处仍沿指面勾边。
function contour(mesh: Face) {
  const edges = new Map<number, [Point, Point]>()
  for (const [x, y, z] of mesh.triangles!) {
    const [a, b, c] = [mesh.points[x], mesh.points[y], mesh.points[z]]
    if ((b[0] - a[0]) * (c[2] - a[2]) <= (b[2] - a[2]) * (c[0] - a[0])) continue
    for (const [i, j] of [
      [x, y],
      [y, z],
      [z, x],
    ]) {
      const key = Math.min(i, j) * mesh.points.length + Math.max(i, j)
      if (!edges.delete(key)) edges.set(key, [mesh.points[i], mesh.points[j]])
    }
  }
  return etching(
    [...edges.values()].map(([a, b]) => ["india", [a[0] + 418, a[2] + 350, 0.94], [b[0] + 418, b[2] + 350, 0.94]]),
  )
}

function nail({ id, name, bones, nail: [base, angle, arc] }: Finger): Node[] {
  const end = bones.length - 1.13
  const position = (s: number, f: number, extra = 0): Point => {
    const side = 2 * f - 1
    const at = mix(base + side ** 2 * 0.34, end - side ** 2 * 0.14, s)
    const lift = 0.69 + 0.51 * (1 - side * side) + extra
    return frame(bones, at).point(angle + side * arc * (1 - 0.14 * s), lift)
  }
  const path: Point[] = []
  for (let i = 0; i <= 10; ++i) path.push(position(1 - i / 10, 0, 0.19))
  for (let i = 1; i <= 10; ++i) path.push(position(0, i / 10, 0.19))
  for (let i = 1; i <= 10; ++i) path.push(position(i / 10, 1, 0.19))
  return [
    surface(id + "-nail", name + "·指甲", "shine", 9, 6, position),
    { id: id + "-cuticle", name: name + "·甲缘", kind: "line", points: path, fill: "plum" },
  ]
}

// 指腹屈曲时关节纹略向掌心弯，靠近拇指一侧的线收得更细。
const folds: Record<string, ReturnType<typeof etching>> = {
  little: etching([
    ["graphite", [359, 270, 0.2], [363, 273, 0.61], [369, 272, 0.64], [373, 267, 0.16]],
    ["steel", [360, 249, 0.18], [364, 253, 0.64], [369, 253, 0.57], [374, 248, 0.2]],
  ]),
  ring: etching([
    ["graphite", [387, 245, 0.22], [394, 249, 0.63], [400, 248, 0.7], [405, 243, 0.18]],
    ["steel", [398, 229, 0.17], [402, 233, 0.55], [407, 235, 0.64], [414, 232, 0.12]],
    ["dusk", [417, 223, 0.17], [423, 227, 0.51], [428, 227, 0.1]],
  ]),
  index: etching([["steel", [433, 195, 0.16], [438, 201, 0.72], [443, 201, 0.22]]]),
  thumb: etching([
    ["steel", [473, 258, 0.16], [478, 266, 0.61], [484, 269, 0.75], [491, 266, 0.19]],
    ["steel", [462, 282, 0.21], [464, 289, 0.56], [472, 295, 0.68], [476, 297, 0.14]],
  ]),
}

function sculpt(finger: Finger) {
  const { id, name, bones, joints, light } = finger
  const steps = 4 * (bones.length - 1),
    sides = 20
  const frames = Array.from({ length: steps + 1 }, (_, i) => frame(bones, i / 4))
  const mesh = surface(
    id + "-skin",
    name + "·指节",
    id + "Tone",
    steps,
    sides,
    (s, t) => frames[Math.round(s * steps)].point(2 * Math.PI * t),
    true,
  )
  for (const row of [0, steps]) {
    const start = row * sides
    for (let i = 1; i < sides - 1; i++) mesh.triangles!.push([start, start + i, start + i + 1])
  }
  const outline = contour(mesh),
    frontEdge = brushTip(mesh)
  const segments = frames.slice(1).map((b, i) => {
    const a = frames[i],
      x = b.u - a.u,
      y = b.v - a.v,
      z = b.h - a.h
    return { i, a, x, y, z, l2: x * x + y * y + z * z }
  })
  const fill: Fill = {
    name: name + "·明暗与指纹",
    preview: id === "middle" ? "dove" : "pearl",
    apply({ local: [x, h, z], distance: gapToSkin }) {
      const depth = frontEdge(x, h, z)
      if (gapToSkin > 0.566 && depth > 1.02) return
      const u = x + 418,
        v = z + 350
      let best = Infinity,
        at = 0,
        side = 0,
        front = 0
      for (const e of segments) {
        const dx = u - e.a.u,
          dy = v - e.a.v,
          dz = h - e.a.h
        const t = sat((dx * e.x + dy * e.y + dz * e.z) / e.l2)
        const distance = (dx - e.x * t) ** 2 + (dy - e.y * t) ** 2 + (dz - e.z * t) ** 2
        if (distance >= best) continue
        best = distance
        at = (e.i + t) / 4
        side = sat(0.5 + (0.5 * (dx * e.a.left + dy * e.a.down)) / e.a.w) * 2 - 1
        front = sat(0.5 + (0.5 * (dz - t * e.z)) / e.a.d) * 2 - 1
      }
      const thumb = id === "thumb"
      const root = joints[0],
        tip = joints[joints.length - 1]
      if (at > root - 0.43 || (thumb && u > 471) || (id === "little" && u < 375)) {
        const edge = inkEdge(depth)
        if (edge && outline(u, v)) return thumb && u < 469 && v > 285 ? "steel" : edge
      }
      if (front < -0.3) {
        const knuckle = joints.some((joint) => Math.abs(at - joint + side ** 2 * 0.13) < 0.065)
        if (knuckle && Math.abs(side) < 0.72) return "steel"
        return shade(5.17 + light * 0.42 - 1.88 * front + 0.6 * side, u, v, 0.78)
      }
      const linework = folds[id]?.(u, v)
      if (linework) return linework
      for (const joint of joints) {
        if ((joint !== root || thumb) && folds[id]) continue
        const shift = (side * side - 0.6) * 0.2 + side * (thumb ? -0.1 : 0.05)
        const gap = Math.abs(at - joint - shift)
        if (front > 0.08 && gap < 0.057) return joint === root && !thumb ? "plum" : "steel"
        if (front > 0.36 && gap < 0.115 && at > joint) return "dove"
      }
      const end = sat((at - (tip - 1.8)) / 2.35)
      const broad = Math.max(-1, Math.min(1, 0.45 - side * 1.52))
      const line = side < -0.64 && side > -0.94 ? 2.06 : 0
      const glow = thumb ? 1.6 * sat((at - 2.3) / 3) : 0
      const level = 4.38 + light + 1.98 * front + 1.57 * end + broad * 1.09 + line + glow + (at < root ? 1.12 : 0)
      return shade(level, u, v, id === "middle" ? 1.26 : 0.74)
    },
  }
  return { mesh, fill, nails: nail(finger) }
}

export const digits = fingers.map(sculpt)
export const digitTones = Object.fromEntries(digits.map(({ mesh, fill }) => [mesh.fill!, fill]))
