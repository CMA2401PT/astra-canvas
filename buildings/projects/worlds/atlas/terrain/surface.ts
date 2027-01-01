import type { Fill, Material, Palette, Part } from "astra-canvas"
import { sampleGeologicalStrata, type GeologicalCutPalette } from "@/shared/lib/relief.ts"
import { depth, dry, Region, width } from "./coast.ts"
import { clamp, hash, landscape, noise } from "./topography.ts"
import { lagoon } from "./lagoon.ts"

export const BASE_Y = -10
const BORDER_W = 2
const SHALLOW_LIMIT = 36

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

function isBorder(x: number, z: number) {
  return x < BORDER_W || z < BORDER_W || x >= width - BORDER_W || z >= depth - BORDER_W
}

function waterFloorAt(shoalDist: number, isLake: boolean): number {
  if (isLake) {
    if (shoalDist >= 24) return -1
    return -1 - Math.min(3, 1 + Math.floor(shoalDist / 8))
  }
  if (shoalDist >= SHALLOW_LIMIT) return -1
  return -1 - Math.min(3, 1 + Math.floor(shoalDist / 12))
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

function solidMinNeighbor(x: number, z: number, relief: number): number {
  const { region, hills, shoals } = landscape()
  let low = Infinity
  for (let dz = -1; dz <= 1; dz++) {
    const nz = z + dz
    if (nz < 0 || nz >= depth) continue
    for (let dx = -1; dx <= 1; dx++) {
      const nx = x + dx
      if (nx < 0 || nx >= width) continue
      const ni = nz * width + nx
      const r = region[ni]
      if (dry(r)) {
        const h = Math.round(hills[ni] * relief)
        if (h < low) low = h
      } else {
        const wf = waterFloorAt(shoals[ni], r === Region.Lake)
        if (wf < low) low = wf
      }
    }
  }
  return low
}

// 密封沙盘地质剖面 + 近岸多格半透明浅滩水深 + 内部陡崖无缝封壳
const sample: Fill["apply"] = ({ local, params }) => {
  const x = Math.floor(local[0]),
    y = Math.floor(local[1]),
    z = Math.floor(local[2])
  if (x < 0 || z < 0 || x >= width || z >= depth) return
  const i = z * width + x
  const { region, hills, shoals } = landscape()
  const r = region[i]
  if (r === Region.Gardens) return

  const border = isBorder(x, z)
  if (!dry(r)) {
    if (y > -1) return
    const isLake = r === Region.Lake
    const n = hash(x, z, 2)
    if (border) {
      if (y < BASE_Y) return
      const cutBed = -6
      if (y > cutBed) return waterOf(x, z, shoals[i] + (-1 - y) * 8, isLake, params.tide, n)
      return sampleGeologicalStrata(x, y, z, cutBed, BASE_Y, cutPalette, 623)
    }
    const wf = waterFloorAt(shoals[i], isLake)
    if (y < wf) return
    if (y === wf && wf < -1) {
      return shoals[i] < 15 ? pick(sand, 0.35 + 0.55 * n) : pick(reef, 0.25 + 0.65 * n)
    }
    return waterOf(x, z, shoals[i] + (-1 - y) * 6, isLake, params.tide, n)
  }

  const top = Math.round(hills[i] * params.relief)
  if (y > top) return
  if (y === top) return groundAt(i, x, z, top, params.tide)

  const low = border ? BASE_Y : Math.max(BASE_Y, solidMinNeighbor(x, z, params.relief) - 1)
  if (y < low) return
  if (border) return sampleGeologicalStrata(x, y, z, top, BASE_Y, cutPalette, 623)
  return pick(granite, noise(x, z, 6, 33) * 0.5 + 0.47 * hash(x + y, z, 23))
}

const island: Fill["apply"] = ({ local: [u, y, v], terrain: c, params }) => {
  if (!c) return
  const x = Math.floor(u),
    z = Math.floor(v)
  if (c.water !== undefined) {
    if (y > c.ground) return waterOf(x, z, 12 * (c.water - c.ground), false, params.tide, hash(x, z, 2))
    if (y > c.ground - 1) return pick(sand, hash(x, z, 7))
  }
  if (y > c.ground - 1) return groundAt(z * width + x, x, z, 0, params.tide)
  return pick(granite, hash(x + Math.floor(y), z, 9))
}

export const fills = {
  lagoon: { name: "游园岛湖床", preview: park[2], apply: island },
  seabed: { name: "浅滩与深海", preview: sea[22], apply: sample },
  hillside: { name: "山脊与林床", preview: ground[3], apply: sample },
  bank: { name: "滨岸与平地", preview: meadow[1], apply: sample },
}

interface Tile {
  id: string
  x: number
  z: number
  w: number
  d: number
  low: number
  high: number
  border: boolean
  fill: string
}

function foot(hills: Float32Array, i: number) {
  return hills[i] === 0 ? 0 : Math.min(hills[i - 1], hills[i + 1], hills[i - width], hills[i + width])
}

function level(h: number, relief: number) {
  return h < 0 ? -1 : Math.round(h * relief)
}

function divide() {
  const { region, hills, biome, shoals } = landscape()
  const tiles: Tile[] = []
  function split(x0: number, z0: number, w: number, d: number) {
    let low = Infinity,
      high = -Infinity,
      wood = 0,
      seaCount = 0,
      border = false
    for (let z = z0; z < z0 + d; z++)
      for (let x = x0; x < x0 + w; x++) {
        const i = z * width + x
        const r = region[i]
        const h = dry(r) ? hills[i] : -1
        if (h === -1) {
          seaCount++
          low = Math.min(low, waterFloorAt(shoals[i], r === Region.Lake))
        } else {
          low = Math.min(low, h, foot(hills, i) - 1)
        }
        if (biome[i]) wood++
        if (isBorder(x, z)) border = true
        high = Math.max(high, h)
      }
    const drop = Math.round(high) - Math.round(low)
    if (w > 16 && d > 16 && (drop > 10 || (seaCount > 0 && seaCount < w * d && w > 32) || (border && w > 32))) {
      const a = Math.floor(w / 2),
        b = Math.floor(d / 2)
      split(x0, z0, a, b)
      split(x0 + a, z0, w - a, b)
      split(x0, z0 + b, a, d - b)
      split(x0 + a, z0 + b, w - a, d - b)
    } else {
      const id = "strata-" + x0 + "-" + z0 + "-" + w
      const fill = seaCount > (w * d) / 2 ? "seabed" : wood > (w * d) / 2 ? "hillside" : "bank"
      tiles.push({ id, x: x0, z: z0, w, d, low, high, border, fill })
    }
  }
  for (let z = 0; z < depth; z += 64)
    for (let x = 0; x < width; x += 64) split(x, z, Math.min(64, width - x), Math.min(64, depth - z))
  return tiles
}

let tiles: Tile[] | undefined
export function terrain(relief: number, tide: number): Part[] {
  tiles ??= divide()
  const parts: Part[] = tiles.map(({ id, x, z, w, d, low, high, border, fill }) => {
    const bottom = border ? BASE_Y : low < 0 ? Math.round(low) : Math.max(BASE_Y, level(low, relief) - 4)
    const top = level(high, relief)
    return {
      id,
      kind: "box",
      center: [x + w / 2, (bottom + top + 1) / 2, z + d / 2],
      size: [w, top - bottom + 1, d],
      fill,
      params: { relief: high > 0 ? relief : 1, tide: low < 0 ? tide : 1 },
    }
  })
  parts.push({ ...lagoon("garden-bed", [0, 0], 1, "lagoon"), params: { tide } })
  return parts
}
