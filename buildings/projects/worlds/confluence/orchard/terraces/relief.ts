import { irrigate } from "./irrigation.ts"
import { blossomSites, lanes, pads } from "../plan.ts"
import { ellipse, grain, limit, mix, noise, rect, smooth } from "./noise.ts"

export const west = -192,
  north = -254,
  width = 318,
  depth = 479,
  BASE_Y = -12,
  PLINTH_H = 3,
  TILE_STRIDE = 24
const cells = width * depth
export const index = (x: number, z: number) => (z - north) * width + x - west

// 同一张测量表指导体素采样、树根高度、路灯和屋基。level 表示地表上表面。
// 0 为海，1 为坡地，2 为溪流，3 为田埂，4 为作物，5 为铺路，6 为台基，7 为灌水槽，8 为干草。
export interface Survey {
  level: Int16Array
  bottom: Int16Array
  slope: Uint8Array
  use: Uint8Array
  coast: Float32Array
  verge: Float32Array
  site: Float32Array
  row: Float32Array
}

function traces() {
  const verge = new Float32Array(cells).fill(36)
  const grade = new Float32Array(cells)
  for (const line of lanes)
    for (let k = 1; k < line.length; k++) {
      const [ax, ay, az] = line[k - 1],
        [bx, by, bz] = line[k]
      const dx = bx - ax,
        dz = bz - az,
        len = dx * dx + dz * dz
      for (let x = Math.min(ax, bx) - 12; x <= Math.max(ax, bx) + 12; x++)
        for (let z = Math.min(az, bz) - 12; z <= Math.max(az, bz) + 12; z++) {
          const t = limit(((x - ax) * dx + (z - az) * dz) / len)
          const d = Math.hypot(x - ax - dx * t, z - az - dz * t)
          const j = index(x, z)
          if (d < verge[j]) {
            verge[j] = d
            grade[j] = mix(ay, by, t)
          }
        }
    }
  return { verge, grade }
}

// 出水口对齐三个桥心；直段结束后才弯折。水头在北崖上，主跌水后余下两级浅滩。
export function brook(z: number) {
  const x =
    21 +
    10 * smooth(-146, -65, z) +
    8 * smooth(-41, 5, z) +
    21 * smooth(20, 94, z) +
    3 * Math.sin((z - 25) / 10) * smooth(22, 40, z) * smooth(90, 59, z) -
    4 * smooth(-60, -97, z) * smooth(-132, -100, z)
  const radius =
    4 +
    4 * smooth(-156, -139, z) +
    4 * smooth(-130, -110, z) +
    3 * smooth(-78, -52, z) +
    2 * smooth(-24, 2, z) -
    6 * smooth(19, 36, z) +
    3 * smooth(-7, 8, z) * smooth(40, 25, z) +
    5 * smooth(65, 95, z) +
    37 * smooth(108, 138, z)
  const y =
    1 * smooth(83, 69, z) +
    3 * smooth(63, 58, z) +
    3 * smooth(43, 37, z) +
    4 * smooth(-16, -23, z) +
    7 * smooth(-95, -116, z) +
    19 * smooth(-123, -128, z) +
    33 * smooth(-139, -145, z) +
    32 * smooth(-154, -159, z) +
    11 * smooth(-168, -172, z)
  return { x, radius, y: Math.round(y) }
}

const peaks = [
  // x,z,两轴半径,高,陡峭指数
  [-148, -158, 41, 62, 96, 0.74],
  [-123, -187, 45, 56, 124, 0.68],
  [-92, -161, 29, 54, 88, 0.57],
  [-71, -207, 44, 43, 103, 0.58],
  [-43, -176, 34, 46, 65, 0.62],
  [-11, -165, 34, 54, 119, 0.73],
  [21, -188, 45, 54, 108, 0.62],
  [49, -160, 23, 54, 126, 0.73],
  [75, -192, 40, 56, 94, 0.57],
  [101, -125, 26, 38, 75, 0.62],
  [-165, -48, 22, 26, 49, 0.69],
  [-154, 26, 37, 47, 48, 0.73],
  [-176, 5, 17, 31, 54, 0.68],
  [-146, 95, 29, 30, 38, 0.72],
  [-124, 139, 26, 27, 28, 0.72],
] as const

function ridge(x: number, z: number) {
  let h = 0
  const a = noise(x, z, 28, 301) * 15 + noise(x, z, 8, 302) * 6 + noise(x, z, 4, 303) * 2
  const b = noise(x, z, 19, 304) * 10 + noise(x, z, 6, 305) * 5 + noise(x, z, 3.5, 306)
  for (const [cx, cz, u, v, rise, power] of peaks) {
    const s = (x - cx + a) / u,
      t = (z - cz + b) / v
    const k = 1 - s * s - t * t
    if (k > 0) h = Math.max(h, rise * Math.pow(k, power))
  }
  const flutes = noise(x, z, 3.3, 307) * 5 + 7 * noise(x, z, 11, 308)
  return h + smooth(8, 38, h) * flutes
}

function shore(x: number, z: number) {
  const margin = Math.min(x - west, west + width - 1 - x, z - north, north + depth - 1 - z)
  const edge = 14 * noise(x, z, 18, 52) + 7 * noise(x, z, 6, 53) + 2.3 * noise(x, z, 2.9, 54)
  const d = -Math.min(
    ellipse(x + 57, z + 32, 123, 133),
    ellipse(x + 40, z + 143, 138, 103),
    ellipse(x + 76, z - 49, 90, 86),
    ellipse(x + 118, z - 89, 48, 67),
    ellipse(x + 148, z + 32, 37, 114),
    ellipse(x - 18, z - 26, 101, 73),
    ellipse(x - 65, z + 85, 51, 123),
    ellipse(x - 72, z - 42, 42, 61),
    ellipse(x - 92, z - 85, 21, 31),
    ellipse(x + 56, z - 141, 22, 14),
    ellipse(x + 131, z - 166, 22, 27),
    ellipse(x + 93, z - 170, 8, 9),
    ellipse(x + 19, z - 150, 10, 6),
    ellipse(x + 116, z - 198, 13, 8),
    ellipse(x - 114, z + 81, 8, 16),
  )
  return Math.min(d + edge, margin - 2.5)
}

function farm(x: number, z: number) {
  // 地垄随等高线回转。山脚承接宫道，河东一片缓坡朝海。
  if (x >= 40)
    return (
      13.4 - 0.039 * z - 0.051 * (x - 77) + 2.12 * Math.sin((x - 72 - z * 0.29) / 12) - 1.2 * Math.sin(z / 7.5)
    )
  return (
    23.2 -
    0.141 * (z + 4) -
    0.035 * (x + 80) -
    4.1 * Math.sin((x + 55) / 27 + z * 0.047) -
    2.2 * Math.cos(z * 0.049 - (x + 47) / 16) -
    4.5 * smooth(-47, -5, x)
  )
}

let cached: Survey | undefined

export function survey() {
  if (cached) return cached
  const { verge, grade } = traces()
  const level = new Int16Array(cells)
  const bottom = new Int16Array(cells)
  const use = new Uint8Array(cells)
  const slope = new Uint8Array(cells)
  const site = new Float32Array(cells)
  const row = new Float32Array(cells)
  const coast = new Float32Array(cells)

  for (let z = north; z < north + depth; z++) {
    const creek = brook(z)
    for (let x = west; x < west + width; x++) {
      const i = index(x, z)
      const detail = noise(x, z, 6, 109),
        toss = grain(x, z, 33)
      let reserve = 80,
        base = 0,
        transition = 0
      for (const [cx, top, cz, a, b, extra] of pads) {
        const d = rect(x - cx, z - cz, a, b)
        if (d >= reserve) continue
        reserve = d
        base = top
        transition = extra
      }
      const distance = verge[i]
      const millApron = rect(x + 22, z - 72, 18, 15)
      const mouth = rect(x - 13, z - 87, 19, 19)
      const wharf = Math.min(millApron, mouth)
      reserve = Math.min(reserve, rect(x - 13, z - 94, 19, 26))
      site[i] = Math.min(
        reserve,
        rect(x - 39, z - 12, 35, 8),
        rect(x - 60, z - 105, 22, 5),
        rect(x - 31, z + 48, 21, 4),
        rect(x + 77, z + 55, 11, 15),
        rect(x + 22, z - 95, 40, 7),
      )
      const shoreDepth = shore(x, z)
      let land = Math.max(shoreDepth, 2.1 - reserve, 5 - distance)
      const aperture = Math.abs(x - creek.x)
      const crest = Math.abs(z - 12) <= 9 || Math.abs(z + 48) <= 5 || Math.abs(z - 105) <= 6
      const bank = aperture - creek.radius + (crest ? 0 : detail * 3.2 + noise(x, z, 16, 333) * 4.7)
      if (z < -186 || z > 140) land -= 0.4
      if (z >= -180 && bank <= 0 && reserve > 0.5 && distance > 3) {
        if (z <= 106 || (x > 38 && z <= 121 && land > -2)) {
          level[i] = creek.y
          use[i] = 2
          coast[i] = bank
        } else coast[i] = -25
        continue
      }
      if (z > 80 && x > -82 && x <= 37) {
        // 水车坑和面包房南岸落在海上。磨坊另有实体砌石基础。
        const lip = 89 + 7 * noise(x, z, 12, 470) + 4 * detail + 38 * smooth(-42, -71, x)
        land = Math.min(land, Math.max(lip, x >= -4 ? 104 : 84) - z)
      }
      if (z >= 90 && x >= 100) land = Math.min(land, 103 + 4 * detail - x)
      coast[i] = land
      if (land <= 0) continue

      const stone = ridge(x, z)
      const edge = Math.min(land, z < -180 ? 80 : bank)
      const fertile = farm(x, z)
      const western = x < 40 && z > -13 + 11 * noise(x, z, 21, 101)
      const eastern = x > 40 && z > 11 && z < 97
      const fields = (western || eastern) && z < 134 && stone < 6 && x > -158
      const shelf = fertile / 2.7
      row[i] = fields ? shelf + 0.01 * toss : -1
      const crop =
        fields &&
        edge > 3.8 &&
        reserve > 1.5 &&
        distance > 3.4 &&
        wharf > 2 &&
        site[i] > 0.9 &&
        (x > -40 || z < 106 || x < -83) &&
        !(x < -136 && z > 87)
      const fieldTop = mix(fertile, 2.7 * (Math.floor(shelf) + 0.45), crop ? 0.86 : 0.21)
      const garden = 8 + 14 * smooth(24, -68, z) + 12 * noise(x, z, 43, 66) + 4 * detail
      const h = fields ? fieldTop : garden
      const shelfBase = Math.min(36, 4 + 13 * smooth(27, -70, z))
      let y = Math.max(h, shelfBase + stone)
      y = mix(1, y, smooth(-1, stone > 20 ? 19 : 13, land))
      if (z > -188) {
        const run = z < -112 ? 14 : 7
        const lip = creek.y + 1 + 1.4 * detail + Math.max(0, bank) * 0.51
        y = mix(y, mix(lip, y, smooth(0, run, bank)), smooth(-188, -180, z))
        if (bank < 9) y = Math.max((creek.y + 1 + smooth(0, 8, bank) * 3) * smooth(-188, -180, z), y)
      }
      y = mix(y, base, smooth(transition || 1, 0, reserve))
      y = mix(y, grade[i], smooth(11, 3, distance))
      if (reserve <= 0) y = base
      if (x <= -66 && x >= -88 && z >= -70 && z <= -40) y = 24 + Math.floor((-z - 40) / 2)
      if (wharf <= 0) y = 4
      if (z <= 110 && z >= 100 && x >= 30 && x <= 41) y = 4 + Math.max(0, Math.min(5, Math.floor((x - 30) / 2)))
      if (z <= 110 && z >= 100 && x >= 80 && x <= 108) y = 9
      level[i] = Math.max(1, Math.min(157, Math.round(y)))
      use[i] =
        distance <= 2.4 + 0.4 * detail
          ? 5
          : reserve <= 0
            ? 6
            : crop
              ? shelf - Math.floor(shelf) < 0.16
                ? 3
                : 4
              : 1
    }
  }
  for (let z = north + 1; z < north + depth - 1; z++)
    for (let x = west + 1; x < west + width - 1; x++) {
      const i = index(x, z)
      if (!use[i]) continue
      const a = level[i - 1],
        b = level[i + 1],
        c = level[i - width],
        d = level[i + width]
      const lowest4 = Math.min(a, b, c, d, level[i])
      slope[i] = Math.max(level[i] - lowest4, Math.max(a, b, c, d) - level[i])

      const j = x - west,
        k = z - north
      const bulkhead =
        j % TILE_STRIDE === 0 ||
        j % TILE_STRIDE === TILE_STRIDE - 1 ||
        k % TILE_STRIDE === 0 ||
        k % TILE_STRIDE === TILE_STRIDE - 1
      // 果园麦田低地 (level <= 20)、分块隔墙与近海岩岸 100% 全实心直达水下基岩 BASE_Y (-12)
      let lowSolid = use[i] === 2 ? level[i] - 3 : level[i] - 1
      let touchesSea = false
      for (let dz = -1; dz <= 1; dz++)
        for (let dx = -1; dx <= 1; dx++) {
          const ni = index(x + dx, z + dz)
          if (!use[ni]) {
            touchesSea = true
            lowSolid = Math.min(lowSolid, BASE_Y)
          } else {
            const ns = use[ni] === 2 ? level[ni] - 3 : level[ni] - 1
            if (ns < lowSolid) lowSolid = ns
          }
        }
      const cand = Math.max(BASE_Y, lowSolid - 12)
      bottom[i] =
        touchesSea || bulkhead || level[i] <= 20 || cand <= BASE_Y + PLINTH_H + 3 ? BASE_Y : cand
      if (use[i] === 4 && slope[i] > 4) use[i] = 3
    }
  for (const [x, z] of blossomSites)
    for (let dx = -3; dx <= 3; dx++)
      for (let dz = -3; dz <= 3; dz++) {
        const j = index(x + dx, z + dz)
        if (dx * dx + dz * dz <= 10 && (use[j] === 3 || use[j] === 4)) use[j] = 1
      }
  irrigate(use, level, width)
  return (cached = { level, bottom, slope, use, coast, verge, site, row })
}

export const height = (x: number, z: number) => survey().level[index(x, z)]
