import { lerp, mixHash, type Point2 } from "./math.ts"

const INV_2_32 = 1 / 0x100000000

/** 二维整数格点确定性哈希，返回 [0, 1)。 */
export function hash2(x: number, z: number, seed = 0): number {
  const h = mixHash((Math.imul(x | 0, 0x27d4eb2d) ^ Math.imul(z | 0, 0x165667b1) ^ Math.imul(seed | 0, 0x9e3779b9)) | 0)
  return h * INV_2_32
}

/** 三维整数格点确定性哈希，返回 [0, 1)。 */
export function hash3(x: number, y: number, z: number, seed = 0): number {
  const h = mixHash(
    (Math.imul(x | 0, 0x27d4eb2d) ^
      Math.imul(y | 0, 0x85ebca6b) ^
      Math.imul(z | 0, 0x165667b1) ^
      Math.imul(seed | 0, 0x9e3779b9)) |
      0,
  )
  return h * INV_2_32
}

/** Hermite 平滑二维值噪声，scale 为特征波长（默认 1），返回值在 [0, 1]。 */
export function noise2(x: number, z: number, scale = 1, seed = 0): number {
  const u = x / scale,
    v = z / scale
  const ix = Math.floor(u),
    iz = Math.floor(v)
  const fx = u - ix,
    fz = v - iz
  const sx = fx * fx * (3 - 2 * fx),
    sz = fz * fz * (3 - 2 * fz)
  const n00 = hash2(ix, iz, seed),
    n10 = hash2(ix + 1, iz, seed)
  const n01 = hash2(ix, iz + 1, seed),
    n11 = hash2(ix + 1, iz + 1, seed)
  return lerp(lerp(n00, n10, sx), lerp(n01, n11, sx), sz)
}

/** Hermite 平滑三维值噪声，scale 为特征波长（默认 1），返回值在 [0, 1]。 */
export function noise3(x: number, y: number, z: number, scale = 1, seed = 0): number {
  const u = x / scale,
    v = y / scale,
    w = z / scale
  const ix = Math.floor(u),
    iy = Math.floor(v),
    iz = Math.floor(w)
  const fx = u - ix,
    fy = v - iy,
    fz = w - iz
  const sx = fx * fx * (3 - 2 * fx),
    sy = fy * fy * (3 - 2 * fy),
    sz = fz * fz * (3 - 2 * fz)
  const c00 = lerp(hash3(ix, iy, iz, seed), hash3(ix + 1, iy, iz, seed), sx)
  const c10 = lerp(hash3(ix, iy + 1, iz, seed), hash3(ix + 1, iy + 1, iz, seed), sx)
  const c01 = lerp(hash3(ix, iy, iz + 1, seed), hash3(ix + 1, iy, iz + 1, seed), sx)
  const c11 = lerp(hash3(ix, iy + 1, iz + 1, seed), hash3(ix + 1, iy + 1, iz + 1, seed), sx)
  return lerp(lerp(c00, c10, sy), lerp(c01, c11, sy), sz)
}

export interface NoiseOptions {
  scale?: number
  octaves?: number
  lacunarity?: number
  gain?: number
  seed?: number
}

/** 分形布朗运动（FBM），归一化到 [0, 1]。 */
export function fbm2(x: number, z: number, options: NoiseOptions = {}): number {
  const { scale = 32, octaves = 4, lacunarity = 2.03, gain = 0.5, seed = 0 } = options
  let sum = 0,
    amp = 1,
    norm = 0,
    freq = 1
  for (let i = 0; i < octaves; i++) {
    sum += amp * noise2(x * freq, z * freq, scale, seed + i * 101)
    norm += amp
    amp *= gain
    freq *= lacunarity
  }
  return norm > 0 ? sum / norm : 0
}

/** 锐脊分形噪声（Ridged Multifractal），适合山脊、岩脉与裂隙，返回值在 [0, 1]。 */
export function ridged2(x: number, z: number, options: NoiseOptions = {}): number {
  const { scale = 48, octaves = 4, lacunarity = 2.07, gain = 0.52, seed = 0 } = options
  let sum = 0,
    amp = 1,
    norm = 0,
    weight = 1,
    freq = 1
  for (let i = 0; i < octaves; i++) {
    const signal = 1 - Math.abs(2 * noise2(x * freq, z * freq, scale, seed + i * 131) - 1)
    const ridge = signal * signal * weight
    weight = Math.min(1, Math.max(0.15, ridge * 1.8))
    sum += ridge * amp
    norm += amp
    amp *= gain
    freq *= lacunarity
  }
  return norm > 0 ? sum / norm : 0
}

/** 域扭曲（Domain Warping）：返回扰动后的二维采样坐标。 */
export function warp2(
  x: number,
  z: number,
  options: { scale?: number; strength?: number; octaves?: number; seed?: number } = {},
): Point2 {
  const { scale = 40, strength = 12, octaves = 3, seed = 0 } = options
  const dx = (fbm2(x, z, { scale, octaves, seed: seed + 17 }) - 0.5) * 2 * strength
  const dz = (fbm2(x + scale * 1.7, z - scale * 1.3, { scale, octaves, seed: seed + 53 }) - 0.5) * 2 * strength
  return [x + dx, z + dz]
}

/** 二维 Voronoi 晶格边缘距离（F2 - F1，按 scale 还原世界尺度），适合浮冰裂隙、龟裂岩板与石砌缝。 */
export function voronoiEdge2(x: number, z: number, scale = 24, seed = 0): number {
  const a = x / scale,
    b = z / scale
  let first = 1e9,
    second = 1e9
  const bx = Math.floor(a),
    bz = Math.floor(b)
  for (let dz = -1; dz <= 1; dz++) {
    for (let dx = -1; dx <= 1; dx++) {
      const u = bx + dx,
        v = bz + dz
      const px = u + 0.1 + 0.8 * hash2(u, v, seed + 83)
      const pz = v + 0.1 + 0.8 * hash2(u, v, seed + 197)
      const d = (px - a) ** 2 + (pz - b) ** 2
      if (d < first) {
        second = first
        first = d
      } else if (d < second) {
        second = d
      }
    }
  }
  return (Math.sqrt(second) - Math.sqrt(first)) * scale
}
