import type { Point } from "astra-canvas"
import type { Frame } from "../machine.ts"

// 局部 +Z 沿主轴，从飞轮端向正时盖每前进四格升一格。轴瓦、油道和相机用同一基准。
const origin: Point = [0, 148, 212]
const incline = Math.atan(1 / 4)
const c = Math.cos(incline)
const s = Math.sin(incline)
export const crankPose = { translate: origin, rotate: [(-incline * 180) / Math.PI, 0, 0] as Point }
export const shaftFrame: Frame = (x, y, t) => [x, origin[1] + c * y + s * t, origin[2] - s * y + c * t]

// 法兰中心线起于世界 Z≈204。每跨扣掉一整道主轴颈和两片臂，留下 12、13、14、15 格销面。
export const rear = -8
export const driveEnd = 198
export const mainStations = [5.5, 45.5, 86.5, 128.5, 171.5]
export const mainRadius = 17.5
export const mainWidth = 12
export const pinRadius = 16
export const throwRadius = 31
export const webWidth = 8
export const counterweightRadii = [54, 59, 64, 68]
export const basePhase = 25

// 花键后的过渡套在世界 Z=408 竖直收口，接平直的序厅连廊。
export const passageFloor = 192.5
export const passageStart = 408
export const passageEnd = 424
export const exitStation = (y: number) => (passageStart - origin[2] + s * y) / c
export const oilRadius = 9.5
export const outletY = shaftFrame(0, 0, exitStation(0))[1]
export const outletHeight = oilRadius / c
export const galleryFloor = (passageFloor - outletY) * c
