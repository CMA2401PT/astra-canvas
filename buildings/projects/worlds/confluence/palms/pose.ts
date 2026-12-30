import type { Point } from "astra-canvas"
import { type Bone, add, curve, frame, mix, pulse, ribbon, spow, unit } from "./forms.ts"

// 按向上摊开的手掌记录骨架。建造时把陶手镜像到湖的西侧。
// 每一截依次为轴心、横向半宽、掌背半厚。拇指自己的旋转轴指向掌根。
export interface Digit {
  id: string
  label: string
  path: Bone[]
  across: Point
  joints: number[]
  nailAngle: number
}

export const digits: Digit[] = [
  {
    id: "thumb",
    label: "拇指",
    across: [0.73, -0.8, 0.1],
    nailAngle: -1.43,
    joints: [4.3, 7.2],
    path: [
      [79, 109, -30, 21, 22],
      [97, 129, -35, 25, 26],
      [113, 149, -29, 25, 26],
      [128, 166, -18, 23, 24],
      [136, 177, -2, 21, 22],
      [138, 180, 19, 20, 21],
      [135, 178, 35, 18.7, 19.3],
      [130, 173, 49, 18.1, 18],
      [123, 168, 61, 15.1, 15.4],
      [116, 165, 69, 13.8, 14.4],
      [110, 164, 73, 10.4, 10.4],
      [106.5, 164, 75, 6, 6],
      [105, 164, 76, 0.8, 0.8],
    ],
  },
  {
    id: "index",
    label: "食指",
    across: [1, 0.1, 0.42],
    nailAngle: 1.23,
    joints: [1, 3.05, 5.1],
    path: [
      [80, 130, 17, 16, 17],
      [86, 133, 35, 14.4, 14.1],
      [90, 136, 52, 12.4, 12.4],
      [92, 143, 67, 13.2, 13],
      [91, 151, 78, 11.4, 11.5],
      [88, 161, 84, 11.8, 11.8],
      [81, 170, 87, 10.7, 10.5],
      [77, 175, 88, 8.6, 8.7],
      [74.5, 177.5, 88, 5.6, 5.2],
      [73.5, 178.5, 88, 0.9, 0.9],
    ],
  },
  {
    id: "middle",
    label: "中指",
    across: [1, 0.11, 0.23],
    nailAngle: 1.25,
    joints: [1, 3.15, 5.1],
    path: [
      [57, 123, 9, 15, 17],
      [61, 123, 28, 14.3, 13.8],
      [64, 125, 48, 12, 12.7],
      [65, 130, 67, 13.1, 13],
      [64, 139, 80, 11.3, 11.7],
      [61, 150, 88, 11.7, 11.5],
      [57, 161, 92, 10.5, 10.7],
      [54, 166, 93, 8.3, 8.6],
      [52, 169, 93, 5, 5],
      [51, 170, 93, 1, 1],
    ],
  },
  {
    id: "ring",
    label: "无名指",
    across: [1, 0.08, 0.16],
    nailAngle: 1.32,
    joints: [1, 3.12, 5],
    path: [
      [35, 121, -3, 15, 17],
      [36, 118, 15, 13.9, 13.2],
      [38, 118, 34, 11.6, 11.8],
      [39, 122, 52, 12, 12.4],
      [38.5, 128, 66, 10.5, 11],
      [36, 138, 77, 10.6, 11.2],
      [33, 150, 84, 9.7, 9.9],
      [31, 156, 86, 7.3, 8.1],
      [30, 159.5, 87, 4.6, 4.5],
      [29, 161, 87.5, 1, 1],
    ],
  },
  {
    id: "little",
    label: "小指",
    across: [1, 0.08, 0],
    nailAngle: 1.45,
    joints: [1, 3, 5.1],
    path: [
      [16, 121, -12, 12.5, 14],
      [14, 117, 7, 12, 11],
      [13, 114, 23, 10, 10],
      [12.5, 117, 39, 10.5, 10.5],
      [12.5, 122, 51, 9.3, 9.5],
      [12, 133, 62, 9.3, 9.6],
      [11, 145, 70, 8.5, 8.6],
      [10, 151, 73, 7, 7],
      [10, 154, 74, 4, 4],
      [10, 155, 74.5, 1, 1],
    ],
  },
]

export const finger = (digit: Digit, t: number) => frame(digit.path, digit.across, t)

// 甲缘稍枕在指身上，靠近前端时仍保持甲片的宽度。
export function nailBed(digit: Digit, u: number, v: number, offset = 0) {
  const n = digit.path.length - 1
  const start = n - (digit.id === "thumb" ? 3.64 : 3.44)
  const q = 2 * v - 1
  const t = mix(start + 0.26 * q * q, n - 1.69 - 0.19 * q ** 4, u)
  const f = finger(digit, t)
  const halfWidth = digit.id === "thumb" ? 8.4 : digit.id === "little" ? 5.16 : 6
  const a = Math.asin(Math.max(-0.91, Math.min(0.91, (q * halfWidth) / f.w)))
  return f.round(digit.nailAngle + a, offset + 1.19 + 0.11 * q * q)
}

export function nail(digit: Digit, fill: string, offset = 0) {
  return ribbon(digit.id + "-nail", fill, 9, 10, (u, v) => nailBed(digit, u, v, offset))
}

// X、Y、Z、腕宽及厚度的半径、旋前角、横弓高、腕屈角。
// 先沿前臂往上，再逐步翻到掌心朝上。末段横向张开连到四个掌指关节。
const stations: number[][] = [
  [151, -5, -47, 45, 39, 0.98, 0, 0],
  [148, 9, -47, 43, 37, 0.98, 0, 0.19],
  [140, 27, -45, 40, 33, 0.98, 0, 0.39],
  [128, 48, -41, 37, 30, 0.98, 0, 0.57],
  [116, 67, -37, 35, 27, 0.95, 0, 0.71],
  [105, 81, -33, 36, 26, 0.92, 0.03, 0.84],
  [94, 96, -28, 44, 28, 0.82, 0.06, 0.94],
  [81, 109, -23, 52, 29, 0.74, 0.1, 1.04],
  [71, 117, -15, 56, 26, 0.64, 0.13, 1.17],
  [62, 123, -6, 57, 24, 0.56, 0.14, 1.33],
  [53, 125, 5, 55, 21, 0.5, 0.13, 1.52],
  [49, 124, 15, 51, 17, 0.48, 0.13, 1.62],
  [48, 123, 20, 46, 13, 0.44, 0.12, 1.68],
  [48, 123, 24, 34, 8, 0.42, 0.12, 1.71],
  [50, 123, 26, 22, 4, 0.4, 0.12, 1.73],
  [55, 123, 28, 4, 1, 0.4, 0.12, 1.75],
]
export const lastStation = stations.length - 1
export function wrist(t: number) {
  const [x, y, z, w, d, rot, tilt, sweep] = curve(stations, t)
  const U = unit([Math.cos(rot), tilt, Math.sin(rot)])
  const V = unit([Math.cos(sweep) * Math.sin(rot), Math.sin(sweep), -Math.cos(sweep) * Math.cos(rot)])
  const center: Point = [x, y, z]
  return { center, U, V, w, d }
}

export function palm(t: number, a: number, depth = 0, sculpt = true) {
  const { center, U, V, w, d } = wrist(t)
  const side = spow(Math.cos(a), 0.89),
    front = spow(Math.sin(a), 0.89)
  const bulge =
    (8 * pulse(side, 0.52, 0.4) * pulse(t, 8, 1.6) - 7 * pulse(side, 0, 0.48) * pulse(t, 9, 2)) *
    Math.max(front, 0)
  const tendons = sculpt ? pulse(t, 8.2, 2.7) * Math.min(front, 0) * Math.cos(13 * (side - 0.28)) : 0
  const arch = 6 * pulse(t, 10, 3) * side ** 2
  const thenar = 25.3 * pulse(t, 7.47, 1.36) * pulse(side, 0.13, 0.82) * Math.max(front, 0) ** 0.66
  const web = pulse(t, 9, 1.9) * pulse(side, 0.96, 0.24)
  return add(add(add(center, U, (w + depth) * side), V, (d + depth) * front + tendons + bulge), [
    23 * web,
    arch + thenar + 23 * web,
    22 * web - 0.39 * thenar,
  ])
}
