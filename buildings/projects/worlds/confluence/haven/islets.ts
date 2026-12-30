import { grain, ripple, ramp } from "../craft.ts"

// [x, z, semi-major, semi-minor, surface, type]; the datum is the top of the soil.
export const shelves = [
  [0, 246, 37, 28, 6, 0],
  [110, 221, 60, 46, 7, 1],
  [147, 204, 37, 37, 7, 1],
  [-139, 188, 52, 37, 7, 2],
  [-113, 212, 24, 21, 7, 2],
  [-45, 182, 12, 9, 3, 3],
  [-260, 315, 42, 29, 5, 3],
  [300, 337, 65, 50, 10, 3],
  [-406, 287, 47, 43, 13, 3],
  [-76, 361, 21, 9, 3, 3],
  [218, 302, 15, 21, 4, 3],
  [-316, 338, 22, 20, 4, 3],
  [310, 283, 19, 16, 4, 3],
  [422, 279, 24, 21, 6, 3],
  [-119, 322, 13, 16, 3, 3],
  [185, 353, 31, 27, 7, 3],
  [-35, -43, 19, 15, 3, 3],
  [13, -65, 34, 15, 5, 3],
  [-71, -76, 22, 18, 2, 3],
  [57, -23, 24, 23, 6, 3],
]
export function contour(x: number, z: number, i: number) {
  const [u, v, a, b, y, k] = shelves[i]
  const n = ripple(x, z, 9, 14),
    f = ripple(x, z, 3)
  const d = Math.hypot((x - u) / a, (z - v) / b) + 0.22 * (n - 0.5) + 0.11 * (f - 0.5)
  let top = Math.ceil(y * ramp(1.03, 0.69, d))
  if (k === 3) top = Math.round(top * (0.29 + 1.4 * n + f * 0.32))
  if (k === 1 && z < 212 && x > 120)
    top += Math.round(8 * ramp(1, 0.65, d) * ramp(120, 144, x) * ramp(212, 188, z))
  return { d, top }
}
export function gravel(x: number, z: number, i: number) {
  const c = grain(x, z)
  const dist = (u: number, v: number) => Math.hypot(x - u, z - v)
  if (i === 0) return Math.abs(z - 246) < 4 + c || dist(0, 249) < 10 + c
  if (i === 1 || i === 2)
    return (
      (x < 111 && Math.abs(z - 238 - 0.082 * (90 - x)) < 3 + c * 2) ||
      dist(113, 233) < 7 + c ||
      (Math.abs(z - 238 + 0.91 * (x - 114)) < 3 + c * 2 && x > 111)
    )
  if (i === 3 || i === 4)
    return (
      Math.abs(z - 174 - 0.55 * (x + 163)) < 4 + c * 2 ||
      dist(-142, 191) < 8 ||
      (Math.abs(x + 142) < 3 + c && z > 183)
    )
  return false
}
