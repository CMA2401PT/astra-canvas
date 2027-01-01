import { computeDeepBottom } from "@/shared/lib/relief.ts"
import {
  W,
  D,
  X,
  Z,
  index,
  sat,
  smooth,
  noise,
  hash,
  mix,
  dist,
  rect,
  lines,
  route,
  haven,
  dish,
  solar,
  core,
  compute,
  research,
} from "../survey.ts"
import { turbines } from "../terrain-plan.ts"
import { waterways, heating } from "./deltas.ts"
import { mountains, crag } from "./ridges.ts"

export const BASE_Y = -22
export const TILE_STRIDE = 64
export const PLINTH_H = 3

export interface Landscape {
  level: Int16Array
  bed: Int16Array
  bottom: Int16Array
  slope: Uint8Array
  water: Float32Array
  heat: Float32Array
  roads: Float32Array
  sites: Float32Array
}
const area = W * D
let cached: Landscape | undefined

// 用路线的有符号边距退让河谷两岸的树木。较低的栈道沿路放坡，高架桥保留下方水面。
function rights() {
  const roads = new Float32Array(area).fill(24)
  const grade = new Float32Array(area).fill(300)
  for (const line of Object.values(lines)) {
    const { length, get } = route(line)
    for (let s = 0; s < length + 1; s += 1.8) {
      const { x, z, y } = get(s),
        h = Math.round(y)
      for (let dz = -19; dz <= 19; dz++)
        for (let dx = -19; dx <= 19; dx++) {
          const a = Math.floor(x) + dx,
            b = Math.floor(z) + dz
          const i = index(a, b),
            d = dist(a + 0.5 - x, b + 0.5 - z) - line.width / 2
          roads[i] = Math.min(roads[i], d)
          grade[i] = Math.min(grade[i], h - (line.pipe ? 6 : 0) + Math.max(0, d - 1) * 0.7)
        }
    }
  }
  return { roads, grade }
}

export function land(): Landscape {
  if (cached) return cached
  const level = new Int16Array(area),
    bed = new Int16Array(area)
  const water = waterways(),
    heat = heating(),
    mountainsBase = mountains(),
    sites = new Float32Array(area)
  const { roads, grade } = rights()
  for (let z = -Z; z < Z; z++)
    for (let x = -X; x < X; x++) {
      const i = (z + Z) * W + x + X,
        u = x + 0.5,
        v = z + 0.5
      const a = noise(u, v, 41, 16) - 0.5,
        b = noise(u, v, 16, 17) - 0.5
      const c = noise(u, v, 6.4, 18) - 0.5,
        d = noise(u, v, 2.5, 19) - 0.5,
        h = hash(x, z, 11) - 0.5
      const edge = b * 8 + c * 4 + d * 1.6 + h * 1.1
      const fusion = dist(u - core[0], v - core[2]) - 152
      const ai = rect(u - compute[0], v - compute[2], 108, 99, 18)
      const lab = rect(u - research[0], v - research[2], 100, 90, 20)
      const spa = dist(u - haven[0], v - haven[2]) - 32
      const sun = dist(u - solar[0], v - solar[2]) - 26
      const scope = dist(u - dish[0], v - dish[2]) - 30
      const site = Math.min(fusion, ai, lab, spa, sun, scope)
      sites[i] = site
      let warm = -heat[i] + a * 43 + b * 21 + c * 10 + d * 5 + h * 4
      warm = Math.max(warm, -Math.min(fusion, ai, lab) + 12 + 2 * edge + 27 * a)
      heat[i] = warm
      // 低地近岸保留一格滩头，出水口上游留在电站内部。
      const source = Math.abs(u) < 13 && v > 79 && v < 101
      let bank = water[i] + (source ? edge * 0.15 : edge + a * 6)
      bank = Math.max(bank, source ? Math.max(82 - v, Math.abs(u) - 8.5) : 1.5 - site)
      if (source && v < 91) bank = Math.max(82 - v, Math.abs(u) - 8)
      water[i] = bank
      let y: number
      if (bank <= 0) {
        // 五级溢流堰，高台与深湖相差五格。
        y = source ? 1 + Math.round(5 * smooth(99, 86, v + c)) : 1
      } else {
        const drumlin = noise(u, v, 122, 36),
          drift = noise(u + 0.32 * v, v, 57, 220)
        const alpine = crag(x, z, mountainsBase) * smooth(0, 35, site) * 0.9
        const chill = smooth(11, -60, warm)
        const hills = (1 + 27 * Math.pow(drumlin, 2.2) + 9 * drift + 6 * a + 2.6 * b + c) * chill
        const grass = 5 + 1.9 * a + 1.7 * b + c
        const shore = smooth(-4, 42, bank)
        y = 1.7 + (grass * (1 - chill) + hills) * shore + alpine * smooth(-13, 36, bank)
        y += smooth(5, 24, bank) * 0.5 * c
        if (site < 22) {
          const top = site === ai || site === sun ? 10 : site === scope ? 15 : site === spa ? 8 : 6
          y = mix(y, top, 1 - smooth(0, Math.min(21, site + bank + 1), site))
        }
        y = Math.max(2, Math.min(grade[i], y))
        if (site <= 0) y = site === ai || site === sun ? 10 : site === scope ? 15 : site === spa ? 8 : 6
        if (source && bank < 5) y = Math.max(2, 1.8 + 4.3 * smooth(100, 86, v))
      }
      // 峡谷尽头是一段高位冰川，冰舌垂落到低处的封冻河床。
      if (z < -369 && x < 0) {
        const glacier = smooth(-369, -573, z) * smooth(-60, -181, x) * smooth(-536, -350, x)
        const ice = glacier * (102 + 18 * a + 9 * b + 4 * c)
        y = Math.max(y, ice + Math.min(y * 0.37, 10))
      }
      const rounded = Math.round(y)
      level[i] = rounded
      // 暖泉河网与北方冰河、冰隙全流域开挖 3~6 格深河床与冰下水体
      if (bank <= 0) {
        const surface = rounded - 1
        const channelDepth = Math.min(6, 3 + Math.floor(smooth(0, 14, -bank) * 3.4))
        bed[i] = Math.max(BASE_Y + 6, surface - channelDepth)
      } else {
        bed[i] = rounded - 1
      }
    }
  // 修平塔座，外沿顺接自然坡面。
  for (const [cx, cz] of turbines) {
    const pad = level[index(cx, cz)]
    for (let x = cx - 22; x <= cx + 22; x++)
      for (let z = cz - 22; z <= cz + 22; z++) {
        const i = index(x, z)
        level[i] = Math.round(mix(pad, level[i], smooth(10, 22, dist(x - cx, z - cz))))
        if (water[i] > 0) bed[i] = level[i] - 1
      }
  }
  // 厚实沙盘地质体：
  // 1. 整个中央盆地、花洲、河床、聚变站与算力园区（level <= 12，占全图 60%+）100% 全实心直通 BASE_Y (-22)，零空腔；
  // 2. 高山峰峦拥有 14 格厚实连续片麻岩层 + 每 64×64 分块六面封闭地质岩芯隔墙 + 全图 100% 封底深板岩基座！
  const { bottom, slope } = computeDeepBottom(level, W, D, {
    baseY: BASE_Y,
    crustDepth: 14,
    borderWidth: 2,
    bulkheadStride: TILE_STRIDE,
    plinthHeight: PLINTH_H,
    fullSolidBelowY: 12,
    solidSurfaceAt: (i) => (water[i] <= 0 ? bed[i] : level[i] - 1),
  })
  return (cached = { level, bed, bottom, slope, water, heat, roads, sites })
}
export const height = (x: number, z: number) => land().level[index(x, z)]

// 第一、二近的浮冰晶核的距离差。温度越高，冰隙越宽，边缘越碎。
export function iceEdge(x: number, z: number, scale: number) {
  const a = x / scale,
    b = z / scale
  let first = 10,
    second = 10
  for (let dz = -1; dz <= 1; dz++)
    for (let dx = -1; dx <= 1; dx++) {
      const u = Math.floor(a) + dx,
        v = Math.floor(b) + dz
      const d = (u + 0.1 + 0.8 * hash(u, v, 83) - a) ** 2 + (v + 0.1 + 0.8 * hash(u, v, 84) - b) ** 2
      if (d < first) {
        second = first
        first = d
      } else if (d < second) second = d
    }
  return (Math.sqrt(second) - Math.sqrt(first)) * scale
}
export function snow(x: number, z: number, warm: number) {
  return warm < 0 && (warm < -6 || hash(x, z, 331) > sat((6 + warm) * 0.093))
}
