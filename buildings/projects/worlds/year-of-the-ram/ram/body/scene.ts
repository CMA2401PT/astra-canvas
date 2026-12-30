import { defineBuilding, type Node, type Point } from "astra-canvas"
import { add, diff, profile, route, tube, type Knot } from "../forms.ts"
import { fleece, gilding, oval, view } from "../style.ts"
import { details, gallop } from "./gait.ts"

const ribs = profile("ribs", "fleece", [
  [-43, -11, -2, 4],
  [-40, -17, 2, 9.7],
  [-35, -22, 6, 13.6],
  [-28, -23.5, 8.7, 14.8],
  [-20, -22.7, 8.6, 14.5],
  [-8, -25.7, 7.8, 14.9],
  [2, -26.3, 9.1, 15.6],
  [15, -23.8, 12, 16.3],
  [28, -19.6, 14.6, 15.8],
  [36, -15, 13.7, 13.7],
  [43, -9.8, 10.5, 9.1],
  [47, -3, 4, 4.2],
])
const neck = profile(
  "neck",
  "fleece",
  [
    [-13, 16, 37, 11, 1],
    [-6, 12, 45, 14.4, 1],
    [4, 11, 49, 16.25, 1],
    [12, 15, 47.5, 14.6, 1.4],
    [21, 23, 45.2, 12.7, 2],
    [29, 25.2, 45, 11, 3.5],
    [36, 29, 41, 6, 5],
  ],
  "y",
)

type Lock = [Point, Point, number, number?]

// 先鼓起再收细的毛束。末端略回勾，内外两层交错，留出玉色和藕色的阴面。
function tuft(id: string, [a, b, r, wind = 1]: Lock): Node {
  const d = diff(b, a)
  const at = (t: number, h: number): Point => add(add(a, d, t), [wind, 0, 0.35 * Math.sign(a[2])], h)
  const knots: Knot[] = [
    [...a, r * 0.55],
    [...at(0.26, 0.6), r],
    [...at(0.61, 0.95), r * 0.88],
    [...at(0.86, 0.32), r * 0.49],
    [...b, 0.91],
  ]
  return tube(id, "lock", route(knots, 1.8), 1.02, 10)
}

const fleeceLocks: Record<string, Lock[]> = {
  // 从耳后沿颈向肩斜扫。
  mane: [
    [[29, 28, 9], [18, 18, 11], 3.2, -0.5],
    [[35, 26, 12], [27, 13, 15], 3.35],
    [[41, 24, 10], [39, 13, 15], 2.65],
    [[44, 22, 7], [48, 12, 10], 2.95, -0.9],
    [[25, 20, 12], [13, 10, 12], 3.5, -0.8],
    [[32, 19, 14], [21, 6, 18], 3.6, 1.4],
    [[39, 17, 13], [34, 4, 17], 3.4, 0.8],
    [[44, 15, 11], [44, 4, 14], 3.2, -1.5],
    [[47, 12, 6.5], [51, 3, 7], 3.2, -1.1],
  ],
  // 肩腿之间折出短绒，手腕保持光滑。
  breast: [
    [[20, 10, 13], [15, 1, 14], 3.8, 0],
    [[26, 8, 16], [20, -4, 18], 3.7],
    [[33, 8, 16], [29, -1, 18], 3.6, 0.8],
    [[41, 8, 13], [39, 0, 14], 3.1, 0.8],
    [[22, 0, 15], [15, -14, 15], 3.65],
    [[28, -4, 14], [21, -16, 15], 3.4],
    [[36, -8, 11], [28, -16, 13], 3.1, 1.6],
    [[19, -11, 13], [12, -22, 10], 3.45],
    [[29, -13, 9], [21, -21, 9], 3.35],
  ],
  haunch: [
    [[-25, 5, 10], [-39, -3, 9], 3.5, -0.2],
    [[-32, 0, 12], [-43, -9, 9], 3.1, -1.3],
    [[-27, 0, 14], [-38, -11, 15], 3.6, 0.65],
    [[-28, -8, 15], [-38, -19, 15], 3.75, 0.5],
    [[-36, -8, 12], [-46, -16, 10], 3.3, -1.5],
    [[-24, -14, 14], [-32, -26, 14], 3.62, 0.25],
    [[-34, -17, 13], [-45, -24, 12], 3.4, 0.2],
  ],
}

function overcoat(): Node[] {
  const nodes: Node[] = []
  for (const s of [-1, 1]) {
    for (const [region, locks] of Object.entries(fleeceLocks)) {
      const along: Point = s === 1 || region === "haunch" ? [0, 0, 0] : [1, 0, 3]
      nodes.push({
        id: region + "-" + s,
        kind: "group",
        transform: { scale: [1, 1, s], translate: along },
        children: locks.map((lock, i) => tuft(region + "-" + s + "-curl-" + i, lock)),
      })
    }
  }
  for (let i = 0; i < 7; i++) {
    const x = 23 - 6 * i
    const y = -25.4 + 0.012 * (x - 2) ** 2
    const z = (i % 2 ? 1 : -1) * 3.6
    nodes.push(
      oval("belly-" + i, "underside", [x, y + 1, z], [7.5, 3.15, 6.2], [0, 0, 12]),
      oval("belly-ridge-" + i, "underside", [x + 0.3, y + 4, -z * 2.6], [7.4, 3.2, 3.1], [0, 0, 20]),
    )
  }
  return nodes
}

function tail(): Node {
  return {
    id: "tail",
    name: "翘尾",
    kind: "group",
    children: [
      tube(
        "root",
        "wool",
        route([
          [-34, -3, 0, 5],
          [-41, -1, 0, 5],
          [-45, 3, 0, 6],
          [-44, 9, 0, 4.8],
          [-40, 14, 0, 1.3],
        ]),
      ),
      oval("fluff", "underside", [-43, 3.4, -5.75], [3.2, 3.15, 2.1]),
      tuft("down", [[-40, -1, 1], [-51, 3, 1], 3.25, 0]),
      tuft("cream", [[-40, 2, 4], [-49, 12, 5], 3.5, -1.2]),
      tuft("crest", [[-45, 5, -1], [-40, 15, 0], 3, -0.3]),
      tuft("sway", [[-43, 3, -4], [-50, 9, -5], 3.25]),
    ],
  }
}

export default defineBuilding({
  name: "凌云 · 飞蹄",
  namespace: "ram-ascendant-body",
  environment: "ink",
  palette: {
    ...fleece,
    ...gilding,
    sole: { name: "乌蹄", color: "#1f151b" },
    hoof: { name: "紫檀", color: "#3d201d", pattern: "grain" },
    walnut: { name: "胡桃", color: "#64321d", pattern: "grain", texture: 0.31 },
    umber: { name: "棕漆", color: "#8b4921", pattern: "grain", texture: 0.27 },
  },
  fills: {
    ...details,
    fleece: {
      name: "暖绒",
      preview: "wool",
      apply({ local: [x, y, z], random }) {
        if (y < -24.5 && x < -20) return "shade"
        if (y < -13 + Math.sin(z * 0.4)) return random() < 0.12 ? "moon" : "shell"
        if (y > 3.2 || Math.abs(z) > 14.4) return random() < 0.21 ? "snow" : "moon"
        return random() < 0.09 ? "moon" : "wool"
      },
    },
    underside: {
      name: "灯下绒",
      preview: "wool",
      apply({ uvw: [u, v, w], random }) {
        const fold = 0.47 + 0.1 * Math.cos(7 * u - 4 * v)
        if (Math.abs(u - 0.54) < 0.106 || Math.abs(w - fold) < 0.083 || random() < 0.076) return "moon"
        if (v < 0.16) return "shell"
        return v > 0.74 ? "snow" : "wool"
      },
    },
    shank: {
      name: "雪腕",
      preview: "snow",
      apply({ local: [x, y, z], random }) {
        return (y + 0.15 * x + z) % 5 > 1.7 || random() < 0.25 ? "moon" : "snow"
      },
    },
    lock: {
      name: "卷绒",
      preview: "snow",
      apply({ uvw: [u, v, w] }) {
        if (v < 0.22) return "shell"
        if (v < 0.48 || w < 0.46) return "wool"
        return u > 0.48 || v > 0.6 ? "moon" : "snow"
      },
    },
  },
  build() {
    return [
      ribs,
      neck,
      tail(),
      ...gallop(),
      oval("right-thigh", "underside", [-28, -13, 8], [13, 15, 9.4], [0, 0, -26]),
      oval("left-thigh", "underside", [-29, -12, -7], [13.6, 13, 9.5], [0, 0, -41]),
      ...overcoat(),
      tuft("chin", [[43, 23, 5], [49, 14, 4], 3.35, -0.7]),
      tuft("ruff", [[48, 15, 2], [52, 5, 1], 3.8, -1]),
    ]
  },
  cameras: [
    view("stride", "奔行", [0, 0, 220], [0, -8, 0], 106),
    view("street", "仰看", [0, -139, 194], [0, 0, 0], 118),
    view("reverse", "背面", [30, 16, -200], [0, -6, 0], 115),
  ],
})
