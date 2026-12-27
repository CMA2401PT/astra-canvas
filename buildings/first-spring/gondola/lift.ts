import type { Part, Point } from "astra-canvas"
import { Detail, assembly } from "../works.ts"
import { height } from "../basin/land.ts"

const turn = Math.atan2(63, 253)
const run = Math.hypot(63, 253)
const dx = Math.sin(turn),
  dz = Math.cos(turn)
const yaw = (turn * 180) / Math.PI
const spread = 5.6

// s 为沿山索水平里程，u 为同一截面内的横距。两条索共用站点与垂度。
const path = (s: number, y: number, u = 0): Point => [-305 - s * dx + u * dz, y, -196 - s * dz - u * dx]
const saddles = [
  [0, 23.5],
  [9, 23.5],
  [49.5, 54.5],
  [180.4, 126.5],
  [227.75, 155.5],
  [run - 9, 172.5],
  [run, 172.5],
]
const sags = [0, 1.38, 6.84, 1.82, 0.55, 0]
function cable(s: number, u: number): Point {
  let k = 0
  while (k < saddles.length - 2 && s > saddles[k + 1][0]) k++
  const [a, h] = saddles[k],
    [b, t] = saddles[k + 1],
    v = (s - a) / (b - a)
  return path(s, h + (t - h) * v - 4 * sags[k] * v * (1 - v), u)
}
const steps = (n: number, fn: (v: number) => Point) => Array.from({ length: n + 1 }, (_, j) => fn(j / n))

function tower(index: number) {
  const [s, h] = saddles[index],
    [cx, , cz] = path(s, 0)
  let low = 500,
    high = 0
  for (let i = -4; i <= 4; i++)
    for (let j = -4; j <= 4; j++) {
      const ground = height(cx + i, cz + j)
      low = Math.min(low, ground)
      high = Math.max(high, ground)
    }
  const start = high + 1,
    top = h - 5.5
  const p = new Detail()
  p.post("anchor", "carbon", 0, low - 1, 0, 4.3, start - low + 1, 3.7)
  p.post("boot", "blueSteel", 0, start, 0, 3.6, 2.2, 3.1)
  p.post("cap", "gilt", 0, start + 2, 0, 3, 1)
  if (index === 3) {
    // 冰舌高处的双脚桁架。
    for (const k of [-1, 1]) {
      p.tube(
        "leg" + k,
        "dark",
        [
          [k * 2, start, 0],
          [k * 1.3, top, 0],
        ],
        1.17,
      )
      p.tube(
        "post" + k,
        "chalk",
        [
          [k * 2, start, 1],
          [k * 1.3, top, 1],
        ],
        0.92,
      )
    }
    for (let j = 0; j < 6; j++) {
      const y = start + ((top - start) * j) / 6,
        dy = (top - start) / 6
      p.tube("brace" + j, "blueSteel", [
        [-1.9, y, 0.1],
        [1.9, y + dy, 0.1],
      ])
      p.tube("tie" + j, "steel", [
        [1.9, y, 0.2],
        [-1.9, y + dy, 0.2],
      ])
    }
  } else {
    p.post("pillar", "chalk", 0, start + 2, 0, 2.31, top - start - 1, 1.4)
    p.post("band", "stripe", 0, top - 8, 0, 1.78, 2.2)
    p.tube("ladder", "wire", [
      [0.5, start + 2, 2.2],
      [0.5, top, 1.75],
    ])
    for (let n = 0; n < 4; n++) {
      const y = start + 3 + ((top - start - 4) * n) / 4
      p.post("joint" + n, "blueSteel", 0, y, 0, 2.56 - 0.16 * n, 1)
    }
  }
  p.box("head", "dark", [0, top, 0], [5, 2, 4])
  p.box("yoke", "steel", [0, top + 1.4, 0], [16, 1.8, 3])
  p.box("shoulder", "gilt", [0, top + 2.5, 0], [15, 1, 2])
  p.box("ridge", "chalk", [0, top + 3.5, 0], [10, 1, 2])
  p.box("beacon", "red", [0, top + 4.5, 0.5], [1.6, 1, 1.6])
  for (const k of [-1, 1]) {
    p.tube(
      "fork" + k,
      "steel",
      [
        [0, top - 5, 0.1],
        [6 * k, top + 1, 0.1],
      ],
      0.97,
    )
    p.box("cradle" + k, "carbon", [spread * k, top + 3.5, 0], [2, 2, 5])
    p.box("lip" + k, "silk", [6.6 * k, top + 4, 0], [1.45, 1.4, 6])
    for (const z of [-2, 0, 2]) p.sphere("pulley" + k + "-" + z, "gilt", [spread * k, h - 1, z], [1.17, 1.27, 1.23])
    p.box("shoulderLight" + k, "cream", [7.5 * k, top + 2, 0.5], [1.49, 1.5, 1.49])
  }
  return assembly("mast" + (index - 1), p.list, { translate: path(s, 0), rotate: yaw }, "过索支架 " + (index - 1))
}

function carriage(s: number, k: number, number: number) {
  const u = k * spread,
    contact = cable(s, u)
  const elbow = number === 1 ? -1 : 1
  const tone = number === 1 ? "stripe" : number === 2 ? "saffron" : "fire"
  const q = new Detail()
  const parked = number === 0,
    drop = parked ? 2 : 0
  const grade = (cable(s + 1, u)[1] - cable(s - 1, u)[1]) / 2
  q.tube(
    "grip",
    "carbon",
    [
      [0, drop - grade * 1.7, 1.7],
      [0, drop, 0],
      [0, drop + grade * 1.7, -1.7],
    ],
    0.96,
  )
  q.tube(
    "hanger",
    "blueSteel",
    [
      [0, drop, 0],
      [1.43 * elbow, drop - 1, 0],
      [1.43 * elbow, -2.6, 0],
      [0, -3.6, 0],
    ],
    0.89,
  )
  q.box("collar", "dark", [0, -3.65, 0], [3, 1.5, 3])
  q.box("roof", tone, [0, -4.65, 0], [6.72, 1.77, 6.71])
  q.box("crown", "snow", [0, -3.91, 0], [4.95, 1, 4.9])
  q.box("seat", "wood", [0, -8.73, 0], [4, 1, 4.85])
  if (!parked) q.box("deck", "carbon", [0, -10.37, 0], [5.51, 1.1, 5.65])
  q.box("apron", tone, [0, parked ? -9 : -9.4, 0], [6.78, parked ? 1 : 1.82, 6.85])
  for (const side of [-1, 1]) {
    const open = parked && side === 1
    if (!open) q.box("panorama" + side, "screen", [side * 2.67, -6.89, 0], [1.31, 3.3, 5])
    q.box("windscreen" + side, "aqua", [0, -6.9, side * 2.7], [4.8, 3.3, 1.31])
    if (!open) q.box("door" + side, "carbon", [side * 2.72, -6.9, 0], [1.46, 3.3, 1.48])
    q.box("light" + side, "cream", [0, -5.48, side * 2.69], [2.98, 1.09, 1.39])
    q.box("mark" + side, "silk", [side * 3.16, -9.4, 0], [1.27, 1, 2.98])
    if (!open) q.box("bench" + side, "amber", [side * 1.58, -8.1, 0], [1.5, 1.15, 4.1])
    for (const edge of [-1, 1])
      q.tube(
        "stay" + side + "-" + edge,
        tone,
        [
          [side * 2.7, -9.2, edge * 2.8],
          [side * 2.7, -4.5, edge * 2.8],
        ],
        0.92,
      )
  }
  return assembly(
    "cabin" + number,
    q.list,
    { translate: [contact[0], contact[1] - drop, contact[2]], rotate: yaw },
    ["停站车", "朱鹭号", "明黄号"][number],
  )
}

export function tram(): Part[] {
  const route = new Detail(),
    parts: Part[] = []
  for (let j = 0; j < saddles.length - 1; j++) {
    const a = saddles[j][0],
      b = saddles[j + 1][0]
    for (const k of [-1, 1]) {
      route.tube(
        "span" + j + "-" + k,
        "carbon",
        steps(Math.ceil((b - a) / 4), (v) => cable(a + v * (b - a), k * spread)),
      )
    }
  }
  for (const [j, [s, h]] of [
    [0, saddles[0]],
    [1, saddles[6]],
  ] as const) {
    const c = new Detail(),
      side = j === 0 ? 1 : -1
    c.tube(
      "turn",
      "carbon",
      steps(26, (v) => [spread * Math.cos(Math.PI * v), h - 0.15, side * spread * Math.sin(Math.PI * v)]),
      1.08,
    )
    c.circle("belt", "gilt", [0, h + 0.6, 0], spread, 0.88)
    c.post("wheel", "blueSteel", 0, h, 0, spread - 0.45, 1)
    c.post("spindle", "dark", 0, h - 1, 0, 1.95, 4)
    for (let k = 0; k < 6; k++) {
      const a = (k * Math.PI) / 3
      c.tube("spoke" + k, "chalk", [
        [0, h - 0.6, 0],
        [5.5 * Math.sin(a), h - 0.6, 5.5 * Math.cos(a)],
      ])
    }
    parts.push(assembly("bullwheel" + j, c.list, { translate: path(s, 0), rotate: yaw }, "迂回轮"))
  }
  parts.push(assembly("lines", route.list, undefined, "上行索与回程索"))
  for (const j of [2, 3, 4]) parts.push(tower(j))
  parts.push(carriage(5.6, -1, 0), carriage(85.8, 1, 1), carriage(147.5, -1, 2))
  return parts
}
