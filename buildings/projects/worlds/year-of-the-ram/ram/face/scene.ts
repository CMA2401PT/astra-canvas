import { defineBuilding, type Fill, type Node, type Point } from "astra-canvas"
import { profile } from "../forms.ts"
import { fleece, gilding, oval, stroke, view } from "../style.ts"
import { casting, goldenHorns } from "./golden.ts"

const visage = profile("face", "coat", [
  [-14, -6, 2, 3.6],
  [-10, -10.8, 8, 10],
  [-5, -12.5, 11, 12.7],
  [0, -12.7, 12.2, 13.6],
  [5, -11.8, 11.2, 13],
  [10, -9, 9.3, 11.6],
  [14, -7.5, 8.3, 10],
  [18.4, -5, 7.4, 7.6],
  [21, -2.6, 5.9, 4.7],
  [22.5, 0.3, 4.4, 2],
])
const coat: Fill = {
  name: "玉面与飞霞",
  preview: "snow",
  apply({ local: [x, y, z], random }) {
    if (Math.abs(z) > 9 && ((x - 5.5) / 3.5) ** 2 + ((y + 0.6) / 1.4) ** 2 < 1) return "blush"
    if (y > 7 || x > 12 || (y > 1 && x < 4)) return "moon"
    if (y < -10) return "shell"
    if (y < -7 || x < -7) return "wool"
    return random() < 0.18 ? "moon" : "snow"
  },
}

// 两只耳朵朝外翻。内缘留一圈卷边，耳尖微微上挑。
function ear(side: number): Node {
  const base = [
    [7, -1, 5, 3.5, -5],
    [12, -3.5, 5.7, 4.2, -6.5],
    [18, -6.3, 5, 3.6, -9.2],
    [23, -6.4, 3.2, 2.7, -12.6],
    [26.5, -3.5, 1.3, 1.6, -14.4],
    [28, -1.8, 0, 0.6, -15.2],
  ] as const
  return {
    ...profile(
      side === 1 ? "ear-right" : "ear-left",
      "shellEar",
      base.map((q) => [...q]),
      "z",
    ),
    transform: { scale: [1, 1, side] },
  }
}
const shellEar: Fill = {
  name: "海棠耳",
  preview: "wool",
  apply({ local: [x, y, z] }) {
    const center = -6.3 - (z - 12) * 0.56
    const a = (z - 19.2) / 7.5
    const b = (y + 0.67 + (z - 18) * 0.11) / 3.4
    const d = a * a + b * b
    if (x > center && d < 1) return d > 0.67 || b < -0.32 ? "rose" : "heart"
    if (y > 2.3 || z > 27 || y < -5.4) return "moon"
    return x > center ? "snow" : "wool"
  },
}

function smile(): Node[] {
  const pieces: Node[] = []
  for (const k of [-1, 1]) {
    const side = (list: Point[]) => list.map(([x, y, z]): Point => [x, y, z * k])
    pieces.push(
      ear(k),
      stroke(
        "eye-" + k,
        "ink",
        side([
          [3.3, 2.4, 13],
          [4.8, 4.4, 12.35],
          [7.7, 5.5, 11.1],
          [10.1, 5.2, 10],
          [11.5, 4, 9.5],
        ]),
        1.13,
        true,
      ),
      stroke(
        "lip-" + k,
        "ink",
        side([
          [22.3, 0.6, 0],
          [21.4, -0.48, 3.2],
          [19.2, -1.52, 5.6],
          [17.6, -1.1, 7.5],
          [16.6, 0.3, 8.3],
        ]),
        0.83,
        true,
      ),
    )
  }
  pieces.push(
    stroke(
      "muzzle",
      "ink",
      [
        [22.2, 3.6, 0],
        [22.5, 0.3, 0],
      ],
      0.76,
    ),
    oval("nose", "noseTip", [21.95, 4.18, 0], [1.54, 1.6, 2.76], [0, 0, -26]),
    oval("shine", "rose", [23, 5, 0.6], [0.81, 0.65, 1.2]),
  )
  return pieces
}

export default defineBuilding({
  name: "含笑迎春 · 金犄",
  namespace: "ram-ascendant-face",
  environment: "ink",
  palette: {
    ...fleece,
    ...gilding,
    blush: { name: "桃花", color: "#f9c9bf", texture: 0.2, glow: 0.15 },
    heart: { name: "绯红", color: "#b84953", texture: 0.3, glow: 0.18 },
    rose: { name: "绯白", color: "#f19790", pattern: "grain", texture: 0.24, glow: 0.2 },
    noseTip: { name: "绛心", color: "#613135" },
    ink: { name: "乌梅", color: "#281822", pattern: "grain", texture: 0.24 },
  },
  fills: { casting, coat, shellEar },
  build() {
    return [
      ...goldenHorns(),
      {
        id: "portrait",
        kind: "group",
        transform: { translate: [37, 34, 5], rotate: -29 },
        children: [
          visage,
          oval("crown", "snow", [0, 8.8, 2], [8.4, 5.4, 9.3]),
          oval("lock", "moon", [6, 10.4, 2], [5.2, 4, 6], [0, 0, 20]),
          oval("crest", "moon", [5.6, 11.5, -3.7], [3.8, 3.2, 4.1], [-12, 0, 30]),
          oval("turn", "wool", [10.2, 9.6, 0], [4.5, 2.1, 4.7], [0, 0, -15]),
          ...smile(),
        ],
      },
    ]
  },
  cameras: [
    view("face", "正面", [23, 38, 200], [23, 38, 0], 56),
    view("low", "仰视", [-7, -64, 130], [23, 38, 0], 70),
    view("tip", "鼻尖", [160, 45, 75], [35, 38, 3], 62),
    view("back", "耳后", [10, 55, -180], [25, 37, 0], 78),
  ],
})
