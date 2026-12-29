import type { Point } from "astra-canvas"
import type { Frame } from "../machine.ts"

// 轴线从带轮芯反求，+s 从飞轮向正时盖。截面始终垂直于轴线。
export const output: Point = [0, 252, 485]
export const slope = 0.6
const incline = Math.atan(slope)
const c = Math.cos(incline)
const sn = Math.sin(incline)
const rearZ = 218
const origin: Point = [0, output[1] + slope * (rearZ - output[2]), rearZ]

// 规范空间等距分跨。u = s / driveEnd，倍率按 u² 增长，真实弧长是倍率的积分。
export const rear = 0
export const driveEnd = 261
const farScale = 0.6
const nearScale = 1.16
const growth = (nearScale - farScale) / driveEnd ** 2
export const scale = (s: number) => farScale + growth * s ** 2
export const arcLength = (s: number) => s * (farScale + (growth * s ** 2) / 3)

export const galleryPoint: Frame = (x, y, t) => [x, origin[1] + sn * t + c * y, origin[2] + c * t - sn * y]

export const shaftFrame: Frame = (x, y, s) => {
  const k = scale(s)
  return galleryPoint(x * k, y * k, arcLength(s))
}

// 反投影采样点，让车纹、铣纹和高光在各自的轴颈与锤面上定位。
export function shaftLocal([x, y, z]: Point): Point {
  const dy = y - origin[1]
  const dz = z - origin[2]
  const t = sn * dy + c * dz
  let s = t / farScale
  for (let i = 0; i < 4; i++) s -= (arcLength(s) - t) / scale(s)
  const k = scale(s)
  return [x / k, (c * dy - sn * dz) / k, s]
}

// 第二道轴瓦落在两侧缸裙最窄处，回转的锤头分居窄口两边。
export const mainStations = [15, 69, 123, 177, 231]
export const mainRadius = 19
export const mainWidth = 18
export const pinRadius = 16
export const throwRadius = 34
export const webWidth = 10
export const counterweightRadius = 65
export const basePhase = 25

// 油道作为通行空间保持世界净宽，用真实弧长布置八站。斜踏面在花键端接平。
export const galleryPose = { translate: origin, rotate: [(-incline * 180) / Math.PI, 0, 0] as Point }
export const galleryLength = arcLength(driveEnd)
export const oilRadius = 9.5
export const boreRadius = (s: number) => oilRadius / scale(s)
export const passageFloor = 192.5
export const passageEnd = 424
const tip = shaftFrame(0, 0, driveEnd)

// 踏板饰条在世界竖向刚好占一格，避免同一级出现两种踏面标高。
export const tread = c
export const galleryFloor = (passageFloor - tip[1]) / c
export const passageStart = tip[2] - sn * galleryFloor
export const outletY = passageFloor + 5
