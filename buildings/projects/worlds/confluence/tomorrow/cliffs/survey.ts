import type { Point } from "astra-canvas"
import { clamp, blend, smooth } from "../shape.ts"
import { book, sites, trail, court, crossing, westArc, eastArc } from "../chart.ts"

// 这里的 y 是岩顶上表面。表面积决定开销，内陆只保留能把相邻列接在一起的厚度。
export const x0 = -124,
  z0 = -242,
  width = 316,
  depth = 434
export const index = (x: number, z: number) => (z - z0) * width + x - x0

export function hash(x: number, z: number, salt: number) {
  let n = Math.imul(x, 73856093) ^ Math.imul(z, 19349663) ^ Math.imul(salt, 364177)
  n = Math.imul(n ^ (n >>> 15), 0x27d4eb2d)
  return ((n ^ (n >>> 13)) >>> 0) / 4294967296
}
function noise(x: number, z: number, length: number, salt: number) {
  const a = x / length,
    b = z / length,
    i = Math.floor(a),
    j = Math.floor(b)
  const u = smooth(a - i),
    v = smooth(b - j)
  return blend(
    blend(hash(i, j, salt), hash(i + 1, j, salt), u),
    blend(hash(i, j + 1, salt), hash(i + 1, j + 1, salt), u),
    v,
  )
}

// 西坡石灰岩，北侧山脊，书库基座，东坡果园与南侧潮间带。
const hills = [
  [-99, 4, 15, 18, 8],
  [-91, 30, 26, 26, 11],
  [-105, -27, 20, 33, 18],
  [-78, -52, 39, 41, 30],
  [-75, -84, 27, 37, 38],
  [-105, -122, 22, 42, 43],
  [-71, -126, 48, 35, 51],
  [-65, -156, 43, 34, 58],
  [-39, -72, 23, 31, 46],
  [-39, -53, 16, 22, 31],
  [-44, -109, 16, 31, 65],
  [-20, -110, 34, 40, 53],
  [-78, -189, 36, 31, 77],
  [-25, -182, 47, 43, 87],
  [11, -184, 42, 44, 69],
  [20, -135, 54, 38, 48],
  [51, -156, 37, 46, 72],
  [64, -174, 24, 32, 91],
  [104, -172, 47, 41, 87],
  [134, -182, 36, 36, 120],
  [156, -197, 26, 29, 102],
  [177, -148, 19, 30, 72],
  [130, -134, 48, 44, 46],
  [83, -117, 45, 37, 63],
  [158, -110, 37, 49, 43],
  [157, -71, 32, 37, 32],
  [123, -71, 32, 30, 27],
  [128, -36, 34, 35, 18],
  [144, -18, 36, 33, 22],
  [167, 7, 27, 32, 24],
  [165, 38, 23, 36, 14],
  [43, -86, 73, 30, 24],
  [9, -56, 32, 31, 17],
  [74, -62, 35, 30, 17],
  [49, -42, 38, 23, 12],
  [77, -28, 22, 14, 16],
  [17, -3, 20, 20, 8],
  [93, 1, 19, 22, 9],
  [115, 26, 24, 29, 6],
  [-10, -18, 14, 20, 9],
  [-52, 72, 14, 12, 8],
  [-105, 56, 11, 9, 5],
  [-62, 17, 9, 11, 8],
  [-23, 48, 8, 9, 4],
  [151, 67, 17, 27, 10],
  [165, 97, 25, 25, 13],
  [124, 120, 31, 25, 11],
  [92, 143, 29, 23, 8],
  [116, 155, 21, 15, 8],
  [61, 156, 17, 12, 5],
  [143, 167, 22, 16, 9],
]

export const springs = [
  // 岩塍给瀑布让出的空间。x，后端 z，堰唇 z，水位，宽度，跌落下界
  [-37, -81, -62, 49, 10, 31],
  [-36, -62, -38, 31, 13, 16],
  [-34, -38, -20, 16, 15, 0],
  [65, -32, -16, 13, 11, 0],
  [134, -64, -49, 28, 7, 16],
  [133, -49, -34, 16, 8, 0],
] as const

interface Field {
  level: Int16Array
  bottom: Int16Array
  slope: Uint8Array
  moss: Float32Array
  reserve: Uint8Array
}

let cached: Field | undefined

export function survey() {
  if (cached) return cached
  const area = width * depth
  const level = new Int16Array(area),
    bottom = new Int16Array(area)
  const slope = new Uint8Array(area),
    moss = new Float32Array(area),
    reserve = new Uint8Array(area)
  const limit = new Int16Array(area).fill(200)

  // 对各个入口和步行轨迹做连续净空检查。主层平台下至少留下四格可见的柱脚。
  function protect([cx, y, cz]: Point, r: number, bleed = 8) {
    const radius = Math.ceil(r + bleed)
    for (let z = Math.round(cz) - radius; z <= cz + radius; z++) {
      if (z < z0 || z >= z0 + depth) continue
      for (let x = Math.round(cx) - radius; x <= cx + radius; x++) {
        if (x < x0 || x >= x0 + width) continue
        const i = index(x, z)
        const d = Math.hypot(x - cx, z - cz) - r
        if (d > bleed) continue
        limit[i] = Math.min(limit[i], Math.max(0, y - 4) + 2 * Math.max(0, d))
        if (d < bleed * 0.58) reserve[i] = 1
      }
    }
  }
  for (const item of Object.values(sites)) protect(item.at, item.radius + 1)
  for (const pt of [court, crossing, westArc, eastArc]) protect(pt, pt === court ? 17 : 11)
  protect(book, 23)
  for (const s of [-1, 1]) {
    protect([book[0] + s * 36, 20, book[2] + 3], 26)
    protect([book[0] + s * 36, 20, book[2] - 20], 27)
  }
  for (const { path, width: span } of Object.values(trail)) {
    for (let i = 1; i < path.length; i++) {
      const [x, y, z] = path[i - 1],
        [a, b, c] = path[i]
      const n = Math.ceil(Math.hypot(a - x, c - z) * 0.5)
      for (let j = 0; j <= n; j++) {
        const t = j / n
        protect([blend(x, a, t), blend(y, b, t), blend(z, c, t)], span * 0.5 + 1.5, 5)
      }
    }
  }

  for (let z = z0; z < z0 + depth; z++) {
    for (let x = x0; x < x0 + width; x++) {
      const i = index(x, z)
      const fine = noise(x, z, 2.9, 3)
      const band = 0.48 * noise(x, z, 18, 731) + 0.31 * noise(x, z, 7, 43) + 0.21 * fine
      const a = x + (noise(x, z, 19, 811) - 0.5) * 11 + (noise(x, z, 5.7, 57) - 0.5) * 4
      const b = z + (noise(x, z, 15, 573) - 0.5) * 13 + (fine - 0.5) * 3
      let h = 0
      for (const [cx, cz, dx, dz, peak] of hills) {
        const d = ((cx - a) / dx) ** 2 + ((cz - b) / dz) ** 2
        if (d >= 1.36) continue
        const shoulder = 1.06 - Math.sqrt(d)
        const scale = clamp(shoulder * 2.7)
        h = Math.max(h, peak * scale * (0.74 + 0.33 * shoulder))
      }
      const edge = Math.min(x - x0, z - z0, x0 + width - x - 1, z0 + depth - z - 1)
      const roughness = 0.64 + band * 0.71
      h *= roughness * smooth(clamp(edge / 12))
      // 略平的草台之间留一段陡壁。
      h += Math.sin(h * 0.78) * Math.min(1, h * 0.11)
      level[i] = Math.min(limit[i], Math.max(0, Math.round(h)))
      moss[i] = band
    }
  }

  for (const [cx, from, to, h, w, low] of springs) {
    const reach = Math.ceil(w * 0.5)
    for (let z = from - 1; z <= to + 7; z++)
      for (let x = cx - reach - 3; x <= cx + reach + 3; x++) {
        const i = index(x, z)
        reserve[i] = 1
        const d = Math.abs(x - cx)
        if (z > to) {
          if (d <= reach + 1) level[i] = Math.min(level[i], low)
        } else if (d <= reach - 1) {
          level[i] = h - 1
        } else if (d <= reach + 2) {
          level[i] = Math.min(limit[i], Math.max(level[i], Math.round(h + hash(x, z, 913) * 2)))
        }
      }
  }

  // 悬崖下方只补邻格看得到的剖面，岸线则延伸到海床下两格。
  for (let z = z0 + 1; z < z0 + depth - 1; z++)
    for (let x = x0 + 1; x < x0 + width - 1; x++) {
      const i = index(x, z),
        y = level[i]
      if (y <= 0) continue
      const low = Math.min(level[i - 1], level[i + 1], level[i - width], level[i + width])
      const high = Math.max(level[i - 1], level[i + 1], level[i - width], level[i + width])
      bottom[i] = low === 0 ? -4 : Math.min(y - 2, low - 1)
      slope[i] = Math.max(y - low, high - y)
    }
  cached = { level, bottom, slope, moss, reserve }
  return cached
}
