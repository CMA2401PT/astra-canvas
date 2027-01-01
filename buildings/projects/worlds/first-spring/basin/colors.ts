import type { Material, Palette } from "astra-canvas"
import { isDioramaFloor, sampleGeologicalStrata } from "@/shared/lib/relief.ts"
import { noise, hash, smooth, sat, index } from "../survey.ts"
import { BASE_Y, PLINTH_H, land, iceEdge, snow } from "./land.ts"

export const palette: Palette = {}
export const blocks: Record<string, string> = {}
function ramp(id: string, name: string, colors: string, java: string, options: Partial<Material> = {}) {
  const keys = java.split(" ")
  return colors.split(" ").map((c, i) => {
    const key = id + i
    palette[key] = { name: name + (i + 1), color: "#" + c, pattern: "grain", texture: 0.21, ...options }
    blocks[key] = "minecraft:" + keys[Math.min(i, keys.length - 1)]
    return key
  })
}
const pick = (keys: string[], t: number) => keys[Math.min(keys.length - 1, Math.floor(sat(t) * keys.length))]
const flakes = ramp(
  "snow",
  "积雪",
  "afc6e1 c4d9f0 d7e5fa e3edf9 edf5ff f7fbff fffdff",
  "packed_ice white_concrete snow_block snow_block snow_block snow_block snow_block",
)
const slate = ramp(
  "slate",
  "片麻岩",
  "34384b 495268 61657a 6c7084 81879c 9596a6 b3b8c3",
  "deepslate polished_basalt tuff andesite stone light_gray_wool diorite",
  { texture: 0.53 },
)
const plinth = ramp("plinth", "深板岩底座", "222634", "deepslate_tiles", { pattern: "tile", texture: 0.22 })
const vein = ramp("vein", "矿脉嵌线", "b87e49", "raw_copper_block", { pattern: "metal", texture: 0.26 })
const ice = ramp(
  "ice",
  "河冰",
  "4882b1 69a7d1 86bfe4 9ecdee b4dbf8 c2e4ff d9f4ff",
  "blue_ice blue_ice blue_ice packed_ice packed_ice packed_ice snow_block",
  { pattern: "water", texture: 0.19 },
)
const fissure = ramp(
  "lead",
  "冰隙",
  "143058 215180 2879a5 379fc3 70e1f5 aceafb",
  "lapis_block cyan_concrete blue_ice blue_ice packed_ice packed_ice",
  { pattern: "water", texture: 0.17 },
)
const warmWater = ramp(
  "spring",
  "湍泉",
  "b6f9ee 83f3e9 51dfd9 2acac7 0cb0b4 029aa8 06899c 0d748d 116085",
  "water",
  { opacity: 0.83, pattern: "water", texture: 0.16 },
)
const gravel = ramp(
  "bed",
  "浅滩",
  "caffe7 78ead5 31c4be 1ea1a6 158a97 0a6485",
  "prismarine_bricks prismarine_bricks prismarine waxed_oxidized_copper dark_prismarine cyan_concrete",
  { texture: 0.34 },
)
const bank = ramp(
  "shore",
  "卵石",
  "66746f 8e9790 a5ae9e bdbfae dddbc8 e9dfc3",
  "tuff andesite light_gray_wool polished_diorite calcite smooth_sandstone",
  { texture: 0.43 },
)
const grass = ramp(
  "green",
  "地衣与苔草",
  "304e41 427044 538c44 72a440 86b441 9fc442 b6d051",
  "moss_block moss_block grass_block grass_block grass_block moss_block moss_block",
  { pattern: "leaf", texture: 0.39 },
)
const drifts = ramp("crust", "风积雪檐", "e1edff f8fbff", "snow_block", { shape: "slab", texture: 0.12 })
const petal = ramp(
  "bloom",
  "草花",
  "fff4be ffc317 ffa315 ff672a fe394d ff5e8c ffa5ce dda7ff a26cec 7598ff fff9f0",
  "oxeye_daisy dandelion torchflower orange_tulip poppy pink_tulip pink_tulip allium allium cornflower azure_bluet",
  { shape: "flower", pattern: "leaf", texture: 0.26, glow: 0.08 },
)
const clump = ramp(
  "mound",
  "簇花",
  "f4cf4e f99939 fd576c f984a5 ffb0ce b58ee3 8977df ffe7dc",
  "yellow_wool orange_wool red_wool pink_wool cherry_leaves magenta_wool purple_wool pale_oak_leaves",
  { pattern: "leaf", texture: 0.36 },
)
const tuft = ramp("tuft", "草穗", "537835 80a934 a4c34e d7d474", "fern short_grass short_grass short_grass", {
  shape: "flower",
  pattern: "leaf",
  texture: 0.46,
})
const reeds = ramp(
  "reed",
  "莎草",
  "4a722e 739832 9fae41 c0c455",
  "moss_block moss_block azalea_leaves oak_leaves",
  { pattern: "leaf", texture: 0.46 },
)
const moss = ramp("moss", "泥炭", "3b4336 665c48 937d5f", "mud rooted_dirt dirt")

const warmGeology = {
  plinth: plinth[0],
  trim: vein[0],
  bedrock: slate,
  subsoil: [moss[0], moss[1], bank[1], bank[0]],
}
const coldGeology = {
  plinth: plinth[0],
  trim: vein[0],
  bedrock: slate,
  subsoil: [slate[2], slate[3], bank[0], bank[2]],
}

function mountain(x: number, y: number, z: number, slope: number, n: number) {
  const faults = noise(x + y * 0.64, z + y * 0.54, 12, 80)
  const band = Math.sin(0.66 * y - 0.21 * x - 0.24 * z + 3 * faults)
  const light = n * 0.24 + 0.35 * noise(x, z, 27, 94) + 0.4 * faults + band * 0.09
  return pick(slate, light - 0.08 * smooth(2, 7, slope) + 0.12 * smooth(100, 200, y))
}

function floe(x: number, z: number, heat: number, depth: number, n: number) {
  const pool = noise(x, z, 36, 72),
    wave = noise(x, z, 6, 71)
  const edge = iceEdge(x + 2.8 * wave, z + 2.5 * noise(x, z, 8, 32), 35)
  const thaw = smooth(-29, 17, heat)
  const distance = edge + (n - 0.5) * 1.2
  if (distance < 0.56 + thaw * 5)
    return pick(fissure, distance < 0.43 + thaw * 3 ? 0.36 + wave * 0.23 - thaw * 0.2 + n * 0.1 : 0.8 + n * 0.2)
  if (pool < 0.21 + 0.13 * smooth(11, 0, depth) && wave > 0.24) return flakes[4]
  const white = distance < 1.35 + thaw * 6 || iceEdge(x + 3 * pool, z + 3 * wave, 14) < 0.35
  return pick(
    ice,
    0.21 + 0.43 * pool + 0.23 * wave + 0.07 * n + 0.28 * smooth(13, 0, depth) + (white ? 0.25 : 0) - 0.13 * thaw,
  )
}

function meadow(x: number, z: number, n: number, bankDist: number) {
  return 0.62 * noise(x, z, 18, 101) + 0.29 * noise(x, z, 5, 102) + 0.21 * n - 0.28 * smooth(10, 0, bankDist)
}

// 远看连成花带，近看是有留白的花丛。各带有主色，也有相邻的伴生色。
function bloom(x: number, z: number, n: number, wet: number, density: number) {
  const group = noise(x, z, 4, 15)
  const k = noise(x + 8 * group, z * 0.86, 26, 552)
  const m = noise(x * 0.65, z + 7 * k, 13, 554) * 0.7 + 0.3 * noise(x, z, 5, 555)
  const patch = smooth(0.38, 0.68, m) * density
  if (n > 0.14 + patch * 0.77) return
  const r = hash(x, z, 13),
    choice = hash(x, z, 14)
  if (wet < 2.4 && r < 0.55) return pick(reeds, choice)
  if (n > patch * 0.88 || choice < 0.09) return pick(tuft, group * 0.5 + 0.5 * r)
  const tone = noise(x + 12 * k, z + 4 * m, 28, 556) * 0.71 + 0.23 * group + 0.06 * choice
  const idx = tone < 0.29 ? 8 : tone < 0.42 ? 5 : tone < 0.54 ? 1 : tone < 0.69 ? 4 : tone < 0.79 ? 7 : 9
  if (r < 0.24 && m > 0.55)
    return clump[
      idx === 8 ? 6 : idx === 7 ? 5 : idx === 9 ? 7 : idx === 5 ? 4 : idx === 4 ? (choice < 0.55 ? 2 : 3) : choice < 0.72 ? 0 : 1
    ]
  return petal[r > 0.93 ? 10 : r > 0.7 ? idx + 1 : idx]
}

export function sample(x: number, y: number, z: number, density: number) {
  const i = index(x, z),
    { level, bed, water, heat, slope, bottom, sites, roads } = land()
  const h = level[i] - 1,
    b = bed[i],
    w = water[i],
    t = heat[i]
  if (y > h + 1 || y < BASE_Y) return
  // 全图 100% 封底沙盘底座：无论从世界正下方仰视还是 Solo 任意分块，底面均完整封闭绝不透空。
  if (isDioramaFloor(y, BASE_Y, PLINTH_H)) {
    return y <= BASE_Y + 1 ? plinth[0] : vein[0]
  }
  if (y < bottom[i]) return

  const n = hash(x, z, 135),
    cold = snow(x, z, t)

  // 1. 水域剖面：多格深度的真实水体、浮冰层、砾石河床与床下褶皱基岩地层
  if (w <= 0) {
    if (y === h + 1) {
      if (t > 0 || t < -25 || -w > 26 || n > 0.64) return
      if (iceEdge(x, z, 24) > 4 + t * 0.07 && noise(x, z, 7, 170) > 0.55) return drifts[0]
      return
    }
    if (y > b) {
      const subDepth = h - y
      if (t <= 0) {
        if (subDepth === 0) return floe(x, z, t, -w, n)
        if (subDepth === 1 && t < -8) return pick(ice, 0.25 + 0.35 * noise(x, z, 14, 244))
        // 冰盖下方的深寒暗水层
        return pick(fissure, sat(0.15 + 0.18 * (y - b) + 0.12 * noise(x, z, 12, 188)))
      }
      const ripple = 0.125 * noise(x, z, 7, 111) + 0.09 * noise(x, z, 21, 112) + 0.084 * n
      const foam = subDepth === 0 && ((z < 102 && z > 80 && Math.abs(x) < 9 && n < 0.44) || (w > -0.9 && n < 0.23))
      const depthBias = subDepth * 0.14
      return pick(warmWater, foam ? 0.03 : -0.035 * w + depthBias + ripple - 0.069)
    }
    if (y >= b - 1) {
      return t > 0
        ? pick(gravel, -w / 22 + 0.16 * noise(x, z, 6, 57))
        : pick(bank, 0.25 + 0.4 * noise(x, z, 10, 211))
    }
    return sampleGeologicalStrata(x, y, z, b - 1, BASE_Y, t > 0 ? warmGeology : coldGeology, 4430)
  }

  // 2. 陆地表层植物与雪檐 (y === h + 1)
  if (y === h + 1) {
    if (roads[i] < 0.7 || sites[i] < 1.5 || (x >= -321 && x <= -289 && z >= -210 && z <= -176)) return
    if (cold) {
      if (h < 100 && slope[i] < 2 && noise(x + z * 0.38, z * 0.7, 7, 82) > 0.77 && n > 0.29) return drifts[1]
      return
    }
    if (slope[i] > 1 || w < 1 || (w < 2 && n < 0.5) || t < 0) return
    return bloom(x, z, n, w, density)
  }

  // 3. 陆地地下剖面与深谷岩壁 (y < h)
  if (y < h) {
    if (cold) {
      const shelf = noise(x, z, 23, 81)
      if (h - y < 2 + 2 * shelf && (h - y === 1 || slope[i] < 4 + shelf * 4) && shelf * 2 + n * 0.48 > 0.47)
        return flakes[2]
      if (y > 6) return mountain(x, y, z, slope[i], hash(x, z, y))
      return sampleGeologicalStrata(x, y, z, h, BASE_Y, coldGeology, 4430)
    }
    if (h - y <= 2) return w < 3 ? pick(bank, n * 0.8) : pick(moss, n)
    return sampleGeologicalStrata(x, y, z, h, BASE_Y, warmGeology, 4430)
  }

  // 4. 陆地顶面 (y === h)
  if (cold) {
    const f = noise(x, z, 13, 143)
    if (
      slope[i] > 0.95 + f * 2.6 + noise(x, z, 46, 81) * 2.4 + n * 0.75 ||
      (h < 93 && slope[i] > 0 && noise(x, z, 26, 87) < 0.1 && n < 0.84)
    )
      return mountain(x, y, z, slope[i], n)
    return pick(
      flakes,
      0.37 +
        0.46 * noise(x + 0.45 * z, z, 33, 145) +
        0.13 * f +
        0.11 * n -
        0.1 * slope[i] -
        0.09 * smooth(11, 0, w),
    )
  }
  if (w < 1 || (w < 2 && n < 0.5)) return pick(bank, noise(x, z, 6, 119) * 0.65 + n * 0.35)
  const m = meadow(x, z, n, w)
  return pick(grass, m)
}
