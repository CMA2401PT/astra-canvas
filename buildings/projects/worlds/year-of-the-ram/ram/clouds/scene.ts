import { defineBuilding, type Leaf, type Node, type Point } from "astra-canvas"
import { add, normal, route, tube, type Knot } from "../forms.ts"
import { fleece, gilding, oval, stroke, view } from "../style.ts"

// 一笔勾云，先在宽处翻起一片绒面，再沿外缘和卷心压两道金线。
function brush(id: string, path: Knot[], flank = -1, thick = 1): Node[] {
  const sections = route(path, 1.28)
  const edge = (k: number) =>
    sections.map(({ p, r, tangent }) => add(add(p, normal(tangent), k * r * 0.9), [0, 0, 0.36 * r]))
  return [
    tube(id, "mist", sections, 1.13),
    stroke(id + "-gilt", "amber", edge(flank), 0.82 * thick),
    stroke(id + "-cord", "gilt", edge(-flank).slice(Math.floor(sections.length * 0.17)), 0.73 * thick),
  ]
}

function scroll(id: string, [x, y, z]: Point, r: number, tail: Knot[], dir = 1): Node {
  const knots: Knot[] = [...tail]
  for (let i = 0; i <= 27; i++) {
    const t = i / 27
    const a = -Math.PI / 2 - 2.56 * Math.PI * t
    const size = r * (1 - 0.87 * t)
    knots.push([
      x + dir * size * Math.cos(a),
      y + 0.8 * size * Math.sin(a),
      z + r * (0.11 * Math.sin(Math.PI * t) + 0.33 * t),
      Math.max(1.22, r * (0.34 - 0.19 * t * t)),
    ])
  }
  // 从北面的灯市回望时，云背上也有一圈镶金的涡心。
  const reverse: Point[] = Array.from({ length: 26 }, (_, i) => {
    const t = i / 25
    const q = 0.98 - 0.8 * t,
      a = -1.1 - t * 2.38 * Math.PI
    return [
      x + dir * r * 0.79 * q * Math.cos(a),
      y + r * 0.6 * q * Math.sin(a),
      z - 0.6 - r * 0.34 * Math.sqrt(1 - q * q),
    ]
  })
  return {
    id,
    kind: "group",
    children: [
      oval(id + "-core", "mist", [x, y, z - 0.6], [r * 0.79, r * 0.6, r * 0.34]),
      ...brush(id + "-roll", knots, -dir, Math.min(1.28, Math.max(0.92, r * 0.082))),
      stroke(id + "-reverse", "gilt", reverse, Math.max(0.93, r * 0.068)),
    ],
  }
}

function wind(): Leaf[] {
  return [
    stroke(
      "wisp",
      "amber",
      [
        [-107, 16, -10],
        [-100, 20, -10],
        [-86, 21, -11],
        [-82, 24, -12],
        [-82, 27, -12],
        [-84, 28, -12],
        [-87, 27, -12],
        [-87, 25, -12],
      ],
      0.93,
      true,
    ),
    stroke(
      "brush",
      "blaze",
      [
        [-96, 22, -10],
        [-75, 22, -12],
        [-62, 23, -12],
        [-53, 25, -13],
      ],
      0.81,
    ),
    stroke(
      "brush-back",
      "amber",
      [
        [-72, 27, -13],
        [-49, 27, -14],
        [-42, 29, -14],
        [-41, 32, -14],
        [-44, 35, -14],
        [-53, 35, -14],
        [-55, 33, -14],
        [-53, 31, -14],
        [-49, 31, -14],
      ],
      1.23,
      true,
    ),
    stroke(
      "brush-drop",
      "gilt",
      [
        [-82, 30, -13],
        [-67, 30, -14],
        [-61, 28, -14],
        [-58, 28, -14],
      ],
      0.79,
    ),
    stroke(
      "slip",
      "gilt",
      [
        [-85, 43, -25],
        [-77, 44, -23],
        [-73, 44, -23],
        [-71, 46, -23],
        [-72, 48, -23],
        [-75, 48, -23],
      ],
      0.83,
      true,
    ),
    stroke(
      "swift",
      "amber",
      [
        [-78, 44, -23],
        [-65, 44, -22],
        [-62, 46, -22],
        [-60, 49, -22],
        [-53, 50, -20],
        [-43, 50, -18],
      ],
      0.92,
      true,
    ),
    stroke(
      "brushlight",
      "blaze",
      [
        [-64, 47, -22],
        [-55, 47, -21],
        [-52, 48, -20],
      ],
      0.97,
    ),
  ]
}

export default defineBuilding({
  name: "如意 · 云脚",
  namespace: "ram-ascendant-clouds",
  environment: "ink",
  palette: { ...fleece, ...gilding },
  fills: {
    mist: {
      name: "珠光流霞",
      preview: "moon",
      apply({ uvw: [u, v, w], local: [x, y, z], random }) {
        if (w > 0.68 || w < 0.32 || v > 0.81 || random() < 0.076) return "moon"
        if (v < 0.16) return "shade"
        return Math.sin((x + y + z) * 0.22) + u > 0.65 ? "wool" : "snow"
      },
    },
  },
  build() {
    return [
      scroll("wake", [-108, -20, -11], 16.3, [
        [-84, -15, -14, 1.1],
        [-86, -18, -14, 2.44],
        [-87, -23, -15, 3.2],
        [-92, -30, -18, 4],
        [-100, -33, -15, 4.6],
      ]),
      scroll("curl", [-84, 3, -9], 10.5, [
        [-57, -4, -14, 0.78],
        [-66, -4.3, -12, 1.55],
        [-76, -5, -10, 2.53],
      ]),
      ...brush("sweep", [
        [-111, -28, -13, 4],
        [-110, -43, -11, 4.7],
        [-103, -53, -7, 5.1],
        [-90, -57, -5, 3.7],
        [-83, -53, -4, 1.7],
      ]),
      scroll("step", [-84, -58, -5], 14.2, [
        [-35, -61, -23, 0.9],
        [-46, -62, -19, 2.4],
        [-59, -66, -14, 3],
        [-74, -69, -8, 4],
      ]),
      scroll(
        "east",
        [58, -54, -15],
        10.5,
        [
          [22, -65, -29, 0.76],
          [31, -65, -26, 1.94],
          [44, -63, -21, 2.68],
        ],
        -1,
      ),
      scroll(
        "trailing",
        [96, -38, -7],
        8.6,
        [
          [52, -46, -16, 0.77],
          [68, -47, -14, 1.72],
          [86, -46, -9, 2.5],
        ],
        -1,
      ),
      scroll(
        "east-high",
        [100, 19, -7],
        6.8,
        [
          [73, 13, -11, 0.82],
          [84, 13, -9, 1.66],
          [93, 13, -8, 1.77],
        ],
        -1,
      ),
      { id: "high", kind: "group", transform: { translate: [0, 5, 0] }, children: wind() },
    ]
  },
  cameras: [
    view("cloud", "云气", [-10, 0, 240], [-10, -11, 0], 145),
    view("wind", "仰看", [0, -133, 200], [0, -12, 0], undefined, 41),
  ],
})
