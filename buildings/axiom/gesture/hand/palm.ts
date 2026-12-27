import type { Fill } from "astra-canvas"
import { curve, sat, xyz, surface } from "../form.ts"
import { brushTip, etching, inkEdge, shade } from "./ink.ts"

// 纵坐标、左右掌缘、骨架高度、掌厚半径、横向转腕量。
type Slice = [number, number, number, number, number, number]
const profile: Slice[] = [
  [251, 426, 428, 155, 1, 0],
  [256, 410, 435, 156, 10, -2],
  [265, 397, 440, 158, 16, -5],
  [274, 388, 444, 158, 18, -6],
  [281, 378, 448, 157, 19, -6],
  [287, 372, 455, 156, 20, -5],
  [292, 371, 465, 155, 21, -4],
  [299, 373, 477, 153, 22, -2],
  [305, 375, 478, 151, 23, 0],
  [320, 381, 472, 145, 24, 2],
  [336, 387, 465, 137, 25, 4],
  [348, 391, 455, 127, 26, 3],
  [358, 393, 450, 116, 26, 1],
  [369, 391, 448, 103, 26, 0],
  [381, 393, 445, 85, 24, -2],
  [392, 398, 441, 62, 18, -3],
  [398, 403, 437, 44, 14, -3],
  [402, 409, 431, 32, 8, -2],
  [403, 419, 421, 28, 1, 0],
]

function section(v: number) {
  let i = 0
  while (i < profile.length - 2 && v > profile[i + 1][0]) i++
  return curve(profile, i + sat((v - profile[i][0]) / (profile[i + 1][0] - profile[i][0])))
}

function oval(u: number, v: number, x: number, y: number, w: number, h: number) {
  return Math.exp(-(((u - x) / w) ** 2 + ((v - y) / h) ** 2))
}

// 掌心下凹。大小鱼际各自隆起，手背留出四束伸肌腱。
function relief(u: number, v: number, front: number) {
  if (front < 0) {
    const spread = 0.65 + (358 - v) / 260
    return front * 2.2 * oval(u, v, 416, 292, 36, 61) * Math.cos((u - 414) / (spread * 2.95))
  }
  return (
    front *
    (11 * oval(u, v, 453, 319, 21, 31) +
      8.7 * oval(u, v, 403, 339, 22, 33) -
      8.4 * oval(u, v, 421, 298, 17, 27) +
      3.8 * oval(u, v, 398, 282, 28, 12) +
      2.1 * oval(u, v, 419, 374, 6, 22))
  )
}

function palm() {
  const mesh = surface(
    "palm",
    "掌弓、鱼际与腕",
    "skin",
    66,
    48,
    (t, f) => {
      const v = 251 + 152 * t,
        [, left, right, h, depth, turn] = section(v)
      const side = Math.cos(2 * Math.PI * f),
        front = Math.sin(2 * Math.PI * f)
      const u = (left + right + (right - left) * side) * 0.5
      return xyz(u, v, h + turn * side + depth * front + relief(u, v, front))
    },
    true,
  )
  for (const row of [0, 66]) {
    const start = row * 48
    for (let i = 1; i < 47; i++) mesh.triangles!.push([start, start + i, start + i + 1])
  }
  return mesh
}

export const arch = palm()
const frontEdge = brushTip(arch)

const crease = etching([
  ["graphite", [385, 316, 0.3], [397, 309, 0.65], [408, 299, 0.75], [417, 287, 0.55], [425, 270, 0.1]],
  ["dusk", [388, 317.5, 0.12], [400, 309.5, 0.48], [406, 304, 0.15]],
  ["steel", [409, 321, 0.1], [415, 303, 0.5], [428, 287, 0.78], [442, 273, 0.28]],
  ["steel", [443, 270, 0.27], [435, 288, 0.74], [431, 306, 0.65], [433, 324, 0.48], [440, 342, 0.14]],
  ["dusk", [418, 313, 0.1], [429, 333, 0.53], [434, 347, 0.22]],
  ["dusk", [398, 309, 0.1], [414, 321, 0.43], [427, 337, 0.12]],
  ["graphite", [393, 355, 0.15], [401, 367, 0.5], [411, 372, 0.76], [424, 369, 0.88], [436, 355, 0.24]],
  ["graphite", [438, 363, 0.3], [447, 357, 0.6], [454, 349, 0.25]],
  ["steel", [430, 381, 0.06], [435, 363, 0.5]],
  ["steel", [444, 282, 0.27], [454, 287, 0.73], [457, 294, 0.24]],
  ["dusk", [390, 285, 0.42], [400, 285, 0.4], [404, 287, 0.15]],
  ["shine", [396, 311, 0.1], [404, 305, 0.56], [412, 296, 0.15]],
  ["shine", [436, 312, 0.14], [439, 325, 0.59], [442, 331, 0.1]],
])

export const skin: Fill = {
  name: "手掌的骨相和掌纹",
  preview: "satin",
  apply({ local: [x, y, z], distance }) {
    const depth = frontEdge(x, y, z)
    if (distance > 0.566 && depth > 1.02) return
    const u = x + 418,
      v = z + 350,
      [, left, right, h, , turn] = section(v)
    const s = (2 * u - left - right) / (right - left)
    const front = Math.sqrt(Math.max(0, 1 - s * s))
    const edge = Math.min(u - left, right - u)
    const rim = inkEdge(depth)
    if (rim && edge < 0.98 && !(u < 398 && v < 295) && !(u > 448 && v > 288 && v < 309)) return rim
    if (y < h + turn * s) {
      const spread = 0.65 + (358 - v) / 260
      const tendons = oval(u, v, 416, 292, 36, 61) * Math.cos((u - 414) / (spread * 2.95))
      const wrist = 1.6 * oval(u, v, 420, 384, 32, 21)
      return shade(4.3 + 3.6 * front + tendons - wrist, u, v, 0.82)
    }
    const line = crease(u, v)
    if (line) return line
    const wrist = sat((v - 349) / 35)
    const knuckles = oval(u, v, 401, 265, 44, 31)
    const arch = oval(u, v, 420, 293, 17, 27)
    const pads = oval(u, v, 449, 310, 17, 25) + oval(u, v, 407, 339, 21, 22)
    const level =
      4.65 +
      3.9 * front -
      2.6 * knuckles -
      1.52 * arch +
      1.16 * pads -
      3.48 * wrist +
      1.1 * oval(u, v, 382, 291, 15, 23) -
      0.68 * oval(u, v, 414, 366, 29, 7)
    return shade(level, u, v, 0.65 + 1.17 * knuckles + 0.53 * wrist)
  },
}
