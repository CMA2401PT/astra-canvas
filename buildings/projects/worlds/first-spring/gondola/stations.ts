import type { Point } from "astra-canvas"
import { Detail, assembly } from "../works.ts"
import { height } from "../basin/land.ts"

export function foundation(
  group: Detail,
  x: number,
  z: number,
  floor: number,
  columns: number[],
  rows: number[],
  long = false,
) {
  const g = new Detail()
  for (const u of columns)
    for (const v of rows) {
      const level = Math.min(floor - 3, height(x + u, z + v))
      const id = "foot" + u + "-" + v
      g.post(id + "-base", "dark", u, level - 2, v, long ? 2.36 : 1.87, 3.5)
      g.post(id, "blueSteel", u, level, v, long ? 1.77 : 1.45, floor - level - 1)
      g.post(id + "-collar", "brass", u, floor - 4, v, 1.88, 1.4)
      if (floor - level < 9) continue
      for (const k of [-1, 1]) {
        const d = u === columns[0] ? 1 : u === columns.at(-1) ? -1 : k
        g.tube(
          id + "-beam" + k,
          "steel",
          [
            [u, floor - 9, v],
            [u + d * 5, floor - 1, v + k * 1.8],
          ],
          1.07,
        )
      }
    }
  for (const z of rows) {
    g.box("lintel" + z, "dark", [0, floor - 2.5, z], [columns.at(-1)! - columns[0] + 4, 1, 2])
  }
  group.add("sub", g)
}

function shell(g: Detail, high: boolean, y: number) {
  const n = new Detail()
  const r = high ? 13 : 15
  const at = (s: number, z: number, h: number): Point => {
    const t = s / r
    return [
      s,
      y + 15.4 + h + (high ? 1.42 : 2.33) * t * t + (high ? -1.28 : 1.28) * t - 0.66 * Math.cos(z * 0.21),
      z,
    ]
  }
  const dye = high ? "stripe" : "saffron"
  for (let j = -r; j < r; j++) {
    const beam = new Detail()
    beam.tube("truss", "dark", [at(j + 0.5, -11, 0), at(j + 0.5, 0, 0), at(j + 0.5, 11, 0)], 0.97)
    beam.tube(
      "snow",
      j % 7 === 0 ? "steel" : "snow",
      [at(j + 0.5, -11, 0.95), at(j + 0.5, 0, 0.95), at(j + 0.5, 11, 0.95)],
      0.85,
    )
    n.add("skin" + j, beam)
  }
  for (const k of [-1, 1]) {
    const v = k * 11
    const chord = (dy: number) => Array.from({ length: 17 }, (_, i) => at((i / 8 - 1) * r, v, dy))
    n.tube("header" + k, dye, chord(-0.7), 1.27)
    n.tube("top" + k, "silk", chord(0.6), 1.14)
    n.tube("glow" + k, "cream", chord(-1.69))
    n.tube("lip" + k, "chalk", [at(k * r, -10.8, -0.7), at(k * r, 0, -0.7), at(k * r, 10.8, -0.7)], 1.15)
    for (const edge of [-1, 1]) {
      const id = "hook" + k + "-" + edge
      n.tube(
        id,
        "chalk",
        [
          [10 * k, y, 8 * edge],
          [10 * k, y + 7, 8 * edge],
          [11.5 * k, y + 11, 9 * edge],
          at(k * (r - 1), 10 * edge, -0.75),
        ],
        1.34,
      )
      n.tube(id + "-stripe", dye, [
        [11 * k, y, 8 * edge],
        [11 * k, y + 7, 8 * edge],
        [12.5 * k, y + 11, 9 * edge],
        at(k * r, 10 * edge, -0.75),
      ])
      n.tube(
        id + "-light",
        "amber",
        [
          [10.3 * k, y + 2, 9.25 * edge],
          [10.3 * k, y + 6, 9.25 * edge],
        ],
        0.79,
      )
    }
  }
  n.box("bearing", "steel", [0, y + 14.4, 0], [4, 1.75, 6])
  n.box("unit", "blueSteel", [0, y + 17.4, 0], [9, 2.1, 6])
  n.box("casing", dye, [0, y + 18.62, 0], [8, 1.44, 5])
  n.box("hood", "snow", [0, y + 19.43, 0], [7, 1, 4])
  for (const k of [-1, 1]) {
    n.box("window" + k, "carbon", [0, y + 17.5, k * 3.5], [7, 1, 1])
    n.box("marker" + k, "cream", [k * 3.5, y + 17.5, k * 3.5], [1, 1, 1])
  }
  if (!high) {
    n.box("periscope", "steel", [-2.5, y + 21, 0], [1, 5, 1])
    n.box("light", "red", [-2.5, y + 23.5, 0], [1, 1, 1])
  }
  g.add("shell", n)
}

function gate(g: Detail, y: number, high: boolean) {
  const sign = high ? -1 : 1
  for (const b of [-1, 1]) {
    g.box("railing" + b, "wire", [b * 11.5, y + 0.5, 0], [1, 1, 19])
    g.box("gate" + b, "dark", [b * 3.5, y + 1.5, sign * 7], [1, 3, 2])
    g.box("token" + b, "cyan", [b * 3.5, y + 3.5, sign * 7], [1, 1, 2])
    if (high || b > 0) g.box("rail" + b, "wire", [b * 2.5, y + 0.5, -sign * 4], [1, 1, 11])
    g.box("bumper" + b, "carbon", [b * 10, y + 0.5, -sign * 10], [4, 1, 2])
    g.box("trail" + b, "gilt", [b * 8.5, y - 0.5, 0], [1, 1, 20])
    for (const k of [-1, 1]) {
      g.box("line" + b + "-" + k, "chalk", [b * 5 + k * 2, y - 0.5, 0], [1, 1, 19])
    }
    g.box("skid" + b, "blueSteel", [b * 5, y - 0.5, 0], [3, 1, 20])
    for (let j = -2; j <= 2; j++) {
      g.box("mark" + b + "-" + j, "cream", [b * 5, y - 0.5, 4 * j + 0.5], [3, 1, 1])
    }
    g.tube(
      "brace" + b,
      "dark",
      [
        [10 * b, y + 6, sign * 8],
        [5 * b, y + 12, sign * 9],
        [0, y + 14, sign * 9],
      ],
      1.1,
    )
  }
  g.box("board", "dark", [0, y + 10.5, sign * 9.5], [9, 3, 1])
  g.box("light", "amber", [0, y + 11.5, sign * 10.5], [7, 1, 1])
  g.box("icon", "cream", [0, y + 10, sign * 10.5], [1, 2, 1])
  const p = new Detail()
  p.box("base", "wood", [0, y + 1.5, 0], [5, 3, 8])
  p.box("counter", "plank", [0, y + 3.5, 0], [6, 1, 9])
  p.box("shell", "screen", [0, y + 5, 0], [5, 3, 7])
  p.box("beam", "gilt", [0, y + 7, 0], [6, 1, 8])
  p.box("roof", "chalk", [0, y + 8, 0], [6, 1, 9])
  for (const k of [-1, 1]) p.box("lamp" + k, "cream", [0, y + 6, 3.5 * k], [3, 1, 1])
  g.add("booth", p, { translate: [high ? 9 : -10, 0, sign * 5] })
}

export function station(high: boolean) {
  const x = high ? -368 : -305,
    z = high ? -449 : -196,
    y = high ? 161 : 12
  const g = new Detail()
  foundation(g, x, z, y, [-10, 0, 10], [-8, 0, 8])
  if (high) {
    for (const z of [-8, 0]) {
      g.tube(
        "diagonal" + z,
        "steel",
        [
          [10, 134, z],
          [10, 145, z + 8],
          [10, 155, z],
        ],
        1.03,
      )
      g.tube(
        "brace" + z,
        "blueSteel",
        [
          [10, 134, z + 8],
          [10, 145, z],
          [10, 155, z + 8],
        ],
        1.03,
      )
      g.box("collar" + z, "brass", [10, 145, z], [3, 1, 3])
    }
    for (const z of [-8, 0, 8]) {
      g.tube(
        "gusset" + z,
        "dark",
        [
          [10, 137, z],
          [0, 155, z],
        ],
        1.18,
      )
      g.tube(
        "tie" + z,
        "steel",
        [
          [10, 145, z],
          [0, 155, z],
        ],
        0.9,
      )
    }
  }
  g.box("frame", "carbon", [0, y - 1.5, 0], [25, 1, 20])
  g.box("platform", "plank", [0, y - 0.5, 0], [25, 1, 21])
  g.box("keel", high ? "stripe" : "saffron", [0, y - 1.5, 10.5], [25, 1, 1])
  shell(g, high, y)
  gate(g, y, high)
  if (!high) {
    for (let j = 0; j <= 4; j++) {
      const h = y - 4 + j,
        v = 18 - 2 * j
      g.box("step" + j, "wood", [0, h - 1, v], [9, 2, 2])
      g.box("top" + j, "plank", [0, h - 0.5, v], [7, 1, 2])
      for (const k of [-1, 1]) {
        const id = "handrail" + j + "-" + k
        g.box(id, "wire", [4.5 * k, h + 0.5, v], [1, 1, 2])
        g.box(id + "-shoe", "blueSteel", [4.5 * k, h - 0.5, v], [1, 1, 2])
        if (j % 2 === 0) g.box(id + "-lamp", "cream", [4.5 * k, h + 0.5, v + 0.5], [1, 1, 1])
      }
    }
    g.box("door", "plank", [0, y - 0.5, 8], [6, 1, 6])
    for (const k of [-1, 1]) {
      g.tube(
        "stair-brace" + k,
        "dark",
        [
          [3 * k, y - 1, 9],
          [3 * k, y - 6, 18],
        ],
        1.05,
      )
      g.box("box" + k, "trim", [8 * k, y + 0.5, 10.5], [5, 1, 2])
      g.box("leaves" + k, "leaf", [8 * k, y + 1.5, 10.5], [5, 1, 2])
      g.box("blooms" + k, "rose", [8 * k, y + 2.5, 10.5], [3, 1, 2])
    }
  }
  return assembly(high ? "top" : "valley", g.list, { translate: [x, 0, z] }, high ? "冰舌上站" : "山麓下站")
}
