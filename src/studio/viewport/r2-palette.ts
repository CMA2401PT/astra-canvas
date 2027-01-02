import { AIR, blockHash, type Catalog, type Model, type TextureInfo, type TextureSet } from "neomega-r2-core"
import type * as T from "three"
import type { Material, Palette, Project } from "../../scene/types.ts"
import { SECTION_MASK, SECTION_SHIFT, SECTION_VOL, tileMaterialAt, type SectionTile } from "../../voxel/section.ts"
import { noise, patterns, pixel, strength } from "./patterns.ts"
import type { R2SceneSource } from "./r2-source.ts"

const SIDE = 16
const LEVELS = 5 // 16, 8, 4, 2, 1
export const PALETTE_VARIANTS = 5

export function paletteVariantIndex(x: number, y: number, z: number): number {
  return Math.min(PALETTE_VARIANTS - 1, Math.floor(noise(x, y, z) * PALETTE_VARIANTS))
}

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

function nextPow2(n: number): number {
  let p = 16
  while (p < n) p <<= 1
  return p
}

interface QuadAtlasLayout {
  color: Uint8Array<ArrayBuffer>
  normals: Uint8Array<ArrayBuffer>
  specular: Uint8Array<ArrayBuffer>
  width: number
  height: number
  regionOf(tileIndex: number): [number, number, number, number]
}

/**
 * 构建 2 的幂次尺寸四边形图集：
 * 槽位 0 为纯白基础块（花茎/花叶等无纹样部件），槽位 1..N 对应各表面纹样层（供半砖/栏杆保留砖缝、木纹、高光与自发光）。
 */
function buildQuadAtlas(layers: SurfaceLayerSpec[]): QuadAtlasLayout {
  const totalTiles = 1 + layers.length
  const cols = Math.max(1, nextPow2(Math.ceil(Math.sqrt(totalTiles)) * SIDE) / SIDE)
  const rows = Math.max(1, nextPow2(Math.ceil(totalTiles / cols) * SIDE) / SIDE)
  const width = cols * SIDE
  const height = rows * SIDE
  const n = width * height * 4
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
  for (let l = 0; l < layers.length; l++) {
    const tileIdx = l + 1
    const tx = (tileIdx % cols) * SIDE
    const ty = Math.floor(tileIdx / cols) * SIDE
    const spec = layers[l]
    const [sr, sg, sb, sa] = spec.specular
    for (let y = 0; y < SIDE; y++) {
      for (let x = 0; x < SIDE; x++) {
        const linearV = pixel(spec.pattern, x, y, spec.amount) / 255
        const srgbByte = Math.max(0, Math.min(255, Math.round(linearToSrgb(linearV) * 255)))
        const dst = ((ty + y) * width + (tx + x)) * 4
        color[dst] = srgbByte
        color[dst + 1] = srgbByte
        color[dst + 2] = srgbByte
        color[dst + 3] = 255
        specular[dst] = sr
        specular[dst + 1] = sg
        specular[dst + 2] = sb
        specular[dst + 3] = sa
      }
    }
  }
  return {
    color,
    normals,
    specular,
    width,
    height,
    regionOf(tileIndex: number): [number, number, number, number] {
      const col = tileIndex % cols
      const row = Math.floor(tileIndex / cols)
      return [(col * SIDE) / width, (row * SIDE) / height, SIDE / width, SIDE / height]
    },
  }
}

interface PendingQuadRecord {
  u: [number, number, number, number]
  v: [number, number, number, number]
  uv0: [number, number]
  du: [number, number]
  dv: [number, number]
  mode: number
  flags: number
  tileIndex: number
  linearRgb: [number, number, number]
  opacity: number
  n: [number, number, number]
}

class QuadBuilder {
  readonly refs: number[] = []
  private readonly pending: PendingQuadRecord[] = []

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
    tileIndex = 0,
  ) {
    const dx = Math.max(1e-5, x1 - x0)
    const dy = Math.max(1e-5, y1 - y0)
    const dz = Math.max(1e-5, z1 - z0)
    const mode = opacity < 1 ? 2 : 0
    const flags = unlit ? 2 : 0
    // 半砖与栏杆在有纹样瓦片上按真实世界跨度与半纹素内缩映射，与完整立方体 16px 尺度对齐
    const inset = tileIndex > 0 ? 0.5 / SIDE : 0
    const spanScale = tileIndex > 0 ? (SIDE - 1) / SIDE : 1
    const uvBox = (a0: number, span: number): [number, number] => [
      inset + clamp01(a0) * spanScale,
      Math.max(1e-4, Math.min(1 - clamp01(a0), span) * spanScale),
    ]
    const [uzNeg0, uzNegS] = uvBox(z0, dz)
    const [uzPos0, uzPosS] = uvBox(1 - z1, dz)
    const [uxPos0, uxPosS] = uvBox(x0, dx)
    const [uxNeg0, uxNegS] = uvBox(1 - x1, dx)
    const [vy0, vyS] = uvBox(y0, dy)
    const [vzNeg0, vzNegS] = uvBox(z0, dz)
    const [vzPos0, vzPosS] = uvBox(1 - z1, dz)
    const faces: Array<{
      n: [number, number, number]
      d: number
      u: [number, number, number, number]
      v: [number, number, number, number]
      uv0: [number, number]
      du: [number, number]
      dv: [number, number]
    }> = [
      // -X
      { n: [-1, 0, 0], d: -x0, u: [0, 0, 1 / dz, -z0 / dz], v: [0, 1 / dy, 0, -y0 / dy], uv0: [uzNeg0, vy0], du: [uzNegS, 0], dv: [0, vyS] },
      // +X
      { n: [1, 0, 0], d: x1, u: [0, 0, -1 / dz, z1 / dz], v: [0, 1 / dy, 0, -y0 / dy], uv0: [uzPos0, vy0], du: [uzPosS, 0], dv: [0, vyS] },
      // -Y
      { n: [0, -1, 0], d: -y0, u: [1 / dx, 0, 0, -x0 / dx], v: [0, 0, 1 / dz, -z0 / dz], uv0: [uxPos0, vzNeg0], du: [uxPosS, 0], dv: [0, vzNegS] },
      // +Y
      { n: [0, 1, 0], d: y1, u: [1 / dx, 0, 0, -x0 / dx], v: [0, 0, -1 / dz, z1 / dz], uv0: [uxPos0, vzPos0], du: [uxPosS, 0], dv: [0, vzPosS] },
      // -Z
      { n: [0, 0, -1], d: -z0, u: [-1 / dx, 0, 0, x1 / dx], v: [0, 1 / dy, 0, -y0 / dy], uv0: [uxNeg0, vy0], du: [uxNegS, 0], dv: [0, vyS] },
      // +Z
      { n: [0, 0, 1], d: z1, u: [1 / dx, 0, 0, -x0 / dx], v: [0, 1 / dy, 0, -y0 / dy], uv0: [uxPos0, vy0], du: [uxPosS, 0], dv: [0, vyS] },
    ]
    for (const f of faces) {
      const recordId = this.pending.length
      this.refs.push(encodeOctahedralNormal(f.n[0], f.n[1], f.n[2]), floatBitsToUint(f.d), recordId, 0)
      this.pending.push({
        u: f.u,
        v: f.v,
        uv0: f.uv0,
        du: f.du,
        dv: f.dv,
        mode,
        flags,
        tileIndex,
        linearRgb,
        opacity,
        n: f.n,
      })
    }
  }

  emitRecords(atlas: QuadAtlasLayout): number[] {
    if (this.pending.length === 0) {
      const empty: number[] = []
      for (let i = 0; i < 28; i++) empty.push(0)
      return empty
    }
    const out: number[] = []
    for (const rec of this.pending) {
      const reg = atlas.regionOf(rec.tileIndex)
      out.push(
        rec.u[0], rec.u[1], rec.u[2], rec.u[3],
        rec.v[0], rec.v[1], rec.v[2], rec.v[3],
        rec.uv0[0], rec.uv0[1], rec.du[0], rec.du[1],
        rec.dv[0], rec.dv[1], rec.mode, rec.flags,
        reg[0], reg[1], reg[2], reg[3],
        rec.linearRgb[0], rec.linearRgb[1], rec.linearRgb[2], rec.opacity,
        rec.n[0], rec.n[1], rec.n[2], 0,
      )
    }
    return out
  }
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v))
}

export interface CompiledPalette {
  textureSet: TextureSet
  /** Swatch index -> primary u32 block hash (median variant). */
  hashes: Uint32Array
  /** Swatch index * PALETTE_VARIANTS + variant -> per-voxel brightness/jitter u32 block hash. */
  variantHashes: Uint32Array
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

interface SwatchCompileCtx {
  models: Model[]
  fast: number[]
  quads: QuadBuilder
  hashes: Uint32Array
  variantHashes: Uint32Array
  fenceHashes: Map<number, Uint32Array>
  solid: Uint8Array
  statePairs: Array<[number, number]>
  groupByMaterial: Map<Material, number>
  getSurfaceLayer(m: Material): number
  allocGroup(): number
  markWaterModel(id: number): void
}

const WATER_GROUP = 1
const UV_INSET = 0.5 / SIDE
const UV_SPAN = (SIDE - 1) / SIDE

function scaleLinearRgb(rgb: [number, number, number], k: number): [number, number, number] {
  return [rgb[0] * k, rgb[1] * k, rgb[2] * k]
}

function recordSwatchHash(
  ctx: SwatchCompileCtx,
  i: number,
  v: number,
  midIdx: number,
  useVariants: boolean,
  modelId: number,
) {
  const hash = blockHash(v === midIdx ? "astra:m" + i : "astra:m" + i + "_v" + v)
  ctx.statePairs.push([hash, modelId])
  if (useVariants) {
    ctx.variantHashes[i * PALETTE_VARIANTS + v] = hash
    if (v === midIdx) ctx.hashes[i] = hash
  } else {
    ctx.hashes[i] = hash
    ctx.variantHashes.fill(hash, i * PALETTE_VARIANTS, (i + 1) * PALETTE_VARIANTS)
  }
}

function compileSlabSwatch(
  ctx: SwatchCompileCtx,
  i: number,
  m: Material,
  baseLinear: [number, number, number],
  amount: number,
  opacity: number,
  unlit: boolean,
) {
  const layer = ctx.getSurfaceLayer(m)
  const tileIndex = amount > 0 ? layer + 1 : 0
  const useVariants = amount > 0 && opacity >= 1
  const countVariants = useVariants ? PALETTE_VARIANTS : 1
  const midIdx = useVariants ? 2 : 0
  for (let v = 0; v < countVariants; v++) {
    const jitter = useVariants ? (v + 0.5) / PALETTE_VARIANTS - 0.5 : 0
    const vLinear = scaleLinearRgb(baseLinear, 1 + amount * (0.2 + 0.34 * jitter))
    const refStart = ctx.quads.refs.length / 4
    ctx.quads.addBox(0, 0, 0, 1, 0.5, 1, vLinear, opacity, unlit, tileIndex)
    const modelId = ctx.models.length
    ctx.models.push({ kind: 2, offset: refStart, count: ctx.quads.refs.length / 4 - refStart, group: 0 })
    recordSwatchHash(ctx, i, v, midIdx, useVariants, modelId)
  }
}

function compileFlowerSwatch(
  ctx: SwatchCompileCtx,
  i: number,
  baseLinear: [number, number, number],
  amount: number,
  unlit: boolean,
) {
  for (let v = 0; v < PALETTE_VARIANTS; v++) {
    const jitter = (v + 0.5) / PALETTE_VARIANTS - 0.5
    const vLinear = scaleLinearRgb(baseLinear, 1 + amount * (0.2 + 0.34 * jitter))
    const cx = v === 2 ? 0.5 : 0.38 + 0.24 * noise(v + 1, i + 3, 7)
    const cz = v === 2 ? 0.5 : 0.38 + 0.24 * noise(i + 5, v + 2, 11)
    const h = v === 2 ? 0.68 : 0.58 + 0.2 * noise(v + 9, 13, i + 1)
    const refStart = ctx.quads.refs.length / 4
    ctx.quads.addBox(cx - 0.045, 0, cz - 0.045, cx + 0.045, h, cz + 0.045, STEM_LINEAR, 1, false, 0)
    ctx.quads.addBox(cx - 0.23, 0.2, cz - 0.06, cx + 0.02, 0.32, cz + 0.06, LEAF_LINEAR, 1, false, 0)
    ctx.quads.addBox(cx - 0.03, 0.28, cz - 0.06, cx + 0.2, 0.4, cz + 0.06, LEAF_LINEAR, 1, false, 0)
    ctx.quads.addBox(cx - 0.27, h - 0.03, cz - 0.13, cx + 0.27, h + 0.15, cz + 0.13, vLinear, 1, unlit, 0)
    ctx.quads.addBox(cx - 0.13, h - 0.02, cz - 0.27, cx + 0.13, h + 0.14, cz + 0.27, vLinear, 1, unlit, 0)
    ctx.quads.addBox(cx - 0.08, h + 0.15, cz - 0.08, cx + 0.08, h + 0.21, cz + 0.08, POLLEN_LINEAR, 1, false, 0)
    const modelId = ctx.models.length
    ctx.models.push({ kind: 2, offset: refStart, count: ctx.quads.refs.length / 4 - refStart, group: 0 })
    recordSwatchHash(ctx, i, v, 2, true, modelId)
  }
}

function compileFenceSwatch(
  ctx: SwatchCompileCtx,
  i: number,
  m: Material,
  baseLinear: [number, number, number],
  amount: number,
  opacity: number,
  unlit: boolean,
) {
  const layer = ctx.getSurfaceLayer(m)
  const tileIndex = amount > 0 ? layer + 1 : 0
  const fLinear = scaleLinearRgb(baseLinear, 1 + amount * 0.2)
  const masks = new Uint32Array(16)
  // bit0 = +X, bit1 = +Z, bit2 = -X, bit3 = -Z
  const dirs: Array<[number, number]> = [[1, 0], [0, 1], [-1, 0], [0, -1]]
  for (let mask = 0; mask < 16; mask++) {
    const refStart = ctx.quads.refs.length / 4
    ctx.quads.addBox(0.37, 0, 0.37, 0.63, 1, 0.63, fLinear, opacity, unlit, tileIndex)
    for (let b = 0; b < 4; b++) {
      if (!((mask >> b) & 1)) continue
      const [dx, dz] = dirs[b]
      const cx = 0.5 + 0.25 * dx
      const cz = 0.5 + 0.25 * dz
      const w = dx ? 0.25 : 0.07
      const d = dz ? 0.25 : 0.07
      ctx.quads.addBox(cx - w, 0.28, cz - d, cx + w, 0.42, cz + d, fLinear, opacity, unlit, tileIndex)
      ctx.quads.addBox(cx - w, 0.72, cz - d, cx + w, 0.86, cz + d, fLinear, opacity, unlit, tileIndex)
    }
    const modelId = ctx.models.length
    ctx.models.push({ kind: 2, offset: refStart, count: ctx.quads.refs.length / 4 - refStart, group: 0 })
    const hash = blockHash("astra:m" + i + "_f" + mask)
    masks[mask] = hash
    ctx.statePairs.push([hash, modelId])
  }
  ctx.hashes[i] = masks[0]
  ctx.variantHashes.fill(masks[0], i * PALETTE_VARIANTS, (i + 1) * PALETTE_VARIANTS)
  ctx.fenceHashes.set(i, masks)
}

function compileCubeSwatch(
  ctx: SwatchCompileCtx,
  i: number,
  m: Material,
  baseLinear: [number, number, number],
  amount: number,
  opacity: number,
  unlit: boolean,
) {
  if (opacity >= 1) ctx.solid[i] = 1
  const layer = ctx.getSurfaceLayer(m)
  const isBlend = opacity < 1
  const flags = (isBlend ? 1 : 0) | (unlit ? 2 : 0)
  let group = 0
  if (isBlend) {
    if (m.pattern === "water") {
      group = WATER_GROUP
    } else {
      const existing = ctx.groupByMaterial.get(m)
      group = existing ?? ctx.allocGroup()
      if (existing === undefined) ctx.groupByMaterial.set(m, group)
    }
  }
  const useVariants = amount > 0 && !isBlend
  const countVariants = useVariants ? PALETTE_VARIANTS : 1
  const midIdx = useVariants ? 2 : 0
  for (let v = 0; v < countVariants; v++) {
    const jitter = useVariants ? (v + 0.5) / PALETTE_VARIANTS - 0.5 : 0
    const vLinear = scaleLinearRgb(baseLinear, 1 + amount * (0.2 + 0.34 * jitter))
    const vSrgb: [number, number, number] = [
      clamp01(linearToSrgb(vLinear[0])),
      clamp01(linearToSrgb(vLinear[1])),
      clamp01(linearToSrgb(vLinear[2])),
    ]
    const modelId = ctx.models.length
    if (group === WATER_GROUP) ctx.markWaterModel(modelId)
    ctx.models.push({ kind: 1, offset: ctx.fast.length / 4, count: 6, group })
    for (let face = 0; face < 6; face++) {
      // 对 ±X 与 ±Y 交换横纵轴，使砖缝、木板在全部四面墙上始终保持水平走向，并以半纹素内缩柔化接缝
      const [u1, u2, v1, v2] = face < 4 ? [0, UV_SPAN, UV_SPAN, 0] : [UV_SPAN, 0, 0, UV_SPAN]
      ctx.fast.push(
        UV_INSET, UV_INSET, u1, u2,
        v1, v2, layer, flags,
        vLinear[0], vLinear[1], vLinear[2], opacity,
        vSrgb[0], vSrgb[1], vSrgb[2], opacity,
      )
    }
    recordSwatchHash(ctx, i, v, midIdx, useVariants, modelId)
  }
}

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
  const variantHashes = new Uint32Array(keys.length * PALETTE_VARIANTS)
  const solid = new Uint8Array(keys.length)
  const fenceHashes = new Map<number, Uint32Array>()
  const statePairs: Array<[number, number]> = [[AIR, 0]]
  let nextGroup = 2
  let waterModel = 0
  const ctx: SwatchCompileCtx = {
    models,
    fast,
    quads,
    hashes,
    variantHashes,
    fenceHashes,
    solid,
    statePairs,
    groupByMaterial: new Map<Material, number>(),
    getSurfaceLayer,
    allocGroup: () => nextGroup++,
    markWaterModel: (id) => {
      if (waterModel === 0) waterModel = id
    },
  }

  for (let i = 0; i < keys.length; i++) {
    const m: Material = palette[keys[i]] ?? { name: keys[i], color: "#aeb9c3" }
    const srgb = parseHexColor(m.color)
    const baseLinear: [number, number, number] = [srgbToLinear(srgb[0]), srgbToLinear(srgb[1]), srgbToLinear(srgb[2])]
    const amount = Math.round(strength(m) * 7) / 7
    const opacity = m.opacity ?? 1
    const unlit = (m.glow ?? 0) >= 0.85
    const shape = m.shape ?? "cube"
    if (shape === "slab") compileSlabSwatch(ctx, i, m, baseLinear, amount, opacity, unlit)
    else if (shape === "flower") compileFlowerSwatch(ctx, i, baseLinear, amount, unlit)
    else if (shape === "fence") compileFenceSwatch(ctx, i, m, baseLinear, amount, opacity, unlit)
    else compileCubeSwatch(ctx, i, m, baseLinear, amount, opacity, unlit)
  }

  // Ensure non-empty tables (WebGPU textures/tables require >= 1 entry, and ray.glsl:1123 reads model(uWater).y + 15)
  if (fast.length === 0) {
    for (let face = 0; face < 6; face++) {
      fast.push(0, 0, 1, 0, 0, 1, 0, 0, 0.5, 0.5, 0.5, 1, 0.73, 0.73, 0.73, 1)
    }
  }
  if (quads.refs.length === 0) {
    quads.refs.push(0, 0, 0, 0)
  }

  const surfaces = buildSurfaceMipmaps(surfaceSpecs)
  const atlas = buildQuadAtlas(surfaceSpecs)
  const quadRecords = quads.emitRecords(atlas)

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

  const info: TextureInfo = {
    side: SIDE,
    levels: LEVELS,
    layers: surfaces.layers,
    atlasWidth: atlas.width,
    atlasHeight: atlas.height,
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
    ["quad-records.bin", new Float32Array(quadRecords).buffer],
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
    variantHashes,
    fenceHashes,
    solid,
  }
}

function fenceMask(
  x: number,
  y: number,
  z: number,
  at: (x: number, y: number, z: number) => number,
  fenceHashes: Map<number, Uint32Array>,
  solid: Uint8Array,
): number {
  const link = (m: number) => m >= 0 && (fenceHashes.has(m) || solid[m] === 1)
  let mask = 0
  if (link(at(x + 1, y, z))) mask |= 1
  if (link(at(x, y, z + 1))) mask |= 2
  if (link(at(x - 1, y, z))) mask |= 4
  if (link(at(x, y, z - 1))) mask |= 8
  return mask
}

/** 将抽象调色板分块封装为实现 `R2SceneSource` 的独立体素场景源。 */
export function createVoxelSceneSource(input: {
  id: number
  environment?: Project["scene"]["environment"]
  bounds: T.Box3
  tiles: ReadonlyMap<string, SectionTile>
  keys: readonly string[]
  textureKey: string
  palette: CompiledPalette
}): R2SceneSource {
  const { id, environment, bounds, tiles, keys, textureKey, palette } = input
  const { hashes, variantHashes, fenceHashes, solid, textureSet } = palette
  const hasFences = fenceHashes.size > 0
  const materialIndexAt = (x: number, y: number, z: number) => {
    const t = tiles.get((x >> SECTION_SHIFT) + "," + (y >> SECTION_SHIFT) + "," + (z >> SECTION_SHIFT))
    return t ? tileMaterialAt(t, x, y, z) : -1
  }
  return {
    id,
    environment,
    bounds,
    tiles,
    textureKey,
    textureSet,
    encodeTile(tile, out) {
      const { matPalette, mats, sx, sy, sz } = tile
      const bx = sx << SECTION_SHIFT
      const by = sy << SECTION_SHIFT
      const bz = sz << SECTION_SHIFT
      if (!mats) {
        const m = matPalette[0]
        if (m < 0) return false
        const fHashes = fenceHashes.get(m)
        if (!fHashes) {
          out.fill(hashes[m])
          return true
        }
        for (let p = 0; p < SECTION_VOL; p++) {
          const wx = bx + (p >> 8)
          const wz = bz + ((p >> 4) & SECTION_MASK)
          const wy = by + (p & SECTION_MASK)
          out[p] = fHashes[fenceMask(wx, wy, wz, materialIndexAt, fenceHashes, solid)]
        }
        return true
      }
      let tileHasFence = false
      let tileHasVariants = false
      for (let i = 0; i < matPalette.length; i++) {
        const m = matPalette[i]
        if (m < 0) continue
        if (hasFences && fenceHashes.has(m)) tileHasFence = true
        if (variantHashes[m * PALETTE_VARIANTS] !== variantHashes[m * PALETTE_VARIANTS + 1]) {
          tileHasVariants = true
        }
      }
      if (!tileHasFence && !tileHasVariants) {
        const localHashes = new Uint32Array(matPalette.length)
        for (let i = 0; i < matPalette.length; i++) {
          const m = matPalette[i]
          localHashes[i] = m >= 0 ? hashes[m] : 0
        }
        for (let p = 0; p < SECTION_VOL; p++) out[p] = localHashes[mats[p]]
        return true
      }
      for (let p = 0; p < SECTION_VOL; p++) {
        const m = matPalette[mats[p]]
        if (m < 0) {
          out[p] = 0
          continue
        }
        const wx = bx + (p >> 8)
        const wz = bz + ((p >> 4) & SECTION_MASK)
        const wy = by + (p & SECTION_MASK)
        const fHashes = tileHasFence ? fenceHashes.get(m) : undefined
        out[p] = fHashes
          ? fHashes[fenceMask(wx, wy, wz, materialIndexAt, fenceHashes, solid)]
          : variantHashes[m * PALETTE_VARIANTS + paletteVariantIndex(wx, wy, wz)]
      }
      return true
    },
    materialAt(_tile, _wx, _wy, _wz, rawMaterial) {
      return keys[rawMaterial]
    },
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
