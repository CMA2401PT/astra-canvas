import type { Material } from "../../scene/types.ts"

export const patterns = ["grain", "brick", "plank", "tile", "glass", "metal", "leaf", "water"] as const

export function strength(m: Material) {
  return m.texture ?? (m.pattern ? 0.56 : 0)
}

export function noise(x: number, y: number, z: number) {
  let n = Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}

// Intensities are in linear space. Align seams to integer voxel boundaries.
function shade(pattern: (typeof patterns)[number], x: number, y: number) {
  const n = noise(x, y, 1),
    coarse = noise(x >> 1, y >> 1, 2)
  switch (pattern) {
    case "grain":
      return 0.17 * n + 0.31 * coarse
    case "brick": {
      const row = y >> 2,
        u = (x + (row % 2) * 4) % 16
      if (!(y % 4) || !(u % 8)) return 0.76
      return 0.09 * n + 0.23 * noise(u >> 3, row, 4) + 0.08 * (y % 4 === 1 ? 1 : 0)
    }
    case "plank": {
      if (y % 4 === 0) return 0.63
      const knot = Math.hypot(x - 6, 2 * (y - 6))
      return (
        0.1 * n +
        0.17 * noise(x >> 2, y, 3) +
        0.1 * noise(2, y >> 2, 1) +
        (knot < 3 ? 0.12 * (1 + Math.cos(knot * 2.4)) : 0)
      )
    }
    case "tile":
      return !x || !y ? 0.66 : x === 1 || y === 1 ? 0.02 : 0.11 + 0.05 * n + 0.03 * coarse
    case "glass": {
      const band = (x - y + 16) % 16
      return !x || !y ? 0.38 : band === 5 || band === 7 || band === 8 ? 0.015 : 0.23 + (0.07 * y) / 16
    }
    case "metal":
      return (x % 15 === 0 ? 0.34 : 0.06) + noise(x >> 2, y, 4) * 0.19 + 0.1 * (1 + Math.sin(y * 0.4))
    case "leaf":
      return n * 0.12 + coarse * 0.43 + noise(x >> 2, y >> 2, 8) * 0.24
    case "water":
      return 0.1 + 0.19 * noise(x >> 2, y, 2) + 0.1 * Math.sin(y * 1.56 + x * 0.3)
  }
}

export function pixel(pattern: (typeof patterns)[number], x: number, y: number, amount: number) {
  return Math.round(255 * (1 - amount * shade(pattern, x, y)))
}
