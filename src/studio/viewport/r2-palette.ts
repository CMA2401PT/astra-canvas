import { AIR, blockHash, type Catalog, type Model, type TextureInfo, type TextureSet } from "neomega-r2-core"
import type { Material, Palette } from "../../scene/types.ts"
import { patterns, pixel, strength } from "./patterns.ts"

const SIDE = 16
const LEVELS = 5 // 16, 8, 4, 2, 1
const ATLAS_SIZE = 16

const srgbToLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
const linearToSrgb = (c: number) =>
  c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(Math.max(0, c), 1 / 2.4) - 0.055

function parseHexColor(hex: string): [number, number, number] {
  const s = hex.startsWith("#") ? hex.slice(1) : hex
  if (s.length === 3) {
    return [
      parseInt(s[0] + s[0], 16) / 255,
      parseInt(s[1] + s[1], 16) / 255,
      parseInt(s[2] + s[2], 16) / 255,
    ]
  }
  if (s.length >= 6) {
    return [
      parseInt(s.slice(0, 2), 16) / 255,
      parseInt(s.slice(2, 4), 16) / 255,
      parseInt(s.slice(4, 6), 16) / 255,
    ]
  }
  return [0.7, 0.72, 0.75]
}

function packSnorm2x16(x: number, y: number): number {
  const a = Math.max(-32767, Math.min(32767, Math.round(x * 32767))) & 0xffff
  const b = Math.max(-32767, Math.min(32767, Math.round(y * 32767))) & 0xffff
  return ((b << 16) | a) >>> 0
}

function encodeOctahedralNormal(nx: number, ny: number, nz: number): number {
  const inv = 1 / (Math.abs(nx) + Math.abs(ny) + Math.abs(nz) || 1)
  let x = nx * inv
  let y = ny * inv
  if (nz < 0) {
    const ox = x
    const oy = y
    x = (1 - Math.abs(oy)) * (ox >= 0 ? 1 : -1)
    y = (1 - Math.abs(ox)) * (oy >= 0 ? 1 : -1)
  }
  return packSnorm2x16(x, y)
}

const f32Scratch = new Float32Array(1)
const u32Scratch = new Uint32Array(f32Scratch.buffer)
function floatBitsToUint(v: number): number {
  f32Scratch[0] = v
  return u32Scratch[0]
}

function specularBytes(m: Material): [number, number, number, number] {
  const glow = m.glow ?? 0
  const emission = glow > 0 ? Math.max(1, Math.min(254, Math.round(glow * 254))) : 255
  if (m.pattern === "water") return [235, 10, 0, emission]
  if (m.pattern === "metal") return [175, 235, 0, emission]
  if (m.pattern === "glass") return [200, 16, 0, emission]
  if (m.pattern === "tile") return [110, 10, 0, emission]
  return [20, 0, 0, emission]
}

interface SurfaceLayerSpec {
  pattern: (typeof patterns)[number]
  amount: number
  specular: [number, number, number, number]
}

function buildSurfaceMipmaps(layers: SurfaceLayerSpec[]) {
  const count = Math.max(1, layers.length)
  let totalPixels = 0
  for (let mip = 0; mip < LEVELS; mip++) {
    const side = SIDE >> mip
    totalPixels += side * side * count
  }
  const color = new Uint8Array(totalPixels * 4)
  const normals = new Uint8Array(totalPixels * 4)
  const specular = new Uint8Array(totalPixels * 4)

  // Mip 0
  const baseFloats = new Float32Array(count * SIDE * SIDE)
  for (let l = 0; l < count; l++) {
    const spec = layers[l] ?? { pattern: "grain" as const, amount: 0, specular: [20, 0, 0, 255] }
    const [sr, sg, sb, sa] = spec.specular
    const layerBase = l * SIDE * SIDE
    for (let y = 0; y < SIDE; y++) {
      for (let x = 0; x < SIDE; x++) {
        const linearV = pixel(spec.pattern, x, y, spec.amount) / 255
        baseFloats[layerBase + y * SIDE + x] = linearV
        const srgbByte = Math.max(0, Math.min(255, Math.round(linearToSrgb(linearV) * 255)))
        const idx = (layerBase + y * SIDE + x) * 4
        color[idx] = srgbByte
        color[idx + 1] = srgbByte
        color[idx + 2] = srgbByte
        color[idx + 3] = 255
        normals[idx] = 128
        normals[idx + 1] = 128
        normals[idx + 2] = 255
        normals[idx + 3] = 255
        specular[idx] = sr
        specular[idx + 1] = sg
        specular[idx + 2] = sb
        specular[idx + 3] = sa
      }
    }
  }

  // Downsample mips 1..LEVELS-1 (mip-major order matching MATERIAL_FORMAT.md)
  let prev = baseFloats
  let prevSide = SIDE
  let byteOffset = count * SIDE * SIDE * 4
  for (let mip = 1; mip < LEVELS; mip++) {
    const side = SIDE >> mip
    const next = new Float32Array(count * side * side)
    for (let l = 0; l < count; l++) {
      const spec = layers[l] ?? { pattern: "grain" as const, amount: 0, specular: [20, 0, 0, 255] }
      const [sr, sg, sb, sa] = spec.specular
      const prevBase = l * prevSide * prevSide
      const nextBase = l * side * side
      for (let y = 0; y < side; y++) {
        for (let x = 0; x < side; x++) {
          const px = x * 2
          const py = y * 2
          const avg =
            0.25 *
            (prev[prevBase + py * prevSide + px] +
              prev[prevBase + py * prevSide + px + 1] +
              prev[prevBase + (py + 1) * prevSide + px] +
              prev[prevBase + (py + 1) * prevSide + px + 1])
          next[nextBase + y * side + x] = avg
          const srgbByte = Math.max(0, Math.min(255, Math.round(linearToSrgb(avg) * 255)))
          color[byteOffset] = srgbByte
          color[byteOffset + 1] = srgbByte
          color[byteOffset + 2] = srgbByte
          color[byteOffset + 3] = 255
          normals[byteOffset] = 128
          normals[byteOffset + 1] = 128
          normals[byteOffset + 2] = 255
          normals[byteOffset + 3] = 255
          specular[byteOffset] = sr
          specular[byteOffset + 1] = sg
          specular[byteOffset + 2] = sb
          specular[byteOffset + 3] = sa
          byteOffset += 4
        }
      }
    }
    prev = next
    prevSide = side
  }
  return { color, normals, specular, layers: count }
}

function buildQuadAtlas() {
  const n = ATLAS_SIZE * ATLAS_SIZE * 4
  const color = new Uint8Array(n)
  const normals = new Uint8Array(n)
  const specular = new Uint8Array(n)
  for (let i = 0; i < n; i += 4) {
    color[i] = 255
    color[i + 1] = 255
    color[i + 2] = 255
    color[i + 3] = 255
    normals[i] = 128
    normals[i + 1] = 128
    normals[i + 2] = 255
    normals[i + 3] = 255
    specular[i] = 20
    specular[i + 1] = 0
    specular[i + 2] = 0
    specular[i + 3] = 255
  }
  return { color, normals, specular }
}

class QuadBuilder {
  readonly refs: number[] = []
  readonly records: number[] = []

  addBox(
    x0: number,
    y0: number,
    z0: number,
    x1: number,
    y1: number,
    z1: number,
    linearRgb: [number, number, number],
    opacity: number,
    unlit: boolean,
  ) {
    const dx = Math.max(1e-5, x1 - x0)
    const dy = Math.max(1e-5, y1 - y0)
    const dz = Math.max(1e-5, z1 - z0)
    const mode = opacity < 1 ? 2 : 0
    const flags = unlit ? 2 : 0
    const faces: Array<{
      n: [number, number, number]
      d: number
      u: [number, number, number, number]
      v: [number, number, number, number]
    }> = [
      // -X
      { n: [-1, 0, 0], d: -x0, u: [0, 0, 1 / dz, -z0 / dz], v: [0, 1 / dy, 0, -y0 / dy] },
      // +X
      { n: [1, 0, 0], d: x1, u: [0, 0, -1 / dz, z1 / dz], v: [0, 1 / dy, 0, -y0 / dy] },
      // -Y
      { n: [0, -1, 0], d: -y0, u: [1 / dx, 0, 0, -x0 / dx], v: [0, 0, 1 / dz, -z0 / dz] },
      // +Y
      { n: [0, 1, 0], d: y1, u: [1 / dx, 0, 0, -x0 / dx], v: [0, 0, -1 / dz, z1 / dz] },
      // -Z
      { n: [0, 0, -1], d: -z0, u: [-1 / dx, 0, 0, x1 / dx], v: [0, 1 / dy, 0, -y0 / dy] },
      // +Z
      { n: [0, 0, 1], d: z1, u: [1 / dx, 0, 0, -x0 / dx], v: [0, 1 / dy, 0, -y0 / dy] },
    ]
    for (const f of faces) {
      const recordId = this.records.length / 28
      this.refs.push(encodeOctahedralNormal(f.n[0], f.n[1], f.n[2]), floatBitsToUint(f.d), recordId, 0)
      this.records.push(
        f.u[0], f.u[1], f.u[2], f.u[3],
        f.v[0], f.v[1], f.v[2], f.v[3],
        0, 0, 1, 0,
        0, 1, mode, flags,
        0, 0, 1, 1,
        linearRgb[0], linearRgb[1], linearRgb[2], opacity,
        f.n[0], f.n[1], f.n[2], 0,
      )
    }
  }
}

export interface CompiledPalette {
  textureSet: TextureSet
  /** Swatch index -> primary u32 block hash. */
  hashes: Uint32Array
  /** Swatch index -> 16-entry u32 hash table indexed by fence mask (bit0=+X, bit1=+Z, bit2=-X, bit3=-Z). */
  fenceHashes: Map<number, Uint32Array>
  /** Swatch index -> true if opaque full cube (fence connections & culling). */
  solid: Uint8Array
}

export function isSolidSwatch(m?: Material): boolean {
  return !!m && (!m.shape || m.shape === "cube") && (m.opacity ?? 1) >= 1
}

const STEM_LINEAR: [number, number, number] = [srgbToLinear(0x47 / 255), srgbToLinear(0x73 / 255), srgbToLinear(0x33 / 255)]
const LEAF_LINEAR: [number, number, number] = [srgbToLinear(0x8e / 255), srgbToLinear(0xb3 / 255), srgbToLinear(0x42 / 255)]
const POLLEN_LINEAR: [number, number, number] = [srgbToLinear(0xff / 255), srgbToLinear(0xcb / 255), srgbToLinear(0x52 / 255)]

/**
 * 把 Astra 调色板编译为 r2-core 标准 TextureSet + 哈希映射表。
 * 所有自定义色块、纹样、半透明水/玻璃、自发光与特殊形状（slab / fence / flower）均走同一套标准二进制协议。
 */
export function compilePaletteTextureSet(palette: Palette, keys: string[]): CompiledPalette {
  const models: Model[] = [{ kind: 0, offset: 0, count: 0, group: 0 }]
  const fast: number[] = []
  const quads = new QuadBuilder()
  const surfaceSpecs: SurfaceLayerSpec[] = []
  const surfaceIndex = new Map<string, number>()

  function getSurfaceLayer(m: Material): number {
    const pattern = m.pattern ?? "grain"
    const amount = Math.round(strength(m) * 7) / 7
    const spec = specularBytes(m)
    const key = pattern + ":" + amount.toFixed(4) + ":" + spec.join(",")
    const existing = surfaceIndex.get(key)
    if (existing !== undefined) return existing
    const idx = surfaceSpecs.length
    surfaceSpecs.push({ pattern, amount, specular: spec })
    surfaceIndex.set(key, idx)
    return idx
  }

  const hashes = new Uint32Array(keys.length)
  const solid = new Uint8Array(keys.length)
  const fenceHashes = new Map<number, Uint32Array>()
  const statePairs: Array<[number, number]> = [[AIR, 0]]

  // Group 1 reserved for translucent water so r2-core water ripples + sameMedium culling activate cleanly.
  const WATER_GROUP = 1
  let nextGroup = 2
  const groupByMaterial = new Map<Material, number>()
  let waterModel = 0

  for (let i = 0; i < keys.length; i++) {
    const m: Material = palette[keys[i]] ?? { name: keys[i], color: "#aeb9c3" }
    const srgb = parseHexColor(m.color)
    const linearRgb: [number, number, number] = [srgbToLinear(srgb[0]), srgbToLinear(srgb[1]), srgbToLinear(srgb[2])]
    const opacity = m.opacity ?? 1
    const unlit = (m.glow ?? 0) >= 0.85
    const shape = m.shape ?? "cube"

    if (shape === "slab") {
      const refStart = quads.refs.length / 4
      quads.addBox(0, 0, 0, 1, 0.5, 1, linearRgb, opacity, unlit)
      const count = quads.refs.length / 4 - refStart
      const modelId = models.length
      models.push({ kind: 2, offset: refStart, count, group: 0 })
      const hash = blockHash("astra:m" + i)
      hashes[i] = hash
      statePairs.push([hash, modelId])
      continue
    }

    if (shape === "flower") {
      const refStart = quads.refs.length / 4
      const cx = 0.5,
        cz = 0.5,
        h = 0.68
      quads.addBox(cx - 0.045, 0, cz - 0.045, cx + 0.045, h, cz + 0.045, STEM_LINEAR, 1, false)
      quads.addBox(cx - 0.23, 0.2, cz - 0.06, cx + 0.02, 0.32, cz + 0.06, LEAF_LINEAR, 1, false)
      quads.addBox(cx - 0.03, 0.28, cz - 0.06, cx + 0.2, 0.4, cz + 0.06, LEAF_LINEAR, 1, false)
      quads.addBox(cx - 0.27, h - 0.03, cz - 0.13, cx + 0.27, h + 0.15, cz + 0.13, linearRgb, 1, unlit)
      quads.addBox(cx - 0.13, h - 0.02, cz - 0.27, cx + 0.13, h + 0.14, cz + 0.27, linearRgb, 1, unlit)
      quads.addBox(cx - 0.08, h + 0.15, cz - 0.08, cx + 0.08, h + 0.21, cz + 0.08, POLLEN_LINEAR, 1, false)
      const count = quads.refs.length / 4 - refStart
      const modelId = models.length
      models.push({ kind: 2, offset: refStart, count, group: 0 })
      const hash = blockHash("astra:m" + i)
      hashes[i] = hash
      statePairs.push([hash, modelId])
      continue
    }

    if (shape === "fence") {
      const masks = new Uint32Array(16)
      for (let mask = 0; mask < 16; mask++) {
        const refStart = quads.refs.length / 4
        quads.addBox(0.37, 0, 0.37, 0.63, 1, 0.63, linearRgb, opacity, unlit)
        // bit0 = +X, bit1 = +Z, bit2 = -X, bit3 = -Z
        const dirs: Array<[number, number]> = [
          [1, 0],
          [0, 1],
          [-1, 0],
          [0, -1],
        ]
        for (let b = 0; b < 4; b++) {
          if (!((mask >> b) & 1)) continue
          const [dx, dz] = dirs[b]
          const cx = 0.5 + 0.25 * dx
          const cz = 0.5 + 0.25 * dz
          const w = dx ? 0.25 : 0.07
          const d = dz ? 0.25 : 0.07
          quads.addBox(cx - w, 0.28, cz - d, cx + w, 0.42, cz + d, linearRgb, opacity, unlit)
          quads.addBox(cx - w, 0.72, cz - d, cx + w, 0.86, cz + d, linearRgb, opacity, unlit)
        }
        const count = quads.refs.length / 4 - refStart
        const modelId = models.length
        models.push({ kind: 2, offset: refStart, count, group: 0 })
        const hash = blockHash("astra:m" + i + "_f" + mask)
        masks[mask] = hash
        statePairs.push([hash, modelId])
      }
      hashes[i] = masks[0]
      fenceHashes.set(i, masks)
      continue
    }

    // Standard full cube (kind = 1)
    if (opacity >= 1) solid[i] = 1
    const layer = getSurfaceLayer(m)
    const fastVec4Offset = fast.length / 4
    const isBlend = opacity < 1
    const flags = (isBlend ? 1 : 0) | (unlit ? 2 : 0)
    let group = 0
    if (isBlend) {
      if (m.pattern === "water") {
        group = WATER_GROUP
      } else {
        let g = groupByMaterial.get(m)
        if (g === undefined) {
          g = nextGroup++
          groupByMaterial.set(m, g)
        }
        group = g
      }
    }
    const modelId = models.length
    if (group === WATER_GROUP && waterModel === 0) waterModel = modelId
    models.push({ kind: 1, offset: fastVec4Offset, count: 6, group })
    for (let face = 0; face < 6; face++) {
      fast.push(
        0, 0, 1, 0,
        0, 1, layer, flags,
        linearRgb[0], linearRgb[1], linearRgb[2], opacity,
        srgb[0], srgb[1], srgb[2], opacity,
      )
    }
    const hash = blockHash("astra:m" + i)
    hashes[i] = hash
    statePairs.push([hash, modelId])
  }

  // Ensure non-empty tables (WebGPU textures/tables require >= 1 entry, and ray.glsl:1123 reads model(uWater).y + 15)
  if (fast.length === 0) {
    for (let face = 0; face < 6; face++) {
      fast.push(0, 0, 1, 0, 0, 1, 0, 0, 0.5, 0.5, 0.5, 1, 0.73, 0.73, 0.73, 1)
    }
  }
  if (quads.refs.length === 0) {
    quads.refs.push(0, 0, 0, 0)
    for (let i = 0; i < 28; i++) quads.records.push(0)
  }

  // Build headers.bin (4 u32 per model)
  const headers = new Uint32Array(models.length * 4)
  for (let i = 0; i < models.length; i++) {
    const mod = models[i]
    headers[i * 4] = mod.kind
    headers[i * 4 + 1] = mod.offset
    headers[i * 4 + 2] = mod.count
    headers[i * 4 + 3] = mod.group
  }

  // Sort states.bin ascending by unsigned 32-bit hash for binary search in r2-core
  statePairs.sort((a, b) => a[0] - b[0])
  const states = new Uint32Array(statePairs.length * 2)
  for (let i = 0; i < statePairs.length; i++) {
    states[i * 2] = statePairs[i][0]
    states[i * 2 + 1] = statePairs[i][1]
  }

  const surfaces = buildSurfaceMipmaps(surfaceSpecs)
  const atlas = buildQuadAtlas()
  const info: TextureInfo = {
    side: SIDE,
    levels: LEVELS,
    layers: surfaces.layers,
    atlasWidth: ATLAS_SIZE,
    atlasHeight: ATLAS_SIZE,
  }
  const catalog: Catalog = {
    models,
    water: waterModel,
    statistics: { models: models.length, states: statePairs.length },
    unsupported: [],
  }

  const files = new Map<string, ArrayBuffer>([
    ["headers.bin", headers.buffer],
    ["fast.bin", new Float32Array(fast).buffer],
    ["quad-references.bin", new Uint32Array(quads.refs).buffer],
    ["quad-records.bin", new Float32Array(quads.records).buffer],
    ["surface-layers.bin", surfaces.color.buffer],
    ["surface-normals.bin", surfaces.normals.buffer],
    ["surface-specular.bin", surfaces.specular.buffer],
    ["atlas-color.bin", atlas.color.buffer],
    ["atlas-normals.bin", atlas.normals.buffer],
    ["atlas-specular.bin", atlas.specular.buffer],
  ])

  return {
    textureSet: { info, files, catalog, states },
    hashes,
    fenceHashes,
    solid,
  }
}

/** 从 JavaBundle 的原始 assets/* 构造 r2-core TextureSet，零二次转码。 */
export function javaAssetsToTextureSet(assets: Record<string, Uint8Array>): TextureSet {
  const decoder = new TextDecoder()
  const toBuffer = (name: string): ArrayBuffer => {
    const bytes = assets[name]
    if (!bytes) throw Error("Java 材质包缺少 " + name)
    return bytes.byteOffset === 0 && bytes.byteLength === bytes.buffer.byteLength
      ? (bytes.buffer as ArrayBuffer)
      : bytes.slice().buffer
  }
  const info = JSON.parse(decoder.decode(assets["textures-info.json"])) as TextureInfo
  const catalog = JSON.parse(decoder.decode(assets["catalog.json"])) as Catalog
  const statesBuf = toBuffer("states.bin")
  const states = new Uint32Array(statesBuf)
  const files = new Map<string, ArrayBuffer>()
  for (const name of [
    "headers.bin",
    "fast.bin",
    "quad-references.bin",
    "quad-records.bin",
    "surface-layers.bin",
    "surface-normals.bin",
    "surface-specular.bin",
    "atlas-color.bin",
    "atlas-normals.bin",
    "atlas-specular.bin",
  ]) {
    files.set(name, toBuffer(name))
  }
  return { info, files, catalog, states }
}
