import { clamp, cloud, ease, noise } from "../joinery.ts"

export const R = 250,
  SEA = 60,
  BASE = 64,
  FLOOR = 42,
  PLINTH_H = 3,
  TILE_STRIDE = 28
const N = 2 * R + 1
export const idx = (x: number, z: number) => (z + R) * N + x + R
export const inMap = (x: number, z: number) => Math.max(Math.abs(x), Math.abs(z)) <= R
const len = N * N
const height = new Int16Array(len)
const terrain = new Uint8Array(len)
const rockField = new Uint8Array(len)
const base = new Int16Array(len)
const wet = new Uint8Array(len)
let built = false
export const kind = { lake: 0, quay: 1, flat: 2, wild: 3, cliff: 4, base: 5, route: 6 }
export interface Cliff {
  x: number
  z: number
  w: number
  d: number
  h: number
  cut?: number
}
export const mountains: Cliff[] = [
  // 左右两端近处低，远处挑高，天门后刻意留出一处能看见夜空的鞍部。
  { x: -220, z: -202, w: 47, d: 65, h: 73 },
  { x: -187, z: -217, w: 28, d: 43, h: 96 },
  { x: -155, z: -198, w: 30, d: 36, h: 60 },
  { x: -127, z: -215, w: 26, d: 35, h: 40 },
  { x: -80, z: -244, w: 39, d: 19, h: 33 },
  { x: -40, z: -246, w: 27, d: 24, h: 17 },
  { x: 16, z: -249, w: 38, d: 18, h: 25 },
  { x: 53, z: -241, w: 24, d: 24, h: 39 },
  { x: 98, z: -237, w: 35, d: 27, h: 66 },
  { x: 129, z: -213, w: 22, d: 31, h: 81 },
  { x: 163, z: -195, w: 26, d: 42, h: 50 },
  { x: 193, z: -215, w: 38, d: 37, h: 76 },
  { x: 212, z: -184, w: 34, d: 36, h: 104 },
  { x: 234, z: -160, w: 36, d: 56, h: 64 },
  { x: -202, z: -139, w: 36, d: 33, h: 56 },
  { x: -234, z: -116, w: 24, d: 40, h: 94 },
  { x: -226, z: -73, w: 28, d: 32, h: 55 },
  { x: -207, z: -50, w: 24, d: 25, h: 34 },
  { x: -234, z: -25, w: 31, d: 44, h: 71 },
  { x: -243, z: 26, w: 21, d: 44, h: 38 },
  { x: -221, z: 65, w: 35, d: 29, h: 47 },
  { x: -242, z: 103, w: 21, d: 36, h: 25 },
  { x: -221, z: 172, w: 29, d: 41, h: 26 },
  { x: -198, z: 199, w: 26, d: 32, h: 31 },
  { x: -229, z: 226, w: 39, d: 36, h: 52 },
  { x: -171, z: 240, w: 32, d: 20, h: 17 },
  { x: -112, z: 224, w: 21, d: 17, h: 21 },
  { x: 107, z: 235, w: 30, d: 21, h: 15 },
  { x: 169, z: 228, w: 25, d: 16, h: 9 },
  { x: 235, z: 227, w: 32, d: 54, h: 40 },
  { x: 206, z: 194, w: 24, d: 24, h: 23 },
  { x: 226, z: 143, w: 24, d: 30, h: 49 },
  { x: 237, z: 95, w: 21, d: 26, h: 28 },
  { x: 229, z: 4, w: 29, d: 47, h: 41 },
  { x: 207, z: -33, w: 24, d: 23, h: 24 },
  { x: 229, z: -62, w: 25, d: 53, h: 61 },
  { x: 209, z: -103, w: 31, d: 35, h: 69 },
  { x: 235, z: -125, w: 30, d: 35, h: 85 },
]
export function rect(x: number, z: number, l: number, n: number, r: number, s: number) {
  const X = Math.max(l - x, x - r),
    Z = Math.max(n - z, z - s)
  return Math.max(Math.min(X, 0), Math.min(Z, 0)) + Math.hypot(Math.max(X, 0), Math.max(Z, 0))
}
const gardens = [
  [-142, -85, 39, 36],
  [-128, -58, 24, 24],
  [-162, -105, 27, 26],
  [-106, -81, 22, 16],
  [145, -88, 43, 36],
  [148, -54, 24, 27],
  [115, -80, 26, 16],
  [164, -101, 23, 28],
  [-118, -162, 27, 23],
  [117, -162, 24, 20],
  [-156, -144, 19, 17],
  [164, -146, 19, 20],
  [-201, 35, 17, 15],
  [-202, -9, 13, 16],
  [206, 49, 17, 20],
  [207, 85, 9, 12],
  [-143, 163, 36, 33],
  [-113, 153, 30, 19],
  [-157, 132, 24, 20],
  [-177, 153, 21, 19],
  [138, 164, 38, 26],
  [161, 177, 26, 25],
  [119, 183, 32, 21],
  [171, 142, 18, 12],
  [-18, 213, 32, 13],
  [20, 214, 22, 10],
]
function rise(x: number, z: number, h0: number, n: number) {
  let height = h0
  const g = cloud(x, z, 4.5, 64),
    k = cloud(x, z, 13, 101)
  for (const m of mountains) {
    const dx = x - m.x,
      dz = z - m.z
    if (Math.abs(dx) > m.w * 1.4 || Math.abs(dz) > m.d * 1.4) continue
    const u = dx / m.w,
      v = dz / m.d
    const a = Math.atan2(v, u)
    // 先刻纵向岩沟，再把高处切成几层薄台，避免平滑锥形山。
    const d =
      Math.hypot(u, v) * (1 + 0.075 * Math.sin(a * 5 + 2 * k) + 0.047 * Math.sin(a * 9 + g + u)) +
      (g - 0.5) * 0.12 +
      (k - 0.5) * 0.21 +
      (n - 0.5) * 0.12
    if (d >= 1.16) continue
    const step = 1 - ease((d - 0.27) / 0.86)
    const finger = 0.72 + 0.15 * k + 0.1 * cloud(x, z, 6, 45) + 0.065 * g + 0.16 * (1 - clamp(d / 0.8))
    const notch = 0.07 * Math.sin(3.33 * d + 0.85 * n) + 0.036 * Math.sin(19 * d + 0.48 * g)
    const p = clamp(step * finger + notch)
    const level = 58 + m.h * (0.66 * p + (0.34 * Math.round(p * 9)) / 9)
    height = Math.max(height, Math.round(level))
  }
  return height
}
function coast(x: number, z: number) {
  const key = idx(x, z)
  const n = cloud(x, z, 6, 9),
    k = cloud(x, z, 17, 73)
  const mask = 7 * (k - 0.5) + 4 * (n - 0.5) + 1.7 * (noise(x, z) - 0.5)
  const px = Math.abs(x)
  const parcel = Math.min(
    rect(x, z, -88, -207, 88, -52),
    rect(x, z, -78, 114, 78, 198),
    rect(x, z, -176, -32, -78, 102),
    rect(x, z, 103, 145, 181, 187),
  )
  // 灯市与门庭四周各留一段铺石驳岸，两侧桥堍独立成岛。
  const slip = Math.min(rect(px, z, 70, -49, 86, -31), rect(px, z, 68, 103, 90, 116))
  const east = Math.max(rect(x, z, 80, -32, 187, 111), -rect(x, z, 103, -9, 178, 91) + 8)
  const thorough = Math.min(
    rect(px, z, 90, -86, 143, -74),
    rect(px, z, 90, -167, 121, -157),
    rect(-x, z, 116, -85, 126, -32),
    rect(x, z, 114, -62, 126, -29),
    rect(-x, z, 176, 33, 201, 43),
    rect(x, z, 183, 32, 209, 44),
  )
  let garden = 999
  for (const [cx, cz, a, b] of gardens) {
    if (Math.abs(cx - x) > a + 10 || Math.abs(cz - z) > b + 10) continue
    garden = Math.min(garden, (Math.hypot((cx - x) / a, (cz - z) / b) - 1) * Math.min(a, b))
  }
  let c = kind.lake,
    h = SEA
  if (parcel <= 0) {
    h = BASE
    c = kind.flat
  } else if (thorough <= 0 || slip <= 0) {
    h = BASE
    c = kind.route
  } else if (parcel <= 3 || east <= 0 || thorough < 3 || slip < 3) {
    h = BASE
    c = kind.quay
  } else {
    const channel = px < 68 && z > -48 && z < 107
    const d = Math.min(parcel - (channel ? 5 : 9), slip - 6, thorough - 5, east - 5, garden) + mask
    if (d < -0.2) {
      c = kind.wild
      h = BASE
    } else if (d < 3.5) {
      c = kind.wild
      h = BASE - 1 - Math.floor(0.79 * d)
    }
  }
  if (c === kind.lake || c === kind.wild) {
    const mt = rise(x, z, h, n)
    if (mt > h) {
      h = mt
      c = kind.cliff
    }
  }
  // 灯船泊位留一片深水，山坡在舷窗外收成一圈礁石。
  const berth = Math.min(
    rect(x, z, -191, 195, -119, 220),
    rect(x, z, -72, 213, -32, 226),
    rect(x, z, 34, 207, 74, 225),
    rect(x, z, -35, 226, 34, 245),
  )
  if (berth <= 0) {
    h = SEA
    c = kind.lake
  } else if (berth < 6 && h > SEA) {
    h = Math.min(h, SEA + Math.round(berth * 1.3))
  }
  wet[key] = Math.round(
    clamp(0.3 + 0.44 * (k - 0.5) + 0.24 * (n - 0.5) + 0.25 * (noise(x, z, 743) - 0.5) + 0.16 * Math.sin(0.039 * x + 0.019 * z + 0.66 * k)) *
      255,
  )
  rockField[key] = Math.round(255 * clamp(0.49 * cloud(x, z, 4, 79) + 0.36 * k + 0.15 * noise(x, z, 799)))
  height[key] = h
  terrain[key] = c
}
export function prepare() {
  if (built) return
  for (let z = -R; z <= R; z++) for (let x = -R; x <= R; x++) coast(x, z)
  for (let z = -R; z <= R; z++)
    for (let x = -R; x <= R; x++) {
      const key = idx(x, z),
        h = height[key]
      const j = x + R,
        k = z + R
      const bulkhead =
        Math.abs(x) >= R - 1 ||
        Math.abs(z) >= R - 1 ||
        j % TILE_STRIDE === 0 ||
        j % TILE_STRIDE === TILE_STRIDE - 1 ||
        k % TILE_STRIDE === 0 ||
        k % TILE_STRIDE === TILE_STRIDE - 1
      if (bulkhead || h <= 72) {
        base[key] = FLOOR
        continue
      }
      let foot = h
      for (let dz = -1; dz <= 1; dz++)
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx,
            nz = z + dz
          if (!inMap(nx, nz)) continue
          foot = Math.min(foot, height[idx(nx, nz)])
        }
      const cand = Math.max(FLOOR, foot - 14)
      base[key] = cand <= FLOOR + PLINTH_H + 3 ? FLOOR : cand
    }
  built = true
}
export function ground(x: number, z: number) {
  if (!built) prepare()
  return inMap(x, z) ? height[idx(x, z)] : 60
}
export function land(x: number, z: number) {
  if (!built) prepare()
  return inMap(x, z) ? terrain[idx(x, z)] : kind.lake
}
export { height, terrain, rockField, base, wet }
