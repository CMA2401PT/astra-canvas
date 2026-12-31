import type { Point } from "astra-canvas"
import { Joinery, seq, tau } from "../craft.ts"
import { bead, rim, seam, spline, sweep, thread, weave } from "./tailor.ts"

function boot(g: Joinery, side: number) {
  const x = -3.5 * side, z = 3 * side
  const tilt = side > 0 ? .025 : -.22
  const sole = weave(g, "foot", "cordovan", 16, 20, (t, a) => {
    const [y, off, l, w] = spline([
      [.08, 1.45, 3.69, 1.57], [.71, 1.45, 3.74, 1.68], [1.62, 1.27, 3.59, 1.71],
      [2.13, .79, 2.97, 1.61], [2.62, .22, 2.2, 1.48], [3.48, .07, 1.7, 1.39]
    ], t)
    const dx = off + l * Math.cos(a)
    return [x + dx, y, z + Math.sin(a) * w + dx * tilt]
  })
  thread(g, "sole", "onyx", rim(sole, .1), .32, .48)
  const leg = sweep(g, "leg", "onyx", [
    [x + .09, 2.46, z, 1.87, 1.49], [x, 4.01, z, 1.49, 1.34], [.85 * x, 6.74, z, 1.54, 1.42],
    [.69 * x, 11.94, z, 2.02, 1.77], [.62 * x + .63, 15.04, z, 2.02, 1.79], [.5 * x + 1.14, 18.95, z, 1.97, 1.8],
    [.29 * x, 24.49, z, 2.8, 2.31], [-.83, 33.4, z * .83, 2.86, 2.39],
  ], { ripple: .029, sides: 24 })
  thread(g, "ankle", "cordovan", rim(leg, .16), .38)
  thread(g, "turn", "cordovan", rim(leg, .58), .49)
  thread(g, "piping", "thread", rim(leg, .564), .19, .09)
  bead(g, "buckle", "gold", [x + .51, 4.24, z + side * 1.43], [.56, .5, .25])
}

function train(g: Joinery) {
  // 十二片下摆沿风向掀起，前中短，后身向两侧错开。
  const drape = (t: number, angle: number): Point => {
    const v = 1 - t, f = v ** 1.49
    const a = angle + .28 * Math.sin(2.7 * v) + .16 * v
    const folds = (.07 + v * .062) * Math.cos(10 * angle + 1.91 * v) + .049 * Math.sin(6 * angle - v * 3)
    const billow = .76 * Math.sin(4 * angle + v * 5) * f
    const w = 1 + folds
    const z = (4.53 + 6.93 * v + 1.4 * f) * Math.sin(a) * w + billow
    const knee = 2.06 * Math.sin(v * 2.07) * Math.max(0, Math.cos(a)) ** 3 * (1 - Math.sin(a) * .42)
    const x = knee + (3.66 + 12.31 * f) * Math.cos(a) * w - .87 - 10.65 * f + z * .165 + billow
    const length = 25.3 + 7.42 * Math.cos(a) + 2.11 * Math.sin(5 * a + .8) + 1.77 * Math.cos(3 * a)
    return [x, 42.12 - v * length, z]
  }
  weave(g, "skirt", "navy", 18, 54, drape)
  thread(g, "hem", "braid", rim(drape, 0, 60), .23, .687)
  thread(g, "hem-inset", "thread", rim(drape, 1 / 18, 54), .092, .032)
  for (let i = 0; i < 10; i++) {
    const a = i * tau / 10
    thread(g, "pleat-" + i, i % 2 ? "thread" : "braid", seam(drape, a, 14), i % 2 ? .084 : .116, i === 3 || i === 7 ? .575 : .08)
  }
  for (const side of [-1, 1]) {
    const k = g.group(side < 0 ? "far" : "near")
    const tail = sweep(k, "coat-tail", side < 0 ? "lining" : "tide", [
      [-3, 40.64, 2.74 * side, 1.8, 1.91], [-5.31, 35.74, 5.02 * side, 2.25, 2.94], [-11.87, 31.17, 6.14 * side, 2.92, 3.53],
      [-16.1, 28.12, 5.8 * side, 3.82, 4.51], [-24.4, 26.6, 5.4 * side, 3.73, 4.36],
      [-30, 24.22, 5.1 * side, 2.71, 3.43], [-35.13, 19.97, 6.27 * side, .36, 1.11]
    ], { ripple: .092, sides: 22 })
    thread(k, "edge", "braid", seam(tail, .53 * side, 24), .159, .643)
    thread(k, "piping", "thread", seam(tail, 2.53 * side, 20), .115, .06)
    thread(k, "inner", "indigo", seam(tail, 1.37 * side), .36, .56)
  }
}

function bodice(g: Joinery) {
  const jacket = weave(g, "bodice", "navy", 24, 40, (t, a) => {
    const [x, y, w, d] = spline([
      [-1.18, 40.74, 3.74, 4.62], [-.94, 42.92, 3.54, 4.35], [-.58, 46.5, 4.25, 5.01],
      [.05, 50.1, 4.97, 5.56], [.12, 52.1, 5.26, 5.99], [-.56, 54.84, 4.44, 6.81],
      [-.71, 56.24, 3.77, 7.24], [-.61, 57.74, 3.12, 5.95], [-.25, 58.94, 2.41, 3.47],
    ], t)
    const pleat = 1 + .032 * Math.sin(11 * a + t * 6) + .019 * Math.cos(8 * a - t * 4)
    const z = d * Math.sin(a) * pleat
    return [x + (w * Math.cos(a)) * pleat + .17 * z, y, z]
  })
  for (const [i, a] of [0, .82, 1.32, 2.22, Math.PI, -2.22, -1.32, -.82].entries()) {
    thread(g, "dart-" + i, i === 0 ? "braid" : "thread", seam(jacket, a, 16), i === 0 ? .194 : .117, i === 0 ? .32 : .14)
  }
  for (let i = 1; i < 7; i++) {
    bead(g, "button-" + i, "braid", jacket(.08 + i * .109, .154), [.29, .27, .27])
  }
  thread(g, "yoke", "braid", seq(25, t => {
    const a = 1.33 + t * 3.63
    return jacket(.55 + .22 * Math.abs(2 * t - 1), a)
  }), .146, .214)
  const collar = sweep(g, "collar", "indigo", [
    [-.24, 57.28, 0, 3.72, 4.29], [-.39, 59.71, 0, 3.14, 3.24], [-.25, 61.61, 0, 3.54, 3.74]
  ], { sides: 26 })
  thread(g, "collar-edge", "braid", rim(collar, 1, 24), .171, .677)
  thread(g, "back-seam", "thread", seam(collar, Math.PI), .151)
  const belt = sweep(g, "belt", "onyx", [
    [-1.06, 40.68, 0, 4.34, 5.43], [-.82, 41.59, 0, 4.26, 5.24], [-.71, 42.76, 0, 4.05, 5.14],
  ])
  for (const t of [0, 1]) thread(g, "belt-edge-" + t, "thread", rim(belt, t, 24), .123, .11)
  for (let i = 0; i < 12; i++) {
    bead(g, "rivet-" + i, "braid", belt(.51, i * tau / 12), [.23, .23, .23])
  }
  thread(g, "buckle", "braid", seq(8, t => [3.54, 41.63 + .83 * Math.sin(tau * t), 1.14 * Math.cos(tau * t)]), .247, .39)
}

function scarf(g: Joinery) {
  const wrap = sweep(g, "wrap", "silk", [
    [-.16, 57.35, 0, 4.31, 4.16], [-.37, 58.52, 0, 4.2, 4.48], [-.57, 59.9, 0, 3.71, 3.83],
  ], { ripple: .08, sides: 32 })
  thread(g, "fold", "wine", rim(wrap, .62, 28), .26, .37)
  thread(g, "edge", "scarlet", rim(wrap, .96, 28), .14, .18)
  g.oval("knot", "silk", [-3.78, 58.82, 2.48], [1.93, 1.65, 1.59])
  const streamer = sweep(g, "streamer", "silk", [
    [-3.9, 58.43, 2.83, .86, 1.41], [-7.5, 54.9, 4.84, 1.59, .94], [-12.7, 53.36, 6.6, 1.63, .85],
    [-19.46, 54.65, 7.5, 1.67, .74], [-26.53, 52.67, 8.49, 1.42, .81], [-32.3, 48.31, 9.42, 1.71, .72],
    [-38.7, 47.1, 11.34, .84, .67], [-41.1, 47.92, 11.77, .18, .29]
  ], { ripple: .039, sides: 18, twist: .73 })
  thread(g, "streamer-lit", "scarlet", seam(streamer, .27, 22), .216, .29)
  thread(g, "streamer-shadow", "wine", seam(streamer, 2.41, 22), .29, .327)
  const tail = sweep(g, "tail", "wine", [
    [-4.31, 58.08, 2.61, .68, 1.16], [-8.7, 51.4, 3.23, .96, 1.18], [-15.91, 49.11, 4.11, .89, 1.1],
    [-19.6, 46.85, 4.58, 1.12, 1.3], [-24.81, 43.21, 5.9, 1.25, 1.23], [-31.64, 43.88, 6.29, .65, 1.1],
    [-35.71, 42.4, 7.25, .16, .19]
  ], { ripple: .031, sides: 14, twist: -.42 })
  thread(g, "tail-lit", "silk", seq(20, t => tail(.96 * t, .84)), .34, .321)
}

export function coat(g: Joinery) {
  boot(g.group("l"), -1)
  boot(g.group("r"), 1)
  train(g.group("train", undefined, "风中的衣摆"))
  bodice(g.group("coat", undefined, "盘金线"))
  scarf(g.group("scarf", undefined, "朱砂红巾"))
}
