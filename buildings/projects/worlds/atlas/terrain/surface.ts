import type { Fill, Material, Palette, Part } from "astra-canvas"
import {
  dioramaColumnSpans,
  isDioramaFloor,
  sampleGeologicalStrata,
  type GeologicalCutPalette,
} from "@/shared/lib/relief.ts"
import { depth, dry, Region, width } from "./coast.ts"
import { clamp, hash, landscape, noise } from "./topography.ts"
import { lagoon } from "./lagoon.ts"

export const BASE_Y = -20
const PLINTH_H = 3
const TILE_STRIDE = 64
const BORDER_W = 2
const SHALLOW_LIMIT = 48

export const palette: Palette = {
  plinth: {
    name: "沙盘深板岩底座",
    color: "#22262e",
    pattern: "tile",
    texture: 0.14,
    java: "minecraft:deepslate_tiles",
  },
  trim: {
    name: "测绘铜嵌线",
    color: "#a87e4b",
    pattern: "metal",
    texture: 0.12,
    java: "minecraft:copper_block",
  },
}

const ramp = (
  key: string,
  name: string,
  colors: string[],
  pattern: Material["pattern"] = "grain",
  texture = 0.36,
  opacityAt?: (index: number, count: number) => number,
) => {
  return colors.map((c, i) => {
    const id = key + i
    const opacity = opacityAt ? opacityAt(i, colors.length) : undefined
    palette[id] = {
      color: "#" + c,
      name: name + (i + 1),
      pattern,
      texture,
      ...(opacity !== undefined && opacity < 0.999 ? { opacity } : {}),
    }
    return id
  })
}
const pick = (keys: string[], value: number) =>
  keys[Math.min(keys.length - 1, Math.floor(keys.length * clamp(value)))]

const sea = ramp(
  "sea",
  "海蓝",
  [
    "62f8ee",
    "46f6f0",
    "39f3f5",
    "21eef6",
    "19e9f4",
    "0fe3f3",
    "03ddef",
    "00d5ed",
    "00cdea",
    "00c4e7",
    "00bce5",
    "00b2de",
    "00a8d6",
    "039ed0",
    "0295ca",
    "038bc2",
    "0681bb",
    "0778b1",
    "0a71ad",
    "0b6ba6",
    "0c66a3",
    "0d629e",
    "0e609c",
    "0e5f9b",
  ],
  "water",
  0.13,
  (i) => (i < 12 ? Number((0.76 + i * 0.018).toFixed(2)) : 1),
)
const lake = ramp(
  "lake",
  "山湖",
  ["65eaca", "33dabe", "14b59e", "0c8c7d", "0b6c61", "0a554f", "0b4843", "093e3b", "093735"],
  "water",
  0.18,
  (i) => (i < 5 ? Number((0.78 + i * 0.04).toFixed(2)) : 1),
)
const meadow = ramp("meadow", "草甸", ["71924e", "799d54", "88aa58", "8eaf5b", "a2b966"])
const ground = ramp(
  "floor",
  "林下",
  ["172f26", "193825", "22432a", "23512c", "285d28", "386b2b", "537834"],
  "leaf",
  0.43,
)
const granite = ramp("stone", "裸岩", ["3c4149", "4d5053", "5b6065", "747674", "858784", "97998f"])
const sand = ramp("sand", "潮痕", ["777867", "8e8d74", "b6ac87", "d6c38f", "e9d8af"])
const park = ramp("park", "花岛草地", ["42572d", "576d36", "738348", "8e9d51", "a2b368"])
const lawn = ramp("lawn", "城区绿地", ["344634", "414f3d", "4d6044", "596c48", "667b49"])
const reef = ramp("reef", "礁石", ["554735", "635f43", "708540", "a49260"])

const cutPalette: GeologicalCutPalette = {
  plinth: "plinth",
  trim: "trim",
  bedrock: ["stone0", "stone1", "stone2", "stone3", "stone4", "stone5"],
  subsoil: ["sand0", "sand1", "reef0", "reef1"],
}

const waterOf = (x: number, z: number, d: number, isLake: boolean, tide: number, n: number) => {
  const ripple = (noise(x, z, 5, 51) - 0.5) * 0.8 + (noise(x, z, 19, 43) - 0.5) * 2
  const depthVal = (d / 3 + ripple + n - 0.5) / tide
  return isLake ? pick(lake, depthVal / 14) : pick(sea, depthVal / 28)
}

function isBulkhead(x: number, z: number) {
  return (
    x < BORDER_W ||
    z < BORDER_W ||
    x >= width - BORDER_W ||
    z >= depth - BORDER_W ||
    x % TILE_STRIDE === 0 ||
    x % TILE_STRIDE === TILE_STRIDE - 1 ||
    z % TILE_STRIDE === 0 ||
    z % TILE_STRIDE === TILE_STRIDE - 1
  )
}

function waterFloorAt(shoalDist: number, isLake: boolean): number {
  if (isLake) {
    return -1 - Math.min(4, 2 + Math.floor(shoalDist / 7))
  }
  if (shoalDist >= SHALLOW_LIMIT) return -5
  return -1 - Math.min(5, 2 + Math.floor(shoalDist / 10))
}

function groundAt(i: number, x: number, z: number, h: number, tide: number) {
  const { region, biome, shoals, clearance } = landscape()
  const r = region[i],
    n = hash(x, z, 2)
  if (!dry(r)) return waterOf(x, z, shoals[i], r === Region.Lake, tide, n)
  const patch = noise(x, z, 14, 5) * 0.58 + noise(x, z, 4, 38) * 0.25 + n * 0.17
  if (r === Region.Reef) return pick(reef, patch)
  const bank =
    x > 0 &&
    z > 0 &&
    x < width - 1 &&
    z < depth - 1 &&
    (shoals[i - 1] || shoals[i + 1] || shoals[i - width] || shoals[i + width])
  if (bank && n < 0.68) return pick(sand, patch)
  if (r === Region.Retreat) return pick(ground, patch + 0.14)
  if (r === Region.Gardens) return pick(park, patch + 0.05)
  if (biome[i]) {
    if (h > 26 && patch + h / 160 > 0.89) return pick(granite, noise(x, z, 5, 55) * 0.56 + 0.4 * n)
    const altitude = clamp(h / 35)
    const greens = noise(x, z, 74, 10) * 0.4 + patch * 0.6 + 0.12 - 0.24 * altitude
    return pick(ground, greens + (clearance[i] < 12 ? 0.1 : 0))
  }
  const edge = 38 * (patch - 0.5)
  const plain = clamp((251 - z + edge) / 52) * clamp((1010 - x + edge) / 75)
  const valley = clamp(1.65 - ((x - 424) / 97) ** 2 - ((z - 187) / 114) ** 2)
  if (n < Math.max(plain, valley)) return pick(meadow, patch)
  return pick(lawn, patch)
}

function columnBottomAt(x: number, z: number, relief: number): number {
  const { region, hills, shoals } = landscape()
  const i = z * width + x
  const r = region[i]
  if (isBulkhead(x, z)) return BASE_Y
  if (!dry(r)) {
    const wf = waterFloorAt(shoals[i], r === Region.Lake)
    return Math.max(BASE_Y, wf - 3)
  }
  const top = Math.round(hills[i] * relief)
  if (top <= 8) return BASE_Y
  let low = top
  for (let dz = -1; dz <= 1; dz++) {
    const nz = z + dz
    if (nz < 0 || nz >= depth) continue
    for (let dx = -1; dx <= 1; dx++) {
      const nx = x + dx
      if (nx < 0 || nx >= width) continue
      const ni = nz * width + nx
      const nr = region[ni]
      const nh = dry(nr) ? Math.round(hills[ni] * relief) : waterFloorAt(shoals[ni], nr === Region.Lake)
      if (nh < low) low = nh
    }
  }
  const cand = Math.max(BASE_Y, low - 10)
  return cand <= BASE_Y + PLINTH_H + 3 ? BASE_Y : cand
}

function columnSpans(x: number, z: number, params: Record<string, number>) {
  if (x < 0 || z < 0 || x >= width || z >= depth) return
  const { region, hills } = landscape()
  const i = z * width + x
  const r = region[i]
  if (r === Region.Gardens) return [[BASE_Y, BASE_Y + PLINTH_H - 1]] as const
  const relief = params.relief ?? 1
  const top = dry(r) ? Math.round(hills[i] * relief) : -1
  const bot = columnBottomAt(x, z, relief)
  return dioramaColumnSpans(bot, top, BASE_Y, PLINTH_H)
}

// 厚实沙盘地质体：全图 100% 封底深板岩基座 + 64×64 六面封闭岩芯分块 + 平原全实心直贯基底
const sample: Fill["apply"] = ({ local, params }) => {
  const x = Math.floor(local[0]),
    y = Math.floor(local[1]),
    z = Math.floor(local[2])
  if (x < 0 || z < 0 || x >= width || z >= depth || y < BASE_Y) return
  if (isDioramaFloor(y, BASE_Y, PLINTH_H)) {
    return y <= BASE_Y + 1 ? "plinth" : "trim"
  }
  const i = z * width + x
  const { region, hills, shoals } = landscape()
  const r = region[i]
  if (r === Region.Gardens) return

  const bulkhead = isBulkhead(x, z)
  if (!dry(r)) {
    if (y > -1) return
    const isLake = r === Region.Lake
    const n = hash(x, z, 2)
    const wf = waterFloorAt(shoals[i], isLake)
    const bot = bulkhead ? BASE_Y : Math.max(BASE_Y, wf - 3)
    if (y < bot) return
    if (y > wf) return waterOf(x, z, shoals[i] + (-1 - y) * 6, isLake, params.tide, n)
    if (y === wf) return shoals[i] < 18 ? pick(sand, 0.35 + 0.55 * n) : pick(reef, 0.25 + 0.65 * n)
    return sampleGeologicalStrata(x, y, z, wf, BASE_Y, cutPalette, 623)
  }

  const top = Math.round(hills[i] * params.relief)
  if (y > top) return
  if (y === top) return groundAt(i, x, z, top, params.tide)

  const low = columnBottomAt(x, z, params.relief)
  if (y < low) return
  return sampleGeologicalStrata(x, y, z, top, BASE_Y, cutPalette, 623)
}

const island: Fill["apply"] = ({ local: [u, y, v], terrain: c, params }) => {
  if (!c) return
  const x = Math.floor(u),
    z = Math.floor(v)
  if (y <= BASE_Y + 1) return "plinth"
  if (y === BASE_Y + 2) return "trim"
  if (c.water !== undefined) {
    if (y > c.ground) return waterOf(x, z, 12 * (c.water - c.ground), false, params.tide, hash(x, z, 2))
    if (y > c.ground - 1) return pick(sand, hash(x, z, 7))
  }
  if (y > c.ground - 1) return groundAt(z * width + x, x, z, 0, params.tide)
  return sampleGeologicalStrata(x, Math.floor(y), z, Math.floor(c.ground), BASE_Y, cutPalette, 623)
}

export const fills: Record<string, Fill> = {
  lagoon: { name: "游园岛湖床", preview: park[2], apply: island },
  seabed: { name: "浅滩与深海", preview: sea[22], columnSpans, apply: sample },
  hillside: { name: "山脊与林床", preview: ground[3], columnSpans, apply: sample },
  bank: { name: "滨岸与平地", preview: meadow[1], columnSpans, apply: sample },
}

interface Tile {
  id: string
  x: number
  z: number
  w: number
  d: number
  high: number
  fill: string
}

function level(h: number, relief: number) {
  return h < 0 ? -1 : Math.round(h * relief)
}

function divide() {
  const { region, hills, biome } = landscape()
  const tiles: Tile[] = []
  for (let z0 = 0; z0 < depth; z0 += TILE_STRIDE) {
    const d = Math.min(TILE_STRIDE, depth - z0)
    for (let x0 = 0; x0 < width; x0 += TILE_STRIDE) {
      const w = Math.min(TILE_STRIDE, width - x0)
      let high = -1,
        wood = 0,
        seaCount = 0
      for (let z = z0; z < z0 + d; z++)
        for (let x = x0; x < x0 + w; x++) {
          const i = z * width + x
          const r = region[i]
          const h = dry(r) ? hills[i] : -1
          if (h === -1) seaCount++
          if (biome[i]) wood++
          high = Math.max(high, h)
        }
      const id = "strata-" + x0 + "-" + z0 + "-" + w
      const fill = seaCount > (w * d) / 2 ? "seabed" : wood > (w * d) / 2 ? "hillside" : "bank"
      tiles.push({ id, x: x0, z: z0, w, d, high, fill })
    }
  }
  return tiles
}

let tiles: Tile[] | undefined
export function terrain(relief: number, tide: number): Part[] {
  tiles ??= divide()
  const parts: Part[] = tiles.map(({ id, x, z, w, d, high, fill }) => {
    const top = level(high, relief)
    return {
      id,
      kind: "box",
      center: [x + w / 2, (BASE_Y + top + 1) / 2, z + d / 2],
      size: [w, top - BASE_Y + 1, d],
      fill,
      params: { relief: high > 0 ? relief : 1, tide },
    }
  })
  parts.push({ ...lagoon("garden-bed", [0, 0], 1, "lagoon"), base: BASE_Y, params: { tide } })
  return parts
}
