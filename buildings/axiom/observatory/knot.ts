import type { Point } from "astra-canvas"
import { abs, cos, sin, PI, hypot, tau, sample } from "../atelier.ts"
import { Bay, p, radial, notch, polar } from "./joinery.ts"

// 取环面上的 (2,3) 曲线作带芯。顺着一条镶边走，会依次绕过三个交点，回到原处。
function band(g: Bay) {
  function q(t: number, a: number): Point {
    const u = t * tau,
      b = u * 3,
      h = b + Math.sin(6 * u) * 0.21
    const r = 23 + 9 * cos(b) + 4.91 * cos(h) * cos(a) - 2.75 * sin(h) * sin(a)
    const z = 555.5 + 16.2 * sin(b) + 4.91 * sin(h) * cos(a) + 2.75 * cos(h) * sin(a)
    return [0.5 + r * sin(2 * u), 137.5 + r * cos(2 * u), z]
  }
  const colors = [
    "brass",
    "teal",
    "iron",
    "white",
    "shell",
    "crystal",
    "lamp",
    "teal",
    "copper",
    "peacock",
    "basalt",
    "teal",
    "white",
    "iron",
    "lamp",
    "green",
  ]
  for (const [i, fill] of colors.entries()) {
    const points: Point[] = [],
      triangles: [number, number, number][] = []
    for (let k = 0; k <= 165; k++) {
      points.push(q(k / 165, (tau * i) / 16), q(k / 165, (tau * (i + 1)) / 16))
      const j = k * 2
      if (k > 0) triangles.push([j - 2, j - 1, j], [j - 1, j + 1, j])
    }
    g.parts.push({
      kind: "face",
      id: "trefoil-" + i,
      fill,
      points,
      triangles,
      name: "三叶结 · 第 " + (i + 1) + " 道镶边",
    })
  }
  for (let j = 0; j < 21; j++) {
    g.rod(
      "tie-" + j,
      j % 7 === 0 ? "ochre" : "brass",
      sample(22, (t) => q(j / 21, tau * t)),
    )
  }
}
function centre(g: Bay) {
  g.sphere("sun", "ochre", p(0, 137, 555), 4.6)
  g.ring("orbit", "copper", p(0, 137, 555), 9.44, 1.05, 2)
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4,
      r = i % 2 === 0 ? 12.18 : 8.44
    g.rod("ray-" + i, "pearl", [p(0, 137, 555), p(r * cos(a), 137 + r * sin(a), 555)], 0.89)
  }
  for (let j = 0; j < 3; j++) {
    const w = [-0.32, 0.48, 1.01][j]
    const ring = (r: number, t: number): Point => {
      const x = r * cos(t),
        y = r * sin(t) * cos(w),
        z = r * sin(t) * sin(w),
        b = (j * PI) / 3
      return [0.5 + x * cos(b) - y * sin(b), 137.5 + x * sin(b) + y * cos(b), 555.5 + z]
    }
    const r = 39 + 2.68 * j
    g.rod(
      "circuit-" + j,
      ["teal", "brass", "blue"][j],
      sample(132, (t) => ring(r, t * tau)),
      1.12,
    )
    g.rod(
      "light-" + j,
      j === 1 ? "ochre" : "lamp",
      sample(132, (t) => ring(r + 1.23, t * tau)),
    )
    for (let k = 0; k < 24; k++) {
      const a = (k * PI) / 12
      g.rod("minute-" + j + "-" + k, k % 3 === 0 ? "pearl" : "copper", [
        ring(r - 1, a),
        ring(r + (k % 3 === 0 ? 3.5 : 2), a),
      ])
    }
    const a = j * 2.76 + 0.48
    g.sphere("moon-" + j, "teal", ring(r, a), 3.28)
    g.sphere("pearl-" + j, "lamp", ring(r + 1.18, a), 2.92)
  }
}
function floor(g: Bay) {
  g.box(
    "balcony",
    (x, y, z) => {
      const v = z - 555,
        d = hypot(x, v),
        spoke = radial(24, x, v)
      if (d < 47.82 || d > 56.68) return
      const post = radial(12, x, v) < 1.24
      if (y === 136) {
        if (d < 49 || d > 55.47) return post ? "ochre" : "copper"
        if (d < 50 || d > 54) return "teal"
        if (spoke < 1) return "iron"
        if (d > 51.47 && d < 52.53) return spoke < 3 ? "lamp" : "blue"
        return "ebony"
      }
      if (y > 136) {
        if (d > 55.47 && !(abs(abs(x) - 49) < 6 && z < 542)) return post ? "ochre" : "grille"
        if (d < 49 && spoke >= 2) return "glass"
        return
      }
      if (y === 135) return d < 49 || spoke < 1.31 ? "brass" : "ravine"
      if (spoke < 0.88 || d > 54) return "peacock"
    },
    [-57, 134, 498],
    [57, 137, 612],
    "teal",
    "环廊 · 三叶结",
  )
  for (let i = 0; i < 12; i++) {
    const a = (tau * i) / 12,
      at = (r: number, y: number) => polar(0.5, y + 0.5, 555.5, r, a)
    const id = "seat-" + i
    g.cable(id + "-pier", "basalt", [at(32, 86), at(41, 103), at(54, 134)], 1.39)
    g.rod(id + "-brace", "teal", [at(20, 86), at(41, 103), at(49, 134)], 0.87)
    g.rod(id + "-line", "brass", [at(18, 86), at(40, 103), at(47, 134)])
    g.sphere(id + "-coupler", "copper", at(41, 103), 2.2)
    g.sphere(id + "-signal", "lamp", at(41, 104), 1.8)
  }
  g.ring("stem", "copper", p(0, 87, 555), 32, 1.53)
  g.ring("plate", "peacock", p(0, 86, 555), 20, 1.39)
  g.ring("stage", "lamp", p(0, 88, 555), 18, 1.32)
  g.box(
    "well",
    (x, _y, z) => {
      const r = hypot(x, z - 555)
      if (r < 4 || r > 36) return
      if (notch(8, r) < 0.8) return "copper"
      if (radial(24, x, z - 555) < 1) return r < 19 ? "lamp" : "green"
      return (r < 30 && r > 21) || r < 15 ? "ravine" : "ebony"
    },
    [-36, 86, 519],
    [36, 86, 591],
    "basalt",
    "星仪下盘",
  )
}
export function knot() {
  const g = new Bay()
  floor(g)
  centre(g)
  band(g)
  return g
}
