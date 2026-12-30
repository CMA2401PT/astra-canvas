import { defineBuilding, loft, type Fill, type Leaf, type Node, type Point } from "astra-canvas"
import { gilding, oval, stroke, view } from "../style.ts"

// 两肩略高，垂边略向后飘。金线、花纹、盘扣与流苏共用这张披毯的曲面坐标。
const width = 20
const middle = -4.1
const centerX = (u: number, y: number) => u - 5 + y * 0.135
const top = (u: number) => 12.2 + 4.8 * (u / width) ** 2 + u * 0.105
const drop = (u: number) => -17.5 + 8.4 * (u / width) ** 2 + 0.129 * u
const depth = (u: number) => 19.55 + 0.52 * Math.cos(0.52 * u)
function face(u: number, y: number, rise = 0): Point {
  const v = Math.max(0, y - middle) / (top(u) - middle)
  return [centerX(u, y), y, depth(u) * Math.sqrt(Math.max(0, 1 - v * v)) + rise]
}
function spine(u: number, z: number): Point {
  const y = middle + (top(u) - middle) * Math.sqrt(1 - (z / depth(u)) ** 2)
  return [centerX(u, y), y, z]
}

function cloth(): Leaf {
  const rows = Array.from({ length: 41 }, (_, i) => {
    const u = i - width
    const hoop = (inside: number) =>
      Array.from({ length: 25 }, (_, j) => {
        const a = (Math.PI * j) / 24
        return [middle + (top(u) - middle - inside) * Math.sin(a), (depth(u) - inside) * Math.cos(a)] as const
      })
    return {
      y: u,
      profile: [
        [drop(u), depth(u)] as const,
        ...hoop(0),
        [drop(u), -depth(u)] as const,
        [drop(u) + 0.4, 2.7 - depth(u)] as const,
        ...hoop(2.7).reverse(),
        [drop(u) + 0.4, depth(u) - 2.7] as const,
      ],
    }
  })
  const mesh = loft(rows)
  mesh.points = mesh.points.map(([y, u, z]) => [centerX(u, y), y, -z])
  return { ...mesh, id: "velvet", name: "缂丝", fill: "weave" }
}

const weave: Fill = {
  name: "金线双滚边",
  preview: "red",
  apply({ local: [x, y, z] }) {
    const u = x + 5 - y * 0.135
    const du = width - Math.abs(u)
    const dv = (y - drop(u)) / Math.hypot(1, 0.042 * u + 0.129)
    const edge = Math.min(du, dv)
    if (edge < 1.15) return "wine"
    if (edge < 2.66) return Math.floor((Math.abs(z) + y + u) * 0.25) % 2 ? "gilt" : "amber"
    if (edge < 3.75) return "carmine"
    if (edge < 4.7 && Math.abs(Math.sin(u + z)) > 0.66) return "coral"
    const k = Math.sin(u * 0.35 - 0.5)
    return k < -0.91 || y < -9.2 ? "carmine" : k > 0.8 && y > 6 ? "scarlet" : "red"
  },
}

// 莲花的上三片、下四片和垂莲分层出锦面，转到背面也能看到花托。
function flower(): Node {
  const nodes: Node[] = [
    oval("bud", "gilt", face(0, 1.6, 0.2), [2.06, 3.9, 1.45], [-25, 0, 0]),
    oval("bud-core", "blaze", face(0, 1.4, 1.2), [0.96, 2.05, 0.82], [-24, 0, 0]),
    oval("stamen", "honey", face(0, -2.9, 0.63), [2.44, 2.31, 1.8]),
    oval("seed", "blaze", face(0, -2.8, 2.1), [1.46, 1.26, 0.82]),
    oval("cone", "gilt", face(0, -8, 0.4), [1.52, 2.19, 1.24]),
    oval("dew", "blaze", face(0, -8, 1.3), [0.78, 1.02, 0.86]),
  ]
  for (const k of [-1, 1]) {
    const embroider = (id: string, fill: string, pts: number[][], r: number) => {
      nodes.push(
        stroke(
          id + k,
          fill,
          pts.map(([x, y, d]) => face(k * x, y, d)),
          r,
          true,
        ),
      )
    }
    embroider(
      "up",
      "gilt",
      [
        [1.9, -1.4, 0],
        [4.8, 0.6, 0.25],
        [6.7, 3, 0.5],
      ],
      1.36,
    )
    embroider(
      "pollen",
      "blaze",
      [
        [4.3, 0.1, 1.2],
        [6, 2, 1.4],
      ],
      0.69,
    )
    embroider(
      "lower",
      "ore",
      [
        [2.2, -4.1, 0.31],
        [5, -3.4, 0.45],
        [8, -1.2, 0.2],
      ],
      1.44,
    )
    embroider(
      "rim",
      "blaze",
      [
        [3, -3.4, 1.4],
        [5, -3, 1.3],
        [7, -2, 1.28],
      ],
      0.85,
    )
    embroider(
      "calyx",
      "gilt",
      [
        [1, -6, 0],
        [3.7, -6.2, 0.5],
        [6, -5.8, 0.6],
      ],
      1.08,
    )
    embroider(
      "stem",
      "gilt",
      [
        [1, -9.4, 0],
        [6.8, -9.1, 0.2],
        [10.8, -6.8, 0.4],
        [13.6, -3.4, 0.48],
        [12.2, -1.6, 0.5],
        [11.1, -2.65, 0.74],
      ],
      0.74,
    )
    nodes.push(
      oval("drop" + k, "amber", face(k * 9, 2.4, 0.5), [1.04, 1.54, 1.12], [-18, 0, -k * 29]),
      oval("spark" + k, "blaze", face(k * 11.6, 5.4, 0.52), [0.98, 1.05, 1.1]),
      oval("leaf" + k, "gilt", face(k * 7.6, -9, 0.21), [1.98, 1.06, 1.34], [0, 0, k * 15]),
    )
  }
  return { id: "flower", name: "金线莲", kind: "group", children: nodes }
}

function fringe(id: string, u: number, length: number): Node {
  const anchor = face(u, drop(u) + 1.7, 0)
  const strands = [-1, 0, 1].map((k) =>
    stroke(
      "thread" + id + "-" + k,
      k === 1 ? "scarlet" : k === 0 ? "red" : "wine",
      [
        [-0.8, -length + 0.36, k * 0.16],
        [-1, -length - 2, 0],
        [-2.25 + k, -length - 5.6 + 0.4 * Math.abs(k), 0.65 + k * 0.4],
      ],
      k ? 0.89 : 1.13,
      true,
    ),
  )
  return {
    id: "fringe" + id,
    kind: "group",
    transform: { translate: anchor },
    children: [
      stroke(
        "cord" + id,
        "wine",
        [
          [0, 1, 0],
          [-0.5, -length + 1, 0.18],
        ],
        0.94,
      ),
      oval("link" + id, "gilt", [0, -1.5, 0], [1.63, 1.45, 1.41]),
      oval("heart" + id, "blaze", [-0.37, -3, 0.3], [0.93, 1.16, 1.06]),
      ...strands,
      oval("pom" + id, "red", [-0.8, 1 - length, 0], [1.76, 1.81, 1.48]),
      oval("clasp" + id, "amber", [-0.8, -length, 0.1], [1.46, 0.72, 1.66]),
    ],
  }
}

function trimmings(): Node[] {
  const nodes: Node[] = [flower()]
  for (let i = -2; i <= 2; ++i) nodes.push(fringe(String(i), i * 7.85, 6.5 - Math.abs(i) * 0.67))
  for (const k of [-1, 1]) {
    const u = k * 20
    const base = face(u, drop(u) + 4.7, -0.6)
    nodes.push(
      oval("loop" + k, "wine", base, [2.9, 3.26, 1.5]),
      oval("knot" + k, "scarlet", [base[0], base[1], base[2] + 0.64], [2.15, 2.35, 1.6]),
      oval("button" + k, "blaze", [base[0], base[1], base[2] + 1.25], [1, 1.33, 1.35]),
    )
  }
  return nodes
}

function roundel(): Node {
  const nodes: Node[] = [
    oval("center", "blaze", spine(0, 0), [2.7, 1.56, 2.7]),
    oval("heart", "gilt", [-3.3, 13.42, 0], [1.6, 0.66, 1.6]),
  ]
  for (let i = 0; i < 8; i++) {
    const a = (Math.PI * i) / 4
    const p = (r: number) => spine(r * Math.cos(a), r * Math.sin(a))
    nodes.push(
      stroke("ray" + i, i % 2 ? "amber" : "gilt", [p(3.9), p(7.5)], 1.36),
      oval("tip" + i, "blaze", p(7.6), [1.14, 1.24, 1.18]),
      stroke("outer-leaf" + i, "gilt", [p(9.4), p(11.4)], 0.8),
    )
  }
  return { id: "roundel", name: "八瓣团花", kind: "group", children: nodes }
}

export default defineBuilding({
  name: "锦绣 · 连年如意",
  namespace: "ram-ascendant-brocade",
  environment: "ink",
  palette: {
    ...gilding,
    wine: { name: "暗绛", color: "#63101d", texture: 0.2 },
    carmine: { name: "胭脂", color: "#aa0a21", pattern: "grain", texture: 0.25, glow: 0.1 },
    red: { name: "正红", color: "#d51724", pattern: "grain", texture: 0.36, glow: 0.18 },
    scarlet: { name: "猩红", color: "#ee3822", pattern: "grain", texture: 0.25, glow: 0.16 },
    coral: { name: "朱砂", color: "#fc631c", pattern: "grain", texture: 0.2, glow: 0.16 },
  },
  fills: { weave },
  build() {
    const aft = trimmings()
    return [
      cloth(),
      roundel(),
      stroke("piping", "gilt", [spine(19.2, -6), spine(19.2, 0), spine(19.2, 6)], 1.16, true),
      { id: "near", name: "右幅", kind: "group", children: aft },
      { id: "far", name: "左幅", kind: "group", transform: { scale: [1, 1, -1] }, children: fold(aft) },
    ]
  },
  cameras: [
    view("brocade", "披毯", [-5, 1, 95], [-5, -6, 0], 57),
    view("top", "上绣", [-4, 85, 7], [-5, 0, 0], 54),
    view("angle", "绦带", [56, 28, 90], [-6, -6, 0], 68),
  ],
})

// 两幅对绣，保留左右独立的编辑地址。
function fold(parts: Node[]): Node[] {
  return parts.map((p) =>
    p.kind === "group" ? { ...p, id: "far-" + p.id, children: fold(p.children) } : { ...p, id: "far-" + p.id },
  )
}
