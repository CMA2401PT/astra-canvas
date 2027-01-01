import type { Fill, Leaf, Palette, Point } from "astra-canvas"
import { clamp, grain, mix, swatch, tau } from "./joinery.ts"
import { mist, Shell } from "./sparse-grid.ts"

/** 暮光/晨昏体积云 19 阶默认渐变色阶（靛紫暗部 → 玫瑰云腰 → 暖白透光边）。 */
export const twilightCloudDyes = [
  "#323d71", "#3c4d82", "#495b94", "#5564a0", "#636eaa", "#747eb4",
  "#898dc0", "#9c9acc", "#b5acd0", "#cdbbd4", "#e4c3cc", "#f1cdc8",
  "#ffd6bc", "#ffdda9", "#ffe5b0", "#ffebc5", "#fff2d3", "#fff8e6", "#fffdf7",
] as const

/** 晴昼高山与海湾积云 19 阶渐变色阶（冷蓝灰云底 → 冰青过渡 → 耀白晴空云顶）。 */
export const alpineCloudDyes = [
  "#5a718e", "#667d9a", "#7289a6", "#7e95b1", "#8ba1bc", "#98adc6",
  "#a5b9d0", "#b2c4d9", "#bfd0e1", "#cce0ec", "#d6e7f2", "#e0eef7",
  "#e8f3fa", "#eff7fc", "#f4f9fd", "#f8fbfe", "#fbfdff", "#fdfeff", "#ffffff",
] as const

/** 破晓金粉云海 19 阶渐变色阶（群青底影 → 绯紫霞腰 → 蜜桃金晨曦）。 */
export const dawnCloudDyes = [
  "#2a3563", "#384376", "#485187", "#5b5e95", "#716ba1", "#8877ab",
  "#a184b2", "#ba91b6", "#d29fb8", "#e5aeb9", "#f2bdbc", "#f9ccbf",
  "#fed9c3", "#ffe3c9", "#ffecd1", "#fff3dc", "#fff8e8", "#fffcf3", "#fffefb",
] as const

const cloudJavaBlocks = [
  "minecraft:blue_terracotta",
  "minecraft:blue_terracotta",
  "minecraft:light_blue_terracotta",
  "minecraft:cyan_terracotta",
  "minecraft:light_gray_terracotta",
  "minecraft:light_blue_concrete",
  "minecraft:light_gray_concrete",
  "minecraft:light_gray_wool",
  "minecraft:white_terracotta",
  "minecraft:pink_terracotta",
  "minecraft:pink_wool",
  "minecraft:white_terracotta",
  "minecraft:Smooth_quartz",
  "minecraft:quartz_block",
  "minecraft:calcite",
  "minecraft:white_wool",
  "minecraft:snow_block",
  "minecraft:snow_block",
  "minecraft:snow_block",
].map((b) => b.toLowerCase())

export function makeCloudPalette(
  dyes: readonly string[] = twilightCloudDyes,
  options: { prefix?: string; opacity?: number; bindJava?: boolean } = {},
): { palette: Palette; keys: string[]; java: Record<string, string> } {
  const { prefix = "ice", opacity, bindJava = true } = options
  const keys = dyes.map((_, i) => prefix + i)
  const java: Record<string, string> = {}
  const palette: Palette = Object.fromEntries(
    dyes.map((color, i) => {
      const block = cloudJavaBlocks[Math.min(cloudJavaBlocks.length - 1, Math.floor((i / dyes.length) * cloudJavaBlocks.length))]
      java[keys[i]] = block
      return [
        keys[i],
        swatch("云水 " + i, color, 0.044, "grain", 0.18 + Math.max(0, i - 8) * 0.025, {
          ...(opacity !== undefined && { opacity }),
          ...(bindJava && { java: block }),
        }),
      ]
    }),
  )
  return { palette, keys, java }
}

const defaultTwilight = makeCloudPalette(twilightCloudDyes, { prefix: "ice", bindJava: false })
export const cloudPalette: Palette = defaultTwilight.palette

export interface SkyLighting {
  sun: Point
  openings?: (x: number, y: number, z: number) => number
  altitude: number
  heightRange: number
  keys?: string[]
}

export type Thermal = [x: number, y: number, z: number, rx: number, ry: number, rz: number]
export interface Bank {
  id: string
  name: string
  heads: Thermal[]
  shear: number
  scale: number
}

/** 构造从观测点朝向太阳/目标点的圆锥形视线净空走廊（返回值供 SkyLighting.openings 组合使用）。 */
export function sightlineCorridor(
  from: Point,
  to: Point,
  { nearRadius = 10, farRadius = 32, zWeight = 1 }: { nearRadius?: number; farRadius?: number; zWeight?: number } = {},
) {
  const dy = to[1] - from[1]
  return (x: number, y: number, z: number): number => {
    if (Math.abs(dy) < 1e-4) return Infinity
    const t = clamp((y - from[1]) / dy, -0.2, 1.5)
    const dx = x - (from[0] + (to[0] - from[0]) * t)
    const dz = z - (from[2] + (to[2] - from[2]) * t)
    return Math.sqrt(dx * dx + zWeight * dz * dz) - mix(nearRadius, farRadius, clamp(t, 0, 1))
  }
}

function convection(seeds: Thermal[], seed: number): Thermal[] {
  const jets: Thermal[] = []
  for (const [i, head] of seeds.entries()) {
    const [x, y, z, w, h, d] = head
    jets.push(head)
    const n = Math.round(6 + (w / h) * 1.8)
    for (let k = 0; k < n; k++) {
      const a = (k * 0.381966 + grain(i, 1, seed)) * tau
      const b = grain(i, k + 4, seed) * 1.35 - 0.32
      const s = (0.23 + grain(i, k + 17, seed) * 0.31) * (1 - 0.27 * Math.abs(b))
      const cap = Math.min(w * 0.74, h * 1.4)
      const wx = x + 0.83 * w * Math.cos(a) * Math.cos(b)
      const wy = y + 0.85 * h * Math.sin(b)
      const wz = z + 0.85 * d * Math.sin(a) * Math.cos(b)
      jets.push([wx, wy, wz, s * (w + cap) * 0.5, s * cap, s * (d + cap) * 0.5])
    }
  }
  return jets
}

function vaporField(heads: Thermal[], w: number, h: number, d: number, origin: Point) {
  const stride = Math.ceil(w / 3) + 3,
    slab = stride * (Math.ceil(d / 3) + 3)
  const data = new Float32Array((Math.ceil(h / 3) + 3) * slab).fill(-60)
  for (const [x, y, z, rx, ry, rz] of heads) {
    const [cx, cy, cz] = [x - origin[0], y - origin[1], z - origin[2]]
    const r = Math.min(rx, ry, rz)
    const blur = Math.min(12, r * 0.51)
    const shell = Math.min(2.1, 1 + 30 / r)
    for (let j = Math.max(0, Math.floor((cy - shell * ry) / 3)); j <= Math.min((h + 6) / 3, (cy + shell * ry) / 3); j++) {
      const a = ((3 * j - cy) / ry) ** 2
      for (let k = Math.max(0, Math.floor((cz - shell * rz) / 3)); k <= Math.min((d + 6) / 3, (cz + shell * rz) / 3); k++) {
        const b = a + ((3 * k - cz) / rz) ** 2
        if (b > shell * shell) continue
        const i0 = Math.max(0, Math.floor((cx - shell * rx) / 3))
        const i1 = Math.min((w + 6) / 3, (cx + shell * rx) / 3)
        for (let i = i0, p = j * slab + k * stride + i0; i <= i1; i++, p++) {
          const density = (1 - Math.sqrt(b + ((3 * i - cx) / rx) ** 2)) * r
          const sm = Math.max(0, blur - Math.abs(data[p] - density))
          data[p] = Math.max(data[p], density) + (sm * sm) / (4 * blur)
        }
      }
    }
  }
  return function sample(x: number, y: number, z: number): number {
    if (x < 0 || y < 0 || z < 0 || x >= w || y >= h || z >= d) return -60
    x /= 3
    y /= 3
    z /= 3
    const i = x | 0,
      j = y | 0,
      k = z | 0
    const p = i + j * slab + k * stride,
      q = p + slab
    const u = x - i,
      v = y - j,
      t = z - k
    return mix(
      mix(mix(data[p], data[p + 1], u), mix(data[p + stride], data[p + stride + 1], u), t),
      mix(mix(data[q], data[q + 1], u), mix(data[q + stride], data[q + stride + 1], u), t),
      v,
    )
  }
}

let cachedCurl: ((x: number, y: number, z: number) => number) | undefined

function getCurlField(): (x: number, y: number, z: number) => number {
  if (cachedCurl) return cachedCurl
  const buf = new Float32Array(64 ** 3).fill(5)
  for (let i = 0; i < 512; i++) {
    const x = (i & 7) * 8 + 7 * grain(i, 61, 7),
      y = ((i >> 3) & 7) * 8 + 7 * grain(i, 51, 5),
      z = (i >> 6) * 8 + 7 * grain(i, 31, 3)
    const size = 0.8 + 0.35 * grain(i, 47, 2)
    for (let j = Math.floor(y) - 10; j <= y + 10; j++)
      for (let k = Math.floor(z) - 10; k <= z + 10; k++) {
        const a = (j - y) ** 2 + (k - z) ** 2
        for (let l = Math.floor(x) - 10; l <= x + 10; l++) {
          const n = ((j & 63) << 12) + ((k & 63) << 6) + (l & 63)
          buf[n] = Math.min(buf[n], Math.sqrt(a + (l - x) ** 2) * size * 0.25 - 0.96)
        }
      }
  }
  cachedCurl = (x, y, z) => {
    const i = Math.floor(x),
      j = Math.floor(y),
      k = Math.floor(z)
    const a = i & 63,
      b = (i + 1) & 63
    const p = ((j & 63) << 12) + ((k & 63) << 6),
      q = (((j + 1) & 63) << 12) + ((k & 63) << 6)
    const r = ((j & 63) << 12) + (((k + 1) & 63) << 6),
      s = (((j + 1) & 63) << 12) + (((k + 1) & 63) << 6)
    const t = x - i
    return mix(
      mix(mix(buf[p + a], buf[p + b], t), mix(buf[r + a], buf[r + b], t), z - k),
      mix(mix(buf[q + a], buf[q + b], t), mix(buf[s + a], buf[s + b], t), z - k),
      y - j,
    )
  }
  return cachedCurl
}

/**
 * 生成具有热对流积云翻卷边缘、太阳斜射自阴影与天顶遮蔽的真实三维体积云团。
 * 只在外露六邻表面写入稀疏体素，兼顾百万格尺度的宏大体积感与毫秒级分块性能。
 */
export function formBank(
  bank: Bank,
  { sun, openings = () => Infinity, altitude, heightRange, keys = defaultTwilight.keys }: SkyLighting,
): { fill: Fill; part: Leaf } {
  const curl = getCurlField()
  const { id, name, heads, scale: m, shear } = bank
  const seed = (id.charCodeAt(Math.min(1, id.length - 1)) || 37) * 37 + id.length
  const buds = convection(heads, seed)
  const lo = (axis: 0 | 1 | 2) => Math.floor(Math.min(...buds.map((t) => t[axis] - t[axis + 3])))
  const hi = (axis: 0 | 1 | 2) => Math.ceil(Math.max(...buds.map((t) => t[axis] + t[axis + 3])))
  const pad = Math.ceil(32 * m + 4)
  const left = lo(0) - pad * 2,
    bottom = lo(1) - pad,
    back = lo(2) - pad
  const w = hi(0) + 2 * pad - left,
    h = hi(1) + pad - bottom,
    d = hi(2) + pad - back
  const shape = new Shell([left, bottom, back], [w, h, d])
  const core = vaporField(buds, w, h, d, shape.origin)
  const slab = w * d,
    field = new Int8Array(h * slab).fill(-120)
  const yMid = h * 0.46
  for (let j = 1; j < h - 1; j++) {
    const y = j + bottom
    for (let k = 1; k < d - 1; k++) {
      const z = k + back
      for (let i = 1, p = j * slab + k * w + 1; i < w - 1; i++, p++) {
        const x = i + left,
          u = i - (j - yMid) * shear
        const a = core(u, j, k)
        if (a < -27 * m) continue
        const dx = mist(x / 56, y / 29, z / 47) * 13 * m,
          dz = mist(z / 31, x / 48, y / 38) * 10 * m
        const dy = mist(y / 30, z / 46, x / 57) * 10 * m
        const base = core(u + dx, j + dy, k + dz)
        let e = base
        if (base < 18 * m && base > -20 * m) {
          const X = x + dx * 0.52,
            Y = y + dy * 0.41,
            Z = z + dz * 0.46
          e -=
            m *
            (12 * curl(X * 0.243, Y * 0.285, Z * 0.24) +
              5.8 * curl((Y + Z) * 0.56, (Z - Y) * 0.48, X * 0.54) +
              2.65 * curl(Z * 1.26, X * 1.56, Y * 1.87) -
              1.15 * mist(x * 0.44, y * 0.54, z * 0.39))
        }
        if (e > 0) e = Math.min(e, openings(x, y, z))
        field[p] = clamp(Math.floor(e * 6), -120, 120)
      }
    }
  }

  const [X, Y, Z] = sun
  const read = (i: number, j: number, k: number): number =>
    i < 0 || j < 0 || k < 0 || i >= w || j >= h || k >= d ? -120 : field[(j | 0) * slab + (k | 0) * w + (i | 0)]
  for (let j = 1; j < h - 1; j++) {
    for (let k = 1; k < d - 1; k++) {
      for (let i = 1, p = j * slab + k * w + 1; i < w - 1; i++, p++) {
        if (
          field[p] < 0 ||
          (field[p - 1] >= 0 &&
            field[p + 1] >= 0 &&
            field[p - w] >= 0 &&
            field[p + w] >= 0 &&
            field[p - slab] >= 0 &&
            field[p + slab] >= 0)
        )
          continue
        const x = i + left,
          y = j + bottom,
          z = k + back
        const sx = X - x,
          sy = Y - y,
          sz = Z - z
        const dist = Math.sqrt(sx * sx + sy * sy + sz * sz) || 1
        const ax = sx / dist,
          ay = sy / dist,
          az = sz / dist
        const nx = read(i - 4, j, k) - read(i + 4, j, k),
          ny = read(i, j - 4, k) - read(i, j + 4, k),
          nz = read(i, j, k - 4) - read(i, j, k + 4)
        const norm = Math.sqrt(nx * nx + ny * ny + nz * nz) + 0.1
        const direct = clamp(0.47 + (0.58 * (nx * ax + ny * ay + nz * az)) / norm)
        let sunken = 0,
          depth = 0
        for (let t = 4; t < 145; t *= 1.67) {
          const r = read(i + 0.5 + t * ax, j + 0.5 + t * ay, j === j ? k + 0.5 + t * az : k)
          depth += clamp(0.51 + r / 52) * t * 0.54
          sunken += clamp(0.5 + read(i, j + t, k) / 65)
        }
        const sky = 1 - sunken / 8
        const thin = Math.exp(-depth * 0.055)
        const light = clamp(
          0.04 +
            (0.24 + (0.12 * ny) / norm) * sky +
            0.21 * clamp(0.6 + (y - altitude) / heightRange) +
            thin * (0.18 + 0.27 * direct) +
            0.11 * direct +
            0.032 * mist(x / 13, y / 9, z / 12),
        )
        const tint = (light * (keys.length - 1) + 0.12 + grain(x + 4 * z, y, 240) * 0.74) | 0
        shape.positions.push(p)
        shape.ids.push(Math.min(keys.length - 1, Math.max(0, tint)))
      }
    }
  }
  return shape.finish(id, name, keys)
}
