import { clamp, grain, ripple, ramp } from "../craft.ts"
export const SX = 560,
  SZ = 432,
  Z1 = -116,
  BASE_Y = -18,
  PLINTH_H = 3,
  TILE_STRIDE = 64,
  width = SX * 2
const clips = [
  // irregular detached rock spires, with a notch where the little sun sets
  [-468, -303, 70, 77, 126],
  [-390, -342, 128, 80, 149],
  [-318, -382, 88, 52, 183],
  [-250, -283, 55, 60, 119],
  [-195, -336, 79, 57, 134],
  [-156, -259, 46, 55, 94],
  [-98, -348, 106, 58, 112],
  [-58, -290, 42, 66, 51],
  [39, -360, 79, 57, 82],
  [83, -297, 53, 72, 73],
  [153, -366, 105, 56, 163],
  [207, -289, 69, 69, 130],
  [287, -323, 57, 57, 146],
  [355, -345, 105, 75, 177],
  [405, -255, 60, 47, 142],
  [475, -315, 64, 67, 122],
]
const N = width * (Z1 + SZ)
export const idx = (x: number, z: number) => (z + SZ) * width + x + SX
export const peak = new Int16Array(N),
  foot = new Int16Array(N),
  hue = new Uint8Array(N)

export function isBayBulkhead(x: number, z: number): boolean {
  const j = x + SX,
    k = z + SZ
  return (
    x < -SX + 2 ||
    x >= SX - 2 ||
    z < -SZ + 2 ||
    z >= SZ - 2 ||
    j % TILE_STRIDE === 0 ||
    j % TILE_STRIDE === TILE_STRIDE - 1 ||
    k % TILE_STRIDE === 0 ||
    k % TILE_STRIDE === TILE_STRIDE - 1
  )
}

for (let z = -SZ; z < Z1; z++)
  for (let x = -SX; x < SX; x++) {
    const i = idx(x, z)
    const X = x + 34 * (ripple(x, z, 45) - 0.5) + 13 * (ripple(x, z, 14) - 0.5)
    const Z = z + 31 * (ripple(x, z, 60, 14) - 0.5) + 9 * (ripple(x, z, 21, 981) - 0.5)
    let h = -5
    for (const [u, v, a, b, k] of clips) {
      const r = ((X - u) / a) ** 2 + ((Z - v) / b) ** 2
      if (r > 1.58) continue
      const profile = clamp(1.13 - 0.89 * Math.sqrt(r))
      const slope = profile * 0.81 + 0.19 * ramp(0.29, 0.61, profile)
      h = Math.max(h, k * slope - 9)
    }
    const f = ramp(0, 16, h) * ramp(SZ, SZ - 42, -z) * ramp(SX, SX - 50, Math.abs(x))
    const base =
      ripple(x, z, 23, 3) * 0.53 + ripple(x, z, 8, 7) * 0.31 + ripple(x, z, 3, 61) * 0.13 + grain(x, z) * 0.03
    const height = f * (h + (base - 0.48) * Math.min(63, h * 0.69))
    peak[i] = Math.round(height)
    hue[i] = Math.round(255 * base)
  }
for (let z = -SZ; z < Z1; z++)
  for (let x = -SX; x < SX; x++) {
    const i = idx(x, z)
    const h = peak[i]
    if (h <= 0) continue
    if (isBayBulkhead(x, z) || h <= 14) {
      foot[i] = BASE_Y
      continue
    }
    let low = h - 1
    for (let dz = -1; dz <= 1; dz++)
      for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx,
          nz = z + dz
        if (nx < -SX || nx >= SX || nz < -SZ || nz >= Z1) continue
        const nh = peak[idx(nx, nz)]
        low = Math.min(low, nh > 0 ? nh : -8)
      }
    const cand = Math.max(BASE_Y, low - 12)
    foot[i] = cand <= BASE_Y + PLINTH_H + 3 ? BASE_Y : cand
  }

export function distanceToShore(x: number, z: number) {
  // Bathymetry. Return a signed proxy distance in blocks.
  let d = Math.min(
    Math.hypot((Math.abs(x) - 328) * 1.17, (z - 10) * 0.91) - 166,
    Math.hypot(Math.abs(x) - 151, z + 47) - 38,
    Math.hypot(x * 1.24, z + 43) - 49,
    Math.hypot(x - 108, (z - 225) * 1.4) - 62,
    Math.hypot(x - 4, (z - 240) * 1.38) - 30,
    Math.hypot(x + 142, (z - 190) * 1.48) - 42,
    Math.hypot(x + 48, z - 193) - 11,
    Math.hypot(x + 260, z - 315) - 24,
    Math.hypot(x - 300, z - 337) - 40,
    Math.hypot(x - 248, z + 238) - 55,
    Math.hypot(x + 153, z + 216) - 38,
    Math.hypot(x * 0.5, z + 318) - 56,
  )
  if (z < -155) d = Math.min(d, Math.min(95, Math.abs(z + 322)) * 0.75 - 14)
  for (let i = -3; i <= 3; i++) d = Math.min(d, Math.hypot(x - 26 * i, z - 98 - 1.6 * Math.abs(i)) - 5)
  return Math.max(0, d)
}
