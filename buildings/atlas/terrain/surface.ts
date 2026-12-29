import type { Fill, Material, Palette, Part } from "astra-canvas"
import { depth, dry, Region, width } from "./coast.ts"
import { clamp, hash, landscape, noise } from "./topography.ts"
import { lagoon } from "./lagoon.ts"

export const palette: Palette = {}
const ramp = (
  key: string,
  name: string,
  colors: string[],
  pattern: Material["pattern"] = "grain",
  texture = 0.36,
) => {
  return colors.map((c, i) => {
    const id = key + i
    palette[id] = { color: "#" + c, name: name + (i + 1), pattern, texture }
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
)
const lake = ramp(
  "lake",
  "山湖",
  ["65eaca", "33dabe", "14b59e", "0c8c7d", "0b6c61", "0a554f", "0b4843", "093e3b", "093735"],
  "water",
  0.18,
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
const waterOf = (x: number, z: number, d: number, isLake: boolean, tide: number, n: number) => {
  const ripple = (noise(x, z, 5, 51) - 0.5) * 0.8 + (noise(x, z, 19, 43) - 0.5) * 2
  const depth = (d / 3 + ripple + n - 0.5) / tide
  return isLake ? pick(lake, depth / 14) : pick(sea, depth / 28)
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

function foot(hills: Float32Array, i: number) {
  return hills[i] === 0 ? 0 : Math.min(hills[i - 1], hills[i + 1], hills[i - width], hills[i + width])
}

function level(h: number, relief: number) {
  return h < 0 ? -1 : Math.round(h * relief)
}

// 只留下最高格与相邻低处能看见的岩壁。每片地形的高差决定采样范围。
const sample: Fill["apply"] = ({ local, params }) => {
  const x = Math.floor(local[0]),
    y = Math.floor(local[1]),
    z = Math.floor(local[2])
  if (x < 0 || z < 0 || x >= width || z >= depth) return
  const i = z * width + x
  const { region, hills } = landscape()
  if (region[i] === Region.Gardens) return
  const top = dry(region[i]) ? Math.round(hills[i] * params.relief) : -1
  if (y > top) return
  if (y === top) return groundAt(i, x, z, top, params.tide)
  if (y > level(foot(hills, i), params.relief))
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
  rim: number
  fill: string
}
// 用默认起伏决定分片边界。之后更改山高只需缩放各片的高度范围，
// 保持部件 ID 和横向占地不变，避免已附着的手修丢失。
function divide() {
  const { region, hills, biome } = landscape()
  const tiles: Tile[] = []
  function split(x0: number, z0: number, w: number, d: number) {
    let low = Infinity,
      high = -Infinity,
      rim = Infinity,
      wood = 0,
      sea = 0
    for (let z = z0; z < z0 + d; z++)
      for (let x = x0; x < x0 + w; x++) {
        const i = z * width + x
        const h = dry(region[i]) ? hills[i] : -1
        if (h === -1) sea++
        if (biome[i]) wood++
        high = Math.max(high, h)
        low = Math.min(low, h)
        rim = Math.min(rim, foot(hills, i))
      }
    const drop = Math.round(high) - Math.min(Math.round(low), Math.round(rim) + 1)
    if (w > 16 && d > 16 && (drop > 9 || (sea > 0 && sea < w * d && w > 32))) {
      const a = Math.floor(w / 2),
        b = Math.floor(d / 2)
      split(x0, z0, a, b)
      split(x0 + a, z0, w - a, b)
      split(x0, z0 + b, a, d - b)
      split(x0 + a, z0 + b, w - a, d - b)
    } else {
      const id = "strata-" + x0 + "-" + z0 + "-" + w
      const fill = sea > (w * d) / 2 ? "seabed" : wood > (w * d) / 2 ? "hillside" : "bank"
      tiles.push({ id, x: x0, z: z0, w, d, low, high, rim, fill })
    }
  }
  for (let z = 0; z < depth; z += 64)
    for (let x = 0; x < width; x += 64) split(x, z, Math.min(64, width - x), Math.min(64, depth - z))
  return tiles
}

let tiles: Tile[] | undefined
export function terrain(relief: number, tide: number): Part[] {
  tiles ??= divide()
  const parts: Part[] = tiles.map(({ id, x, z, w, d, low, high, rim, fill }) => {
    const bottom = Math.min(level(low, relief), level(rim, relief) + 1)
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
