import { solar, haven, dish, rect, dist } from "./survey.ts"

// [塔心 X,Z, 轮毂高, 叶长, 叶尖相位, 风向]
export const turbines = [
  [84, -338, 85, 42, 12, -12],
  [184, -353, 105, 48, 76, 15],
  [386, -388, 88, 39, 40, -18],
  [455, -305, 95, 48, 6, -31],
  [492, -187, 78, 37, 63, -35],
  [-454, -268, 81, 39, 26, 25],
  [-385, -228, 61, 29, 80, 10],
]

// 光伏排架的轴线，支承随地势起落。
export const banks = [
  [181, -322, 3, 21, -8],
  [171, -299, 4, 22, -8],
  [188, -225, 3, 17, 9],
  [268, -330, 4, 21, 4],
  [288, -309, 4, 20, 4],
  [378, -295, 4, 24, 23],
  [365, -271, 5, 25, 23],
  [353, -247, 4, 25, 23],
  [398, -187, 4, 21, -19],
  [397, -165, 3, 21, -19],
  [421, -217, 2, 23, 20],
]
export function clearance(x: number, z: number) {
  let d = Math.min(
    dist(x + 220, z - 180) - 12,
    dist(x - 198, z - 199) - 13,
    dist(x - haven[0], z - haven[2]) - 35,
    dist(x - dish[0], z - dish[2]) - 36,
    dist(x - solar[0], z - solar[2]) - 30,
  )
  for (const [a, b] of turbines) d = Math.min(d, dist(x - a, z - b) - 11)
  if (z < -115 && x > 0)
    for (const [a, b, n, w, r] of banks) {
      const c = Math.cos((r * Math.PI) / 180),
        s = Math.sin((r * Math.PI) / 180)
      d = Math.min(d, rect((x - a) * c - (z - b) * s, (z - b) * c + (x - a) * s, (n * w) / 2 + 2, 10))
    }
  if (x < -165 && z < -345) {
    d = Math.min(d, rect(x + 238, z + 396, 21, 18), rect(x + 223.5, z + 500.5, 31.5, 30.5))
  }
  if (x < -244 && z < -156) {
    for (const [a, b, r] of [
      [-305, -196, 18],
      [-368, -449, 18],
      [-399, -445, 23],
      [-317, -244, 9],
      [-349, -371, 9],
      [-360, -417, 9],
    ])
      d = Math.min(d, dist(x - a, z - b) - r)
    if (z > -266 && z < -196) d = Math.min(d, Math.abs(x + 305 - 0.249 * (z + 196)) - 11)
  }
  return d
}
