import { place, type Building, type Node, type Point, type Sample, type Transform } from "astra-canvas"

// 本组的原点始终是地砖 (0, 0, 0)。沿它的中心转向，保留单数轴线。
export function face(x: number, y: number, z: number, rotate = 0): Transform {
  return {
    rotate,
    translate: [x + +(rotate === -90 || rotate === 180), y, z + +(rotate === 90 || rotate === 180)],
  }
}

export function sit(
  id: string, building: Building, x: number, y: number, z: number,
  turn = 0, params?: Record<string, number>, seed?: number,
) {
  return place(id, building, { transform: face(x, y, z, turn), params, seed })
}

// 两端的格子都算在内。
export function box(id: string, fill: string, at: Point, to = at, params?: Record<string, number>): Node {
  return {
    id, kind: "box", fill, params,
    center: [(at[0] + to[0] + 1) / 2, (at[1] + to[1] + 1) / 2, (at[2] + to[2] + 1) / 2],
    size: [Math.abs(to[0] - at[0]) + 1, Math.abs(to[1] - at[1]) + 1, Math.abs(to[2] - at[2]) + 1],
  }
}

export function cells({ local }: Sample) {
  return [Math.floor(local[0]), Math.floor(local[1]), Math.floor(local[2])] as const
}

export function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, Math.round(value)))
}
