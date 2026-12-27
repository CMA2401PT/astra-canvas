import type { BuildContext, Fills, Node, Point } from "astra-canvas"
import { Assembly } from "./kit.ts"
import { Garden } from "./gardens.ts"
import { bench } from "./portico.ts"
import { mod } from "./finishes.ts"

const tau = Math.PI * 2
export const display: Fills = {
  heatmap: {
    name: "余热负载与出水温度",
    preview: "azure",
    apply({ local: [x, y, z] }) {
      const h = mod(Math.floor(y) - 22, 10)
      const hot = Math.floor(5 + 1.6 * Math.sin(0.36 * x) + Math.cos(0.16 * x + 0.4))
      const trend = Math.floor(4 + 1.6 * Math.cos(0.34 * x) + 0.7 * Math.sin(0.18 * x))
      const fin = Math.floor(x) % 6 === 0
      if (h === hot) return z > 19 ? "hot" : "gilt"
      if (h === trend) return "pulse"
      if (h < trend) return fin ? "teal" : "azure"
      return fin ? "ocean" : "coal"
    },
  },
  star: {
    name: "神经元核心",
    preview: "pulse",
    apply({ random, uvw: [, v] }) {
      const r = v * 0.5 + random(0)
      return r < 0.24 ? "aegean" : r < 0.77 ? "teal" : r > 1.26 ? "lamp" : "pulse"
    },
  },
}

/** Meridian hoops surround a suspended computing node in the entrance hall. */
function seed() {
  const a = new Assembly("seed")
  const x = 8.5,
    z = 32.5,
    y = 27.5
  a.disk("dais", "ink", x, 19, z, 10, 1)
  a.disk("outer", "gilt", x, 19, z, 9, 1)
  a.disk("rim", "darkOak", x, 19, z, 8, 1)
  a.disk("glass", "basin", x, 19, z, 7, 1)
  a.disk("inner", "froth", x, 19, z, 5, 1)
  a.disk("socket", "brass", x, 20, z, 3, 1)
  a.disk("pupil", "ink", x, 21, z, 2, 1)
  a.disk("crown", "lead", x, 33, z, 8, 1)
  a.disk("iris", "gilt", x, 33, z, 7, 1)
  a.disk("canopy", "oak", x, 33, z, 6, 1)
  a.disk("hanger", "ink", x, 32, z, 2, 1)
  a.line("axis", "teal", [
    [x, 22, z],
    [x, 33, z],
  ])
  a.ball("nucleus", "star", [x, y, z], [2.3, 2.3, 2.3])
  for (let i = 0; i < 3; i++) {
    const angle = 0.42 + (i * tau) / 3
    const points: Point[] = []
    for (let n = 0; n <= 48; n++) {
      const t = (tau * n) / 48
      const X = 5.72 * Math.cos(t),
        Z = 1.67 * Math.sin(t) * (-1) ** i
      const p: Point = [
        x + X * Math.cos(angle) - Z * Math.sin(angle),
        y + 4.93 * Math.sin(t),
        z + X * Math.sin(angle) + Z * Math.cos(angle),
      ]
      points.push(p)
      if (n < 48 && (n + i * 3) % 12 === 0)
        a.ball("synapse-" + i + "-" + n, i === 2 ? "gilt" : "pulse", p, [1.08, 1.08, 1.08])
    }
    a.line("orbit-" + i, i === 0 ? "brass" : i === 1 ? "teal" : "gilt", points)
  }
  return a.group("悬浮星核与三条子午环")
}

function consoleBank(a: Assembly, id: string, x: number, y: number, z: number, w: number) {
  a.box(id + "-shoes", "lead", x, y, z, x + w, y + 1, z + 2)
  a.box(id + "-desk", "oak", x, y + 1, z, x + w, y + 2, z + 3)
  a.box(id + "-rear", "ink", x, y + 2, z, x + w, y + 5, z + 1)
  for (let i = 0; i <= w - 5; i += 5) {
    a.box(id + "-monitor-" + i, "azure", x + i, y + 2, z + 1, x + i + 4, y + 4, z + 2)
    a.box(id + "-graph-" + i, i % 2 === 0 ? "teal" : "gilt", x + 1 + i, y + 3, z + 1, x + 3 + i, y + 4, z + 2)
    a.box(id + "-keys-" + i, "ink", x + 1 + i, y + 2, z + 2, x + 4 + i, y + 3, z + 3)
    a.box(id + "-leg-" + i, "lead", x + 2 + i, y, z + 4, x + 3 + i, y + 1, z + 5)
    a.box(id + "-seat-" + i, "sofa", x + 1 + i, y + 1, z + 3, x + 3 + i, y + 2, z + 5)
    a.box(id + "-back-" + i, "darkOak", x + 1 + i, y + 2, z + 4, x + 3 + i, y + 4, z + 5)
  }
}

function lobby(ctx: BuildContext) {
  const a = new Garden("lobby", ctx.random)
  a.box("backdrop", "ink", -17, 20, 15, 32, 34, 17)
  a.box("chart", "heatmap", -12, 22, 17, 27, 32, 18)
  for (const x of [-16, -14, 28, 30]) {
    a.box("slat-" + x, "oak", x, 20, 17, x + 1, 34, 19)
    a.box("light-" + x, "lamp", x, 22, 18, x + 1, 30, 19)
  }
  a.box("wall", "clear", -19, 20, 29, -18, 34, 52)
  a.box("header", "lead", -19, 31, 18, -18, 34, 52)
  a.box("portal", "ink", -19, 20, 16, -18, 31, 19)
  a.box("fascia", "brass", -19, 29, 19, -18, 31, 29)
  a.box("bench", "darkOak", -11, 20, 19, 26, 21, 21)
  a.box("accent", "gilt", -10, 21, 19, 25, 22, 20)
  a.bed("spring", -16, 20, 32, -6, 43, [[-11, 37, 11]])
  bench(a, "window", -15, 20, 44, 10)
  bench(a, "cherry", -14, 20, 30, 8, -1)
  a.box("pillar", "silk", -3, 20, 27, -1, 33, 29)
  a.box("line", "brass", -3, 20, 29, -1, 33, 30)
  a.box("slits", "lamp", -3, 32, 19, -1, 33, 49)
  a.box("other-slits", "lamp", 17, 32, 19, 19, 33, 49)
  for (const x of [-15, -8, 13, 18]) {
    a.box("panel-" + x, "oak", x, 33, 20, x + 1, 34, 52)
  }
  for (const i of [0, 1]) {
    const x = 30 + i * 9,
      z = 26 - i * 9
    a.disk("table-" + i, "lead", x, 20, z, 1.3, 2)
    a.disk("board-" + i, "oak", x, 22, z, 3.4, 1)
    for (const m of [-1, 1]) {
      a.disk("seat-" + i + "-" + m, "sofa", x + m * 4, 20, z, 1.46, 2)
      a.disk("stool-" + i + "-" + m, "sofa", x, 20, z + m * 4, 1.46, 2)
    }
    a.line("cable-" + i, "ink", [
      [x, 29, z],
      [x, 34, z],
    ])
    a.disk("lantern-" + i, "brass", x, 28, z, 2.2, 1, 1.1)
    a.disk("bulb-" + i, "lamp", x, 27, z, 1.13, 1)
  }
  a.bed("cafe", 33, 20, 34, 40, 41, [[36, 37, 8]])
  return a.group("算法展示厅与茶歇区")
}

function operation(random: BuildContext["random"]) {
  const a = new Garden("operations", random)
  a.box("mat", "lead", -80, 19, 16, -19, 20, 48)
  a.box("partition", "ink", -82, 20, 17, -20, 34, 19)
  a.box("frame", "column", -75, 21, 19, -24, 33, 20)
  a.box("display", "heatmap", -74, 22, 20, -25, 32, 21)
  for (const x of [-79, -23]) {
    a.box("rack-" + x, "rack", x, 20, 19, x + 3, 31, 21)
    a.box("post-" + x, "ink", x, 20, 42, x + 2, 34, 44)
    a.box("light-" + x, "gilt", x + 1, 20, 44, x + 2, 34, 45)
  }
  for (const z of [26, 35]) {
    for (const x of [-73, -43]) consoleBank(a, "bank-" + x + "-" + z, x, 20, z, 15)
    a.box("light-" + z, "lamp", -75, 32, z + 1, -24, 33, z + 2)
    a.box("truss-" + z, "ink", -79, 33, z, -19, 34, z + 3)
  }
  a.box("aisle", "runner", -56, 19, 21, -45, 20, 50)
  for (const x of [-57, -45]) a.box("line-" + x, "teal", x, 19, 23, x + 1, 20, 48)
  a.bed("console", -72, 20, 45, -60, 49, [[-65, 47, -8]])
  a.bed("monitor", -34, 20, 45, -26, 49, [[-29, 47, -7]])
  return a.group("热网调度室")
}

export function publicHall(ctx: BuildContext): Node[] {
  return [lobby(ctx), seed(), operation(ctx.random)]
}
