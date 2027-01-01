import type { Point, Voxels } from "../scene/types.ts"

export const SECTION_SHIFT = 4
export const SECTION_EDGE = 1 << SECTION_SHIFT // 16
export const SECTION_MASK = SECTION_EDGE - 1 // 15
export const SECTION_VOL = SECTION_EDGE ** 3 // 4096

/** XZY 格序：((x & 15) << 8) | ((z & 15) << 4) | (y & 15)，同一立柱的 Y 区间连续排布，支持整段快速填充。 */
export function sectionCell(x: number, y: number, z: number): number {
  return ((x & SECTION_MASK) << 8) | ((z & SECTION_MASK) << 4) | (y & SECTION_MASK)
}

export interface SectionTile {
  key: string
  sx: number
  sy: number
  sz: number
  count: number
  sources: string[]
  /** 材质调色板：-1 表示空气，>=0 为全局 materials 下标。 */
  matPalette: Int32Array
  /** 省略表示整块 4096 格均为 matPalette[0]。 */
  mats?: Uint8Array | Uint16Array
  /** 来源调色板：指向 sources 下标。 */
  srcPalette: Uint16Array
  /** 省略表示整块 4096 格均为 srcPalette[0]。 */
  srcs?: Uint8Array | Uint16Array
}

export function tileMaterialAt(tile: SectionTile, x: number, y: number, z: number): number {
  if (!tile.mats) return tile.matPalette[0]
  return tile.matPalette[tile.mats[sectionCell(x, y, z)]]
}

export function tileCellAt(
  tile: SectionTile,
  x: number,
  y: number,
  z: number,
): { material: number; source: string } | undefined {
  const p = sectionCell(x, y, z)
  const material = tile.mats ? tile.matPalette[tile.mats[p]] : tile.matPalette[0]
  if (material < 0) return undefined
  const srcIndex = tile.srcs ? tile.srcPalette[tile.srcs[p]] : tile.srcPalette[0]
  return { material, source: tile.sources[srcIndex] ?? "" }
}

/** 打包 4096 项平铺材质/来源数组为紧凑调色板 SectionTile（均匀块零数组分配）。 */
export function packSectionTile(
  key: string,
  sx: number,
  sy: number,
  sz: number,
  rawMats: Int32Array,
  rawSrcs: Int32Array,
  sources: string[],
): SectionTile | undefined {
  let count = 0
  let firstMat = rawMats[0]
  let uniformMat = true
  for (let i = 0; i < SECTION_VOL; i++) {
    const m = rawMats[i]
    if (m >= 0) count++
    if (m !== firstMat) uniformMat = false
  }
  if (!count) return undefined

  let firstSrc = -1
  let uniformSrc = true
  for (let i = 0; i < SECTION_VOL; i++) {
    if (rawMats[i] < 0) continue
    const s = rawSrcs[i]
    if (firstSrc < 0) firstSrc = s
    else if (s !== firstSrc) {
      uniformSrc = false
      break
    }
  }
  if (firstSrc < 0) firstSrc = 0

  let matPalette: Int32Array
  let mats: Uint8Array | Uint16Array | undefined
  if (uniformMat) {
    matPalette = Int32Array.of(firstMat)
  } else {
    const pal: number[] = []
    const lut = new Map<number, number>()
    for (let i = 0; i < SECTION_VOL; i++) {
      const m = rawMats[i]
      if (!lut.has(m)) {
        lut.set(m, pal.length)
        pal.push(m)
      }
    }
    matPalette = Int32Array.from(pal)
    mats = pal.length <= 256 ? new Uint8Array(SECTION_VOL) : new Uint16Array(SECTION_VOL)
    for (let i = 0; i < SECTION_VOL; i++) mats[i] = lut.get(rawMats[i])!
  }

  let srcPalette: Uint16Array
  let srcs: Uint8Array | Uint16Array | undefined
  if (uniformSrc) {
    srcPalette = Uint16Array.of(firstSrc)
  } else {
    const pal: number[] = []
    const lut = new Map<number, number>()
    for (let i = 0; i < SECTION_VOL; i++) {
      const s = rawMats[i] >= 0 ? rawSrcs[i] : firstSrc
      if (!lut.has(s)) {
        lut.set(s, pal.length)
        pal.push(s)
      }
    }
    srcPalette = Uint16Array.from(pal)
    srcs = pal.length <= 256 ? new Uint8Array(SECTION_VOL) : new Uint16Array(SECTION_VOL)
    for (let i = 0; i < SECTION_VOL; i++) {
      srcs[i] = lut.get(rawMats[i] >= 0 ? rawSrcs[i] : firstSrc)!
    }
  }

  return { key, sx, sy, sz, count, sources, matPalette, mats, srcPalette, srcs }
}

export function uniformSectionTile(
  key: string,
  sx: number,
  sy: number,
  sz: number,
  material: number,
  source: string,
): SectionTile {
  return {
    key,
    sx,
    sy,
    sz,
    count: SECTION_VOL,
    sources: [source],
    matPalette: Int32Array.of(material),
    srcPalette: Uint16Array.of(0),
  }
}

export function tileBuffers(tile: SectionTile): ArrayBuffer[] {
  const list: ArrayBuffer[] = [tile.matPalette.buffer as ArrayBuffer, tile.srcPalette.buffer as ArrayBuffer]
  if (tile.mats) list.push(tile.mats.buffer as ArrayBuffer)
  if (tile.srcs) list.push(tile.srcs.buffer as ArrayBuffer)
  return list
}

interface MutableSection {
  sx: number
  sy: number
  sz: number
  /** 非空表示整块 4096 格均匀填充 */
  uniformMat: number
  uniformSrc: number
  mats?: Int32Array
  srcs?: Int32Array
}

function macroKey(mx: number, my: number, mz: number): number | string {
  return mx >= -16384 && mx < 16384 && my >= -16384 && my < 16384 && mz >= -16384 && mz < 16384
    ? ((mx + 16384) * 32768 + (my + 16384)) * 32768 + (mz + 16384)
    : mx + "," + my + "," + mz
}

/**
 * 16³ 分块体素卷：外层按 8×8×8 section 宏块索引，内部支持均匀块 O(1) 折叠与 XZY 连续立柱快写。
 * 彻底替代逐格 JS Map 与 20 字节稀疏五元组。
 */
export class SectionVolume {
  private readonly macros = new Map<number | string, (MutableSection | undefined)[]>()
  private readonly list: MutableSection[] = []
  private readonly maxCells: number
  private totalCount = 0
  private lastMacroKey: number | string = NaN
  private lastMacro?: (MutableSection | undefined)[]
  private lastSx = NaN
  private lastSy = NaN
  private lastSz = NaN
  private lastSection?: MutableSection

  constructor(maxCells: number) {
    this.maxCells = maxCells
  }

  private getMacro(mx: number, my: number, mz: number, create: boolean): (MutableSection | undefined)[] | undefined {
    const k = macroKey(mx, my, mz)
    if (k === this.lastMacroKey && this.lastMacro) return this.lastMacro
    let macro = this.macros.get(k)
    if (!macro) {
      if (!create) return undefined
      macro = new Array<MutableSection | undefined>(512)
      this.macros.set(k, macro)
    }
    this.lastMacroKey = k
    this.lastMacro = macro
    return macro
  }

  private getSection(sx: number, sy: number, sz: number, create: boolean): MutableSection | undefined {
    if (sx === this.lastSx && sy === this.lastSy && sz === this.lastSz && this.lastSection) return this.lastSection
    const macro = this.getMacro(sx >> 3, sy >> 3, sz >> 3, create)
    if (!macro) return undefined
    const slot = ((sx & 7) << 6) | ((sz & 7) << 3) | (sy & 7)
    let sec = macro[slot]
    if (!sec) {
      if (!create) return undefined
      sec = { sx, sy, sz, uniformMat: -1, uniformSrc: 0 }
      macro[slot] = sec
      this.list.push(sec)
    }
    this.lastSx = sx
    this.lastSy = sy
    this.lastSz = sz
    this.lastSection = sec
    return sec
  }

  private expand(sec: MutableSection) {
    if (sec.mats) return
    sec.mats = new Int32Array(SECTION_VOL).fill(sec.uniformMat)
    sec.srcs = new Int32Array(SECTION_VOL).fill(sec.uniformSrc)
  }

  private checkLimit(added: number) {
    this.totalCount += added
    if (this.totalCount > this.maxCells) throw new Error("写入格数超过 " + this.maxCells)
  }

  write(x: number, y: number, z: number, material: number, source: number) {
    const sx = x >> SECTION_SHIFT
    const sy = y >> SECTION_SHIFT
    const sz = z >> SECTION_SHIFT
    const sec = this.getSection(sx, sy, sz, material >= 0)
    if (!sec) return
    if (!sec.mats) {
      if (sec.uniformMat === material && (material < 0 || sec.uniformSrc === source)) return
      this.expand(sec)
    }
    const p = sectionCell(x, y, z)
    const prev = sec.mats![p]
    if (material < 0) {
      if (prev >= 0) {
        sec.mats![p] = -1
        this.totalCount--
      }
      return
    }
    if (prev < 0) this.checkLimit(1)
    sec.mats![p] = material
    sec.srcs![p] = source
  }

  /** 在 (x, z) 立柱的 [y0, y1] 闭区间连续写入同一材质。 */
  writeSpan(x: number, y0: number, y1: number, z: number, material: number, source: number) {
    if (y0 > y1) return
    const sx = x >> SECTION_SHIFT
    const sz = z >> SECTION_SHIFT
    const colBase = ((x & SECTION_MASK) << 8) | ((z & SECTION_MASK) << 4)
    const sy0 = y0 >> SECTION_SHIFT
    const sy1 = y1 >> SECTION_SHIFT
    for (let sy = sy0; sy <= sy1; sy++) {
      const ly0 = sy === sy0 ? y0 & SECTION_MASK : 0
      const ly1 = sy === sy1 ? y1 & SECTION_MASK : SECTION_MASK
      const sec = this.getSection(sx, sy, sz, material >= 0)
      if (!sec) continue
      if (!sec.mats) {
        if (sec.uniformMat === material && (material < 0 || sec.uniformSrc === source)) continue
        this.expand(sec)
      }
      const mats = sec.mats!
      const srcs = sec.srcs!
      const start = colBase | ly0
      const end = colBase | ly1
      let delta = 0
      if (material < 0) {
        for (let p = start; p <= end; p++) {
          if (mats[p] >= 0) {
            mats[p] = -1
            delta--
          }
        }
        this.totalCount += delta
      } else {
        for (let p = start; p <= end; p++) {
          if (mats[p] < 0) delta++
        }
        if (delta > 0) this.checkLimit(delta)
        mats.fill(material, start, end + 1)
        srcs.fill(source, start, end + 1)
      }
    }
  }

  /** 轴对齐实心长方体批量写入：完全覆盖的内部 16³ section 直接 O(1) 折叠为均匀块。 */
  writeBox(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, material: number, source: number) {
    if (x0 > x1 || y0 > y1 || z0 > z1) return
    const sx0 = x0 >> SECTION_SHIFT,
      sx1 = x1 >> SECTION_SHIFT
    const sy0 = y0 >> SECTION_SHIFT,
      sy1 = y1 >> SECTION_SHIFT
    const sz0 = z0 >> SECTION_SHIFT,
      sz1 = z1 >> SECTION_SHIFT

    for (let sy = sy0; sy <= sy1; sy++) {
      const ly0 = sy === sy0 ? y0 & SECTION_MASK : 0
      const ly1 = sy === sy1 ? y1 & SECTION_MASK : SECTION_MASK
      const fullY = ly0 === 0 && ly1 === SECTION_MASK
      for (let sz = sz0; sz <= sz1; sz++) {
        const lz0 = sz === sz0 ? z0 & SECTION_MASK : 0
        const lz1 = sz === sz1 ? z1 & SECTION_MASK : SECTION_MASK
        const fullZ = lz0 === 0 && lz1 === SECTION_MASK
        for (let sx = sx0; sx <= sx1; sx++) {
          const lx0 = sx === sx0 ? x0 & SECTION_MASK : 0
          const lx1 = sx === sx1 ? x1 & SECTION_MASK : SECTION_MASK
          const full = fullY && fullZ && lx0 === 0 && lx1 === SECTION_MASK
          const sec = this.getSection(sx, sy, sz, material >= 0)
          if (!sec) continue
          if (full) {
            let prevCount = 0
            if (sec.mats) {
              for (let i = 0; i < SECTION_VOL; i++) if (sec.mats[i] >= 0) prevCount++
            } else if (sec.uniformMat >= 0) {
              prevCount = SECTION_VOL
            }
            const nextCount = material >= 0 ? SECTION_VOL : 0
            if (nextCount > prevCount) this.checkLimit(nextCount - prevCount)
            else this.totalCount -= prevCount - nextCount
            sec.mats = undefined
            sec.srcs = undefined
            sec.uniformMat = material
            sec.uniformSrc = source
            continue
          }
          if (!sec.mats) {
            if (sec.uniformMat === material && (material < 0 || sec.uniformSrc === source)) continue
            this.expand(sec)
          }
          const mats = sec.mats!
          const srcs = sec.srcs!
          for (let lx = lx0; lx <= lx1; lx++) {
            const xBase = lx << 8
            for (let lz = lz0; lz <= lz1; lz++) {
              const start = xBase | (lz << 4) | ly0
              const end = xBase | (lz << 4) | ly1
              let delta = 0
              if (material < 0) {
                for (let p = start; p <= end; p++) {
                  if (mats[p] >= 0) {
                    mats[p] = -1
                    delta--
                  }
                }
                this.totalCount += delta
              } else {
                for (let p = start; p <= end; p++) if (mats[p] < 0) delta++
                if (delta > 0) this.checkLimit(delta)
                mats.fill(material, start, end + 1)
                srcs.fill(source, start, end + 1)
              }
            }
          }
        }
      }
    }
  }

  get(x: number, y: number, z: number): { material: number; source: number } | undefined {
    const sec = this.getSection(x >> SECTION_SHIFT, y >> SECTION_SHIFT, z >> SECTION_SHIFT, false)
    if (!sec) return undefined
    if (!sec.mats) {
      return sec.uniformMat >= 0 ? { material: sec.uniformMat, source: sec.uniformSrc } : undefined
    }
    const p = sectionCell(x, y, z)
    const material = sec.mats[p]
    return material >= 0 ? { material, source: sec.srcs![p] } : undefined
  }

  count(): number {
    return this.totalCount
  }

  summary(materials: string[]): Record<string, number> {
    const counts = new Float64Array(materials.length)
    for (const sec of this.list) {
      if (!sec.mats) {
        if (sec.uniformMat >= 0) counts[sec.uniformMat] += SECTION_VOL
      } else {
        const mats = sec.mats
        for (let i = 0; i < SECTION_VOL; i++) {
          const m = mats[i]
          if (m >= 0) counts[m]++
        }
      }
    }
    const out: Record<string, number> = Object.create(null)
    for (let i = 0; i < materials.length; i++) if (counts[i] > 0) out[materials[i]] = counts[i]
    return out
  }

  /** 将体素卷展开为兼容 SDK 的 Voxels 五元组（适用于单体建筑测试与 fit 等中小体量场景）。 */
  toVoxels(materials: string[], sources: string[], warnings: string[]): Voxels {
    const cells = new Int32Array(this.totalCount * 5)
    let cursor = 0
    for (const sec of this.list) {
      const bx = sec.sx << SECTION_SHIFT
      const by = sec.sy << SECTION_SHIFT
      const bz = sec.sz << SECTION_SHIFT
      if (!sec.mats) {
        if (sec.uniformMat < 0) continue
        const m = sec.uniformMat
        const s = sec.uniformSrc
        for (let lx = 0; lx < SECTION_EDGE; lx++)
          for (let lz = 0; lz < SECTION_EDGE; lz++)
            for (let ly = 0; ly < SECTION_EDGE; ly++) {
              cells[cursor++] = bx + lx
              cells[cursor++] = by + ly
              cells[cursor++] = bz + lz
              cells[cursor++] = m
              cells[cursor++] = s
            }
      } else {
        const mats = sec.mats
        const srcs = sec.srcs!
        for (let p = 0; p < SECTION_VOL; p++) {
          const m = mats[p]
          if (m < 0) continue
          cells[cursor++] = bx + (p >> 8)
          cells[cursor++] = by + (p & SECTION_MASK)
          cells[cursor++] = bz + ((p >> 4) & SECTION_MASK)
          cells[cursor++] = m
          cells[cursor++] = srcs[p]
        }
      }
    }
    return { cells: cursor === cells.length ? cells : cells.slice(0, cursor), materials, sources, warnings }
  }
}

export type CellVisitor = (cell: Point, material: number, source: number) => void
