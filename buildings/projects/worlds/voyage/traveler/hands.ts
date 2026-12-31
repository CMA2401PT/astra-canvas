import type { Point } from "astra-canvas"
import { Joinery, offset, seq } from "../craft.ts"
import { bead, mul, rim, seam, sweep, thread, type Section } from "./tailor.ts"

const blend = (p: Point, q: Point, t: number) => offset(mul(p, 1 - t), mul(q, t))

// 铜轴自指根连续穿至指尖，瓷壳在每一处能弯折的地方断开。
function finger(g: Joinery, joints: Point[], width: number) {
  thread(g, "pin", "bronze", joints, width * .62, width * 1.52)
  for (let i = 0; i < joints.length - 1; i++) {
    const a = joints[i], b = joints[i + 1], r = width * (1 - i * .07)
    const start = blend(a, b, i ? .21 : .19), end = blend(a, b, i === joints.length - 2 ? 1 : .77)
    bead(g, "joint-" + i, "gold", a, [r, r * .96, r])
    thread(g, "plate-" + i, "bisque", [start, end], r * .96, r * 1.47)
    bead(g, "rivet-" + i, "thread", offset(a, [0, 0, r * .86]), [.111, .111, .08])
  }
}
function joint(g: Joinery, wrist: Point) {
  bead(g, "bone", "bronze", wrist, [1.19, 1.22, 1.24])
  bead(g, "pivot", "gold", offset(wrist, [0, 0, .91]), [.74, .73, .33])
  bead(g, "axis", "steel", offset(wrist, [0, 0, 1.15]), [.37, .39, .19])
  bead(g, "core", "braid", offset(wrist, [0, 0, 1.28]), [.14, .14, .09])
}

function shade(g: Joinery) {
  const forearm = sweep(g, "forearm", "bisque", [
    [13.25, 63.28, -8.34, 1.81, 1.8], [12.55, 67.07, -4.84, 1.69, 1.61], [10.99, 70.41, -2.18, 1.31, 1.32]
  ], { sides: 20 })
  thread(g, "socket", "thread", rim(forearm, .986), .119, .045)
  thread(g, "plating", "braid", seq(8, t => forearm(.5 + .483 * t, 1.16 + .44 * t)), .077, .042)
  joint(g, [10.7, 70.78, -1.96])
  const hand = sweep(g, "palm", "bisque", [
    [10.38, 71.06, -1.77, .95, 1.38], [9.62, 71.66, -1.41, 1.09, 1.7], [8.62, 72.1, -.66, .85, 2.13],
    [7.55, 72.35, -.19, .56, 1.99],
  ], { sides: 22 })
  thread(g, "palm-edge", "thread", seam(hand, 2.48, 8), .064)
  for (let i = 0; i < 4; ++i) {
    const z = -.19 + (i - 1.5) * .968, x = [7.15, 7.35, 7.84, 8.57][i]
    const d = [3.39, 3.69, 3.8, 3.28][i], rise = [.02, .2, .05, -.18][i]
    const p: Point = [x, 72.41 + rise, z], q: Point = [x - d, 72.24 + rise, z + .89 + i * .18]
    finger(g.group("finger-" + i), [
      p, offset(blend(p, q, .4), [0, .24, .17]), offset(blend(p, q, .72), [0, .18, .15]), q
    ], i === 3 ? .409 : .471)
  }
  finger(g.group("thumb"), [
    [8.78, 71.49, -2.27], [7.82, 70.42, -2.16], [6.57, 70.16, -1.85], [5.51, 70.43, -1.39]
  ], .554)
}

function rest(g: Joinery) {
  sweep(g, "forearm", "bisque", [
    [8.71, 38.15, 8.21, 1.65, 1.52], [11.84, 36.12, 8.26, 1.43, 1.41], [13.3, 35.53, 8.35, 1.22, 1.33]
  ])
  joint(g, [13.66, 35.42, 8.42])
  const hand = sweep(g, "palm", "bisque", [
    [13.97, 35.39, 8.44, .95, 1.32], [15.22, 35.49, 8.45, 1.16, 1.73],
    [16.63, 35.22, 8.4, 1.06, 2.07], [17.36, 34.98, 8.31, .71, 2.01],
  ])
  thread(g, "palm-edge", "thread", seam(hand, 1.42, 8), .076)
  for (let i = 0; i < 4; i++) {
    const z = 8.37 + (i - 1.5) * 1.02, x = [17.35, 17.63, 17.42, 16.83][i]
    const length = [1, .98, .91, .83][i]
    finger(g.group("finger-" + i), [
      [x, 34.98, z], [x + 1.35 * length, 34.62, z + .037 * i],
      [x + 2.11 * length, 33.56, z + .05 * i], [x + 2.37 * length, 32.27, z + .043 * i],
    ], i === 3 ? .427 : .49)
  }
  finger(g.group("thumb"), [
    [14.76, 35.17, 7.13], [15.59, 34.91, 6.13], [16.55, 34.29, 5.68], [16.72, 33.42, 5.72]
  ], .57)
}

function cuff(g: Joinery, sleeve: Section, t: number) {
  thread(g, "binding", "braid", rim(sleeve, 1, 24), .185, .705)
  thread(g, "edge", "thread", rim(sleeve, .968, 24), .094)
  thread(g, "inset", "braid", rim(sleeve, t, 24), .138, .116)
  thread(g, "inset-back", "thread", rim(sleeve, t - .033, 24), .108)
  thread(g, "split", "thread", seq(11, r => sleeve(1 - r * (1 - t), 1.01)), .104)
  bead(g, "button", "gold", sleeve(t - .06, 1.01), [.35, .38, .34])
}
function raisedSleeve(g: Joinery) {
  const sleeve = sweep(g, "upper", "indigo", [
    [-1.46, 55.11, -5.69, 2.22, 2.8], [1.37, 55.88, -6.11, 3.17, 3.08], [5.61, 57.32, -6.48, 2.87, 2.73],
    [9.08, 58.96, -6.46, 2.67, 2.63], [11.96, 60.8, -6.07, 2.81, 2.54], [13.07, 62.77, -5.56, 2.41, 2.26],
    [13.05, 64.56, -4.21, 2.85, 2.49], [12.68, 66.12, -2.87, 3.54, 3.18],
  ], { ripple: .065, sides: 24 })
  thread(g, "seam", "thread", seam(sleeve, -.84, 21), .146, .21)
  const shoulder = sweep(g, "shoulder", "navy", [
    [-1.21, 55.44, -5.14, 2.95, 3.09], [.88, 55.96, -6.08, 3.61, 3.42], [4.43, 57.29, -6.48, 3.58, 3.51],
  ], { ripple: .04, sides: 24 })
  thread(g, "shoulder-edge", "thread", rim(shoulder, 1, 24), .134, .74)
  cuff(g, sleeve, .764)
}
function lowSleeve(g: Joinery) {
  const sleeve = sweep(g, "upper", "navy", [
    [.54, 56.12, 5.86, 2.82, 2.89], [.79, 52.29, 7.08, 2.96, 2.82], [.99, 48.38, 7.59, 2.63, 2.43],
    [1.23, 45.21, 7.91, 2.75, 2.79], [1.91, 42.89, 8.19, 2.66, 2.64], [4.37, 41.04, 8.24, 2.74, 2.52],
    [7.42, 39.07, 8.34, 2.82, 2.64], [10.1, 37.53, 8.38, 3.04, 2.81], [12.07, 36.35, 8.43, 3.74, 3.45],
  ], { ripple: .055, sides: 26 })
  thread(g, "seam", "thread", seam(sleeve, .94, 21), .105, .135)
  const shoulder = sweep(g, "shoulder", "tide", [
    [.32, 58.42, 5.63, 1.29, 1.32], [.51, 57.26, 6.35, 2.84, 2.78], [.72, 55.63, 6.71, 3.52, 3.38],
    [.81, 52.53, 7.06, 3.41, 3.59], [.69, 50.81, 7.26, 3.69, 3.79]
  ], { ripple: .021, sides: 24 })
  thread(g, "shoulder-edge", "braid", rim(shoulder, 1, 24), .141, .675)
  thread(g, "shoulder-inset", "thread", rim(shoulder, .934, 24), .083)
  thread(g, "stripe", "thread", seam(shoulder, 1.78, 15), .147, .23)
  cuff(g, sleeve, .789)
}

export function gesture(g: Joinery) {
  raisedSleeve(g.group("raised", { translate: [1.24, 0, 1.16] }, "左袖"))
  lowSleeve(g.group("low", undefined, "右袖"))
  shade(g.group("shade", { translate: [1.24, 0, 4.16] }, "遮日"))
  rest(g.group("rest", undefined, "扶栏"))
}
