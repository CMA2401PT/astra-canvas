import type { Leaf, Point, Point2 } from "astra-canvas"

export function box(id: string, center: Point, size: Point, fill: string): Leaf {
  return { id, kind: "box", center, size, fill }
}

// World coordinates shared by the terrain cutouts and the structures occupying them.
export const upperMast: Point2 = [17, -72]
export const riverPier: Point2 = [26, 24]
export const bankPier: Point2 = [15, 35]
export const piles: Point2[] = [[76, -28], [76, -25], [84, -28], [84, -25]]

// Only the water volume is displaced. The natural bed remains underneath the masonry.
export function occupiedWater(x: number, z: number) {
  return [riverPier, bankPier].some(([u, v]) => Math.abs(u - x) < 2 && Math.abs(v - z) < 2)
    || piles.some(([u, v]) => u === Math.floor(x) && v === Math.floor(z))
}
