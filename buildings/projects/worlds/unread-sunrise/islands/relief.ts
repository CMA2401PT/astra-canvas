import { dioramaColumnSpans, isDioramaFloor } from "@/shared/lib/relief.ts"
import { clamp, noise } from "../atelier.ts"

// Island masks, with semi-axes and a centre elevation. All sites use the same
// integer elevation field as the vegetation, foundations and bridge abutments.
const sites = [
  [-489, -123, 182, 256, 52], [-366, -33, 138, 174, 37], [-338, 54, 108, 79, 19],
  [-570, 95, 102, 178, 40], [-527, 272, 121, 119, 27], [-206, -76, 39, 51, 15],
  [-234, 314, 112, 99, 43], [-317, 359, 76, 89, 34], [-413, 412, 94, 93, 22],
  [280, 143, 171, 116, 12], [413, 154, 82, 124, 27], [538, 57, 147, 224, 43],
  [466, 357, 107, 96, 25], [551, 368, 128, 137, 34], [137, 360, 44, 39, 9],
  [437, -240, 139, 166, 26], [565, -268, 164, 188, 47], [219, -231, 55, 77, 16],
  [82, -60, 34, 31, 8], [-120, -234, 31, 20, 6], [34, -326, 35, 21, 5],
  [-372, -302, 152, 104, 21], [-485, -357, 112, 126, 18], [299, -346, 112, 61, 17],
]
const peaks = [
  [-554, -256, 151, 124, 169], [-508, -220, 124, 139, 137], [-426, -266, 118, 90, 128],
  [-374, -234, 113, 102, 96], [-314, -290, 76, 61, 79], [-577, -77, 112, 105, 108],
  [-553, 166, 102, 127, 88], [556, -280, 144, 160, 157], [448, -263, 118, 122, 118],
  [377, -241, 88, 92, 83], [579, -24, 113, 151, 121], [569, 235, 98, 143, 97],
  [515, 380, 73, 123, 57], [338, -341, 101, 61, 59], [269, -354, 83, 54, 52],
]

export const BASE_Y = -16
export const PLINTH_H = 3
export const TILE_STRIDE = 32
const stride = 1282
const elevation = new Int16Array(stride * 962)
const bottom = new Int16Array(elevation.length)
const rock = new Uint8Array(elevation.length)
const field = new Uint8Array(elevation.length)
const offset = (x: number, z: number) => (Math.floor(z) + 481) * stride + Math.floor(x) + 641

export function isSunriseBulkhead(x: number, z: number): boolean {
  const j = x + 640,
    k = z + 480
  return (
    x <= -638 ||
    x >= 637 ||
    z <= -478 ||
    z >= 477 ||
    j % TILE_STRIDE === 0 ||
    j % TILE_STRIDE === TILE_STRIDE - 1 ||
    k % TILE_STRIDE === 0 ||
    k % TILE_STRIDE === TILE_STRIDE - 1
  )
}

function formLand() {
  for (const [x, z, a, b, h] of sites) {
    for (let v = Math.max(-478, z - b - 21); v < Math.min(478, z + b + 21); v++) {
      for (let u = Math.max(-638, x - a - 22); u < Math.min(638, x + a + 22); u++) {
        const i = offset(u, v)
        const rough = (noise(u / 31, v / 31) - 0.5) * 0.21 + (noise(u / 10, v / 10) - 0.5) * 0.095
        const r = Math.hypot((u - x) / a, (v - z) / b) + rough
        const t = clamp((1.04 - r) * 3.8)
        const flat = x === -234 || x === 280 || x === -206
        const rise = flat ? 0 : 0.11 * h * (0.5 - noise(u / 41, v / 39)) + 1.25 * Math.sin(u / 14)
        const level = Math.round((h + rise) * (flat ? t : t * (1 - r * 0.37)))
        if (level > 0 && level > elevation[i]) elevation[i] = level
      }
    }
  }
  for (const [x, z, a, b, h] of peaks) {
    for (let v = Math.max(-478, z - b); v < Math.min(478, z + b); v++) {
      for (let u = Math.max(-638, x - a); u < Math.min(638, x + a); u++) {
        const i = offset(u, v)
        const rib = Math.abs(2 * noise(u / 29, v / 38, 172) - 1)
        const r = Math.hypot((u - x) / a, (v - z) / b)
        const lift = (1 - r + 0.21 * Math.sin(r * Math.PI) * (rib - 0.35)) * h
        const level = Math.round(lift + 8 * (noise(u / 11, v / 12, 27) - 0.5))
        if (level <= elevation[i]) continue
        elevation[i] = level
        rock[i] = clamp(Math.round(rib * 5 + 3 * noise(u / 19, v / 19)), 1, 8)
      }
    }
  }
  for (let z = -480; z < 480; z++) {
    for (let x = -640; x < 640; x++) {
      const i = offset(x, z)
      const y = elevation[i]
      if (!y) continue
      const bulkhead = isSunriseBulkhead(x, z)
      let low = y - 1
      let touchesSea = false
      for (let dz = -1; dz <= 1; dz++) {
        for (let dx = -1; dx <= 1; dx++) {
          const ni = offset(x + dx, z + dz)
          const ny = elevation[ni]
          if (!ny) {
            touchesSea = true
            low = Math.min(low, BASE_Y)
          } else {
            low = Math.min(low, ny - 1)
          }
        }
      }
      const cand = Math.max(BASE_Y, low - 12)
      bottom[i] = bulkhead || touchesSea || y <= 14 || cand <= BASE_Y + PLINTH_H + 3 ? BASE_Y : cand
      field[i] = Math.floor(noise(x / 24, z / 24, 612) * 6.1 + noise(x / 7, z / 8) * 2.3)
    }
  }
}

formLand()

export function height(x: number, z: number) {
  if (x < -640 || x >= 640 || z < -480 || z >= 480) return 0
  return elevation[offset(x, z)]
}

export function islandColumnSpans(x: number, z: number) {
  if (x < -640 || x >= 640 || z < -480 || z >= 480) return
  const i = offset(x, z)
  const top = elevation[i]
  if (!top) return
  return dioramaColumnSpans(bottom[i], top - 1, BASE_Y, PLINTH_H)
}

const alpine = ["granite", "granite", "shadow", "slate", "rock", "silver", "ice", "porcelain", "ivory"]
const turf = ["forest", "forest", "meadow", "fern", "fern", "green", "green", "hay", "hay"]
const terraces = ["indigo", "shadow", "slate", "rock", "shadow", "rock", "slate", "indigo"]
export function ground(x: number, y: number, z: number) {
  const ix = Math.floor(x),
    iy = Math.floor(y),
    iz = Math.floor(z)
  if (ix < -640 || ix >= 640 || iz < -480 || iz >= 480 || iy < BASE_Y) return
  const i = offset(ix, iz)
  const top = elevation[i]
  if (!top || iy >= top) return
  if (isDioramaFloor(iy, BASE_Y, PLINTH_H)) return iy <= BASE_Y + 1 ? "soot" : "brass"
  if (iy < bottom[i]) return
  if (iy < 0) {
    return (Math.floor(iy * 0.5 + ix * 0.04 + iz * 0.04) & 1) === 0 ? "granite" : "midnight"
  }
  if (top <= 3 && iy >= top - 2) return top <= 1 ? "lagoon" : "sand"
  if (rock[i]) {
    const snow = clamp(Math.round((top - 71) / 9.7) + rock[i] - 3, 0, 8)
    return alpine[snow]
  }
  if (iy < top - 1 || top - bottom[i] > 3) {
    const k = (Math.floor(iy * 0.25 + ix * 0.032 + 0.71 * Math.sin(iz * 0.17)) + 32 + field[i]) % 8
    return terraces[k]
  }
  return turf[field[i]]
}

export function tile(x: number, z: number, size: number) {
  let upper = 0
  for (let v = z; v < z + size; v++)
    for (let u = x; u < x + size; u++) {
      const i = offset(u, v)
      if (elevation[i] < 1) continue
      upper = Math.max(upper, elevation[i])
    }
  return { upper, lower: BASE_Y }
}
