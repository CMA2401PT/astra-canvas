import type { Part, Point } from "astra-canvas"

export const tau = Math.PI * 2
export function box(id: string, center: Point, size: Point, fill: string, params?: Record<string, number>): Part {
  return { id, kind: "box", center, size, fill, params }
}
export function disc(
  id: string,
  y: number,
  radius: number,
  height: number,
  fill: string,
  params?: Record<string, number>,
): Part {
  return { id, kind: "cylinder", center: [0, y + height / 2, 0], radius, height, fill, params }
}
