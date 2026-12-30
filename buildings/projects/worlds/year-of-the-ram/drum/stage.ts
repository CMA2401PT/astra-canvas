import type { Point } from "astra-canvas"

// 按舞台正面计。u 顺台口向右，v 伸向玩家，(5, -5) 对准鼓轴。
// 圆鼓直接在格心计算，避免 45 度重采样让鼓面上窄笔画断开。
export const q = Math.SQRT1_2
export function floorPoint(u: number, y: number, v: number): Point {
  return [5 + (u - v) * q, y, -5 + (u + v) * q]
}
export function anchor(u: number, y: number, v: number): Point {
  const [x, , z] = floorPoint(u, y, v)
  return [Math.round(x), y, Math.round(z)]
}
export function stagePlane(x: number, z: number) {
  return { u: (x + z) * q, v: (z - x + 10) * q }
}
