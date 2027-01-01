import type { Point } from "astra-canvas"
import { offset } from "@/shared/lib/joinery.ts"

// 雪谷局部 X=0 是西岛中线。旧窗和两张座位从初春号平移而来，朝向仍然是南。
export const island: Point = [-467, 0, 0]
const originalWindow: Point = [56.5, 117, -403.5]
const cabinShift: Point = [-28, 0, 243]
export const leftSeat = offset(originalWindow, cabinShift)
export const rightSeat = offset(leftSeat, [-1.08, 0, 0])
export const porch: Point = [38, 116, -161]
export const inlet: Point = [202, 12, 92]
export const headwater: Point = [-46, 0, 72]
export const gallery: Point = [72, 18, 32]
export const wind: Point = [68, 46, -68]
export const crown: Point = [-146, 41, 58]
export const riverGate: Point = [129, 22, 76]

// 走向以脚点为准。接续两段路时保留水平平台，便于换向。
export const groundPath: Point[] = [
  inlet, [191, 12, 92], [163, 17, 90], [141, 21, 80], riverGate,
  [110, 24, 72], [71, 24, 72], [43, 24, 72],
]
export const highPath: Point[] = [
  riverGate, [128, 22, 68], [138, 26, 42], [130, 31, 14], [107, 36, -7], [88, 41, -16],
  [71, 44, -39], [68, 49, -56], [68, 49, -60], [81, 49, -62],
  [105, 61, -76], [114, 73, -96], [106, 85, -118], [88, 96, -130],
  [69, 106, -134], [51, 116, -143], [45, 116, -155], [44, 116, -161], porch,
]
