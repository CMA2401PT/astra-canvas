import { Assembly, TAU, sin, cos, arc, polar } from "./shapes.ts"
import { trail } from "./floor.ts"

function swan(root: Assembly, name: string, x: number, z: number, feeding: boolean) {
  const g = root.group(name, "疣鼻天鹅", { translate: [x + 0.5, 6, z + 0.5] })
  g.oval("body", "shell", [0, 1.17, 0], [3.25, 1.35, 1.78])
  g.oval("breast", "pearl", [1.7, 1.5, 0], [1.78, 1.73, 1.38])
  g.line("tail", "alum", [
    [-1, 1.5, 0],
    [-3, 1.5, 0],
    [-3, 2.5, 0],
    [-4, 2.5, 0],
  ])
  for (const k of [-1, 1]) {
    g.line("wing" + k, "pearl", [
      [1, 1.5, k],
      [0, 2.5, k],
      [-2, 2.5, k],
      [-3, 2.5, k],
      [-3, 3.5, k],
    ])
    g.line("flank" + k, "alum", [
      [1, 1.5, k],
      [-2, 1.5, k],
    ])
    g.line("wake" + k, "pond3", [
      [3, -0.5, 1 * k],
      [1, -0.5, 2 * k],
      [-3, -0.5, 2 * k],
      [-5, -0.5, 3 * k],
    ])
  }
  if (feeding) {
    g.line("neck", "pearl", [
      [2, 1.5, 0],
      [2, 3.5, 0],
      [4, 3.5, 0],
      [5, 2.5, 0],
      [5, 1.5, 0],
    ])
    g.box("head", "shell", [5, 1.5, 0], [1, 1, 1])
    g.box("mask", "abyss", [6, 1.5, 0], [1, 1, 1])
    g.box("bill", "amber", [6, 0.5, 0], [1, 1, 1])
  } else {
    g.line("neck", "pearl", [
      [2, 1.5, 0],
      [3, 2.5, 0],
      [3, 3.5, 0],
      [2, 3.5, 0],
      [2, 4.5, 0],
      [2, 5.5, 0],
      [4, 5.5, 0],
    ])
    g.box("mask", "abyss", [4, 5.5, 0], [1, 1, 1])
    g.box("bill", "amber", [5, 4.5, 0], [2, 1, 1])
  }
}

function family(g: Assembly) {
  swan(g, "parent", 6, 32, false)
  swan(g, "feeding", -14, 30, true)
  for (const [i, [x, z]] of [
    [-0.5, 36.5],
    [-4.5, 33.5],
    [-8.5, 36.5],
  ].entries()) {
    const p = g.group("cygnet" + i, "雏天鹅", { translate: [x, 6, z] })
    p.box("body", "alum", [0, 0.5, 0], [3, 1, 1])
    p.box("head", "shell", [1, 1.5, 0], [1, 1, 1])
    p.box("bill", "seal", [2, 1.5, 0], [1, 1, 1])
    p.line("wake", "pond3", [
      [1, -0.5, 1],
      [-2, -0.5, 1],
      [-3, -0.5, 2],
    ])
  }
}

function bench(g: Assembly, key: string, theta: number) {
  const r = trail(theta) + 4.7
  const q = g.group(key, "暖椅", { translate: polar(theta, r, 0), rotate: (theta * 360) / TAU })
  q.box("clearing", "air", [0, 6.5, 0], [9, 1, 3])
  q.box("stone", "shell", [0, 5.5, 0], [9, 1, 3])
  q.box("seat", "oak", [0, 6.5, 0], [7, 1, 2])
  q.box("back", "cedar", [0, 7, 1.5], [7, 2, 1.3])
  for (const k of [-1, 1]) {
    q.box("arm" + k, "brass", [k * 3.9, 7, 0], [1.3, 2, 3])
    q.box("lamp" + k, "lamp", [k * 4, 6.5, -1.63], [1.47, 1, 1.47])
  }
}

function lantern(g: Assembly, key: string, x: number, z: number, rot: number) {
  const q = g.group(key, "花冠路灯", { translate: [x, 0, z], rotate: rot })
  q.box("base", "teak", [0, 7, 0], [2, 2, 2])
  q.line(
    "mast",
    "bronze",
    [
      [0, 7, 0.02],
      [0, 11.5, 0.02],
      [0.82, 12.5, 0.02],
    ],
    0.91,
  )
  q.box("beacon", "hotLight", [0.8, 12.5, 0], [2, 2, 2])
  q.line(
    "roof",
    "brass",
    [
      [-0.7, 13.5, 0.02],
      [0.6, 14.5, 0.02],
      [2.1, 13.5, 0.02],
    ],
    0.87,
  )
  q.box("bud", "coral", [0.6, 14.6, 0], [1.23, 1.3, 1.23])
}

export function rest() {
  const g = new Assembly("poolside", "庭院 · 看花与听泉")
  family(g.group("swans", "回归的天鹅"))
  for (const [i, t] of [-0.87, 0.8, 1.16, 2.2, 3.4, 3.74, 5.33].entries()) bench(g, "bench" + i, t)
  for (let j = 0; j < 24; j++) {
    const a = arc(j + 0.33, 24)
    if (
      Math.abs(sin(a)) < 0.19 ||
      Math.abs(cos(a)) < 0.24 ||
      cos(a - 2.58) > 0.969 ||
      cos(a - 4.27) > 0.968 ||
      cos(a + 0.32) > 0.966
    )
      continue
    const [x, , z] = polar(a, trail(a) - 4.7, 0)
    lantern(g, "lamp" + j, x, z, (a * 360) / TAU)
  }
  for (const [j, [x, z]] of [
    [-26, 145],
    [-10, 145],
    [8, -146],
    [-8, -146],
  ].entries())
    lantern(g, "street" + j, x, z, x > 0 ? 180 : 0)
  return g.node
}
