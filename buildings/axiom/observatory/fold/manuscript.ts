import type { Fills, Node, Point } from "astra-canvas"
import { face, gem, part, sheet, stitch } from "./shape.ts"

// 封皮向读者一侧倾斜，纸页在靠书脊处下凹，中段隆起。
const cover = (x: number, z: number) => -20.05 - 0.245 * z + 0.105 * Math.abs(x)
const leaf = (x: number, z: number) => {
  const u = Math.max(0, Math.min(1, (Math.abs(x) - 0.55) / 23.95))
  const arch = Math.sin(Math.PI * u) ** 0.66
  return cover(x, z) + 1.6 + 2.06 * arch + 1.46 * u + 0.25 * Math.sin(z * 0.25) * u
}
const pen = (x: number, z: number, rise = 0): Point => [x, leaf(x, z) + rise, z]

// 左页是正方形的山折和谷折，右页是合拢前的菱形基底。
function drawing(x: number, z: number) {
  const u = Math.abs(x),
    i = Math.floor(u),
    j = Math.floor(z)
  if (i <= 1) return "shadow"
  if (j === -15 && i >= 4 && i < (x < 0 ? 21 : 11)) return "night"
  if (j === -13 && i >= 4 && i < (x < 0 ? 12 : 8)) return "jade"
  if (j === 14 && i === 12) return "ink"
  if (x < 0) {
    const a = u - 12.5,
      b = z + 1.5
    const p = Math.abs(a),
      q = Math.abs(b)
    if (j === 10 && i >= 5 && i <= 16 && i !== 10) return "ink"
    if (j === 12 && i >= 8 && i <= 16 && i !== 14) return "shadow"
    if (i >= 19 && i <= 21 && j >= 10 && j <= 12) return i === 20 && j === 11 ? "warm" : "emerald"
    if (p <= 9 && q <= 9) {
      if (p + q === 8) return "white"
      if (p + q < 8) {
        if (p + q < 1) return "shine"
        if (p === 0 || q === 0) return "shine"
        if (p === q && p < 4) return "foil"
        if (b < -p || (b > p && a < 0)) return "ink"
      }
      if (Math.abs(Math.hypot(a, b) - 9.1) < 0.48 && a * b < 0) return "glass"
      return "blueprint"
    }
  } else {
    const a = u - 11.5,
      b = z - 1.5
    const p = Math.abs(a)
    if (j === 13 && i >= 5 && i <= 21 && i !== 14) return "ink"
    if (j === 11 && i >= 15 && i <= 21) return "shadow"
    if (i >= 3 && i <= 21 && j >= -10 && j <= 9) {
      if (p === 0 && b > -9 && b <= 9) return b % 2 ? "shine" : "jade"
      if (p + Math.abs(b) * 0.65 <= 6.3) {
        if (p + Math.abs(b) * 0.65 > 5.25) return "white"
        if (Math.abs(p * 1.7 + b - 2.8) < 0.8) return "glass"
        if (a < 0 && b > 0) return "ink"
        if (p - b * 0.5 < 0.25 && b > 0) return "jade"
      }
      if (i === 20 && Math.abs(j) < 7 && j % 2 === 0) return "paper"
      return "blueprint"
    }
  }
  return u > 23.65 ? "paper" : "vellum"
}

export const folios: Fills = {
  drawing: {
    name: "折纸图谱",
    preview: "vellum",
    apply({ local: [x, , z] }) {
      return drawing(x, z)
    },
  },
  plate: {
    name: "青印折图",
    preview: "blueprint",
    apply({ local: [x, , z] }) {
      return drawing(x, z)
    },
  },
  silverRule: {
    name: "银色折线",
    preview: "white",
    apply({ local: [x, , z] }) {
      return drawing(x, z)
    },
  },
  blueRule: {
    name: "发光轴线",
    preview: "shine",
    apply({ local: [x, , z] }) {
      return drawing(x, z)
    },
  },
  edges: {
    name: "逐层书口",
    preview: "vellum",
    apply({ local: [x, y, z] }) {
      const d = leaf(x, z) - y
      return d < 0.9 ? "white" : d < 1.8 ? "shadow" : d < 3 ? "vellum" : "smoke"
    },
  },
}

function spread(side: number): Node {
  const key = side < 0 ? "left" : "right"
  const at = (x: number, z: number, h = 0): Point => [side * x, cover(x, z) + h, z]
  const x = (t: number) => side * (0.55 + t * 23.95)
  const page = (u: number, z: number, f: number): Point => [u, cover(u, z) + f * (leaf(u, z) - cover(u, z)), z]
  const children: Node[] = [
    face(key + "-leather", "night", at(0.5, -18.7), at(26.3, -18.7), at(26.3, 18.7), at(0.5, 18.7)),
    face(
      key + "-back",
      "spine",
      at(0.5, -18.7, -1.6),
      at(26.3, -18.7, -1.6),
      at(26.3, 18.7, -1.6),
      at(0.5, 18.7, -1.6),
    ),
    face(key + "-rim", "night", at(26.3, -18.7), at(26.3, 18.7), at(26.3, 18.7, -1.6), at(26.3, -18.7, -1.6)),
    stitch(key + "-outer", "jade", [at(26.3, -18.7, -0.8), at(26.3, 18.7, -0.8)]),
    stitch(key + "-endpaper", "emerald", [at(25.1, -17.6, 0.14), at(25.1, 17.6, 0.14)]),
    sheet(key + "-block", "edges", 14, 1, (s, t) => page(side * 24.35, 34.6 * s - 17.3, t)),
    sheet(key + "-folio", "drawing", 24, 14, (s, t) => pen(x(s), 34.6 * t - 17.3)),
    sheet(key + "-chart", "plate", 19, 12, (s, t) =>
      pen(side * (3.1 + s * 18.8), (side < 0 ? -10.9 : -9.9) + t * 18.8, 0.17),
    ),
    stitch(key + "-deckle", "white", [pen(side * 24.4, -17), pen(side * 24.4, 0.4, 0.1), pen(side * 24.4, 17)]),
    stitch(key + "-gutter", "foil", [pen(side * 0.7, -17.25), pen(side * 0.7, 17.25)]),
  ]
  // 随纸面弯曲的蓝图，银线和底版共用同一组刻度。
  const [cx, cz, r] = side < 0 ? [12.5, -1.5, 8] : [11.5, 1.5, 6]
  const draw = (a: number, b: number) => pen(side * (cx + a), cz + b, 0.33)
  const outline: Point[] = []
  for (let i = 0; i <= 32; i++) {
    const t = i / 8,
      x = 1 - Math.abs(2 - t),
      z = 1 - Math.abs(2 - ((t + 1) % 4))
    outline.push(draw(r * x, 8 * z))
  }
  children.push(
    stitch(key + "-plot", "silverRule", outline),
    stitch(key + "-ordinate", "blueRule", [draw(0, -8), draw(0, 8)]),
  )
  if (side < 0)
    children.push(
      stitch(
        key + "-abscissa",
        "blueRule",
        Array.from({ length: 17 }, (_, i) => draw(i - 8, 0)),
      ),
      stitch(key + "-bisector", "silverRule", [draw(-4, -4), draw(0, 0), draw(4, 4)]),
    )
  // 皮封背面也压出一副展开图，在环廊低处可沿银线读出折法。
  const low = (u: number, z: number) => at(u, z, -1.88)
  const diamond = [low(13, -10), low(22, 0), low(13, 10), low(4, 0)]
  children.push(
    stitch(key + "-jacket", "jade", [low(4, -14), low(22, -14), low(22, 14), low(4, 14), low(4, -14)]),
    face(key + "-emboss", "emerald", ...diamond),
    stitch(key + "-mark", "foil", [...diamond, diamond[0]]),
    stitch(key + "-spark", "shine", [low(13, -8), low(13, 7)]),
    stitch(key + "-wings", "glass", [low(5, 0), low(13, 5), low(21, 0)]),
    gem(key + "-lamp", "warm", low(13, 0.1), 1.17),
    ...diamond.map((point, i) => gem(key + "-pin-light-" + i, "warm", point, 0.91)),
    stitch(key + "-outer-light", "shine", [at(26.3, -1.6, -0.87), at(26.3, 1.6, -0.87)]),
  )
  for (const sign of [-1, 1]) {
    const id = key + (sign < 0 ? "-north" : "-south")
    const z = sign * 18.7,
      v = sign * 17.3
    const guard = (u: number, d: number, h: number) => at(u, z - d * sign, h)
    children.push(
      face(id + "-edge", "night", at(0.5, z), at(26.3, z), at(26.3, z, -1.6), at(0.5, z, -1.6)),
      sheet(id + "-leaves", "edges", 24, 1, (s, t) => page(x(s), v, t)),
      stitch(id + "-fine", "jade", [at(0.5, z, -0.72), at(26.25, z, -0.72)]),
      stitch(id + "-clasp", "foil", [guard(20, 0, 0.15), guard(26.25, 0, 0.15), guard(26.25, 5, 0.15)]),
      stitch(id + "-foot", "foil", [guard(21, 0, -1.53), guard(26.25, 0, -1.53), guard(26.25, 5, -1.53)]),
      face(id + "-triangle", "jade", guard(19.5, 0.1, -1.75), guard(26.3, 0.1, -1.75), guard(26.3, 6.9, -1.75)),
      stitch(id + "-chase", "shine", [
        guard(22.5, 0.07, -0.75),
        guard(26.22, 0.07, -0.75),
        guard(26.22, 3.6, -0.75),
      ]),
      gem(id + "-pin", "warm", guard(24.5, 1.75, -1.9), 0.77),
      stitch(id + "-leaflight", "warm", [pen(side * 7.5, v, 0.06), pen(side * 11.5, v, 0.04)]),
      stitch(id + "-line", "ink", [guard(6, 4, -1.8), guard(23, 4, -1.8)]),
      stitch(id + "-line-gilt", "jade", [guard(5, 2, -1.8), guard(24, 2, -1.8)]),
      stitch(id + "-line-light", "warm", [guard(6, 2, -1.8), guard(10, 2, -1.8)]),
      stitch(id + "-edge-light", "warm", [guard(22, 4, -1.8), guard(22, 6, -1.8)]),
      stitch(id + "-lip-light", "warm", [guard(26.29, 8, -0.7), guard(26.29, 11.7, -0.7)]),
      gem(id + "-foil-pin", "shine", pen(side * 22.6, sign * 14.8, 0.1), 0.81),
    )
  }
  return part(key, side < 0 ? "图稿" : "折法", children)
}

function hinge(): Node {
  const center = (z: number): Point => [0, cover(0, z) - 0.55, z]
  const children: Node[] = [
    stitch("binding", "spine", [center(-19), center(19)], 1.96),
    stitch("thread", "shine", [pen(0.1, -16.9, 0.1), pen(0.1, 17.1, 0.1)]),
    stitch("bookmark", "emerald", [pen(-1.4, -7), pen(-1.4, 17.3), [-2.7, -24.35, 20.1], [-4, -25.2, 23]], 0.86),
    face("ribbon", "jade", [-1, -22.47, 17.2], [-2.6, -22.47, 17.2], [-6, -25.9, 23.8], [-3, -25.3, 22.6]),
    stitch("ribbon-rim", "shine", [
      [-1.4, -22.53, 17.4],
      [-3.1, -25.3, 22.6],
    ]),
  ]
  for (const z of [-17.7, -9, 0, 9, 17.7]) {
    const key = "buckle-" + z
    children.push(
      stitch(key, "foil", [center(z - 0.4), center(z + 0.4)], 2.24),
      gem(key + "-jade", "shine", [0.5, cover(0, z) - 2.54, z], 0.82),
    )
  }
  return part("spine", "锁线装订", children)
}

function dogEars(): Node {
  const a = pen(12.6, -16.9),
    b = pen(24.4, -4.5)
  const c: Point = [18.6, -8.15, -11.7],
    d: Point = [13.1, -4.5, -6.8]
  const e = pen(-24.1, 9),
    f = pen(-15.3, 17.05),
    g: Point = [-17.3, -14.1, 10.4]
  return part("free", "纸角离页", [
    face("score-base", "vellum", a, b, c),
    face("score-in", "white", a, c, d),
    face("score-out", "smoke", c, b, d),
    stitch("score-fold", "shine", [b, c, d]),
    stitch("score-fine", "jade", [a, d]),
    face("corner-fold", "foil", e, f, g),
    stitch("corner-line", "white", [e, g, f]),
    stitch("corner-light", "shine", [e, g]),
  ])
}

export function manuscript(): Node {
  return part("book", "飞行手稿", [spread(-1), spread(1), hinge(), dogEars()])
}
