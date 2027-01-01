import { MAX_CELLS, visitRaster, type Report } from "./raster.ts"
import {
  packSectionTile,
  SECTION_EDGE,
  SECTION_MASK,
  SECTION_SHIFT,
  SECTION_VOL,
  sectionCell,
  uniformSectionTile,
  type SectionTile,
} from "./section.ts"
import { fillBinding, namespace, type UnitVersion } from "../scene/assets.ts"
import type { Point, Project } from "../scene/types.ts"

export const EDGE = SECTION_EDGE
export const offset = sectionCell
export type Tile = SectionTile

export interface Update {
  fresh: boolean
  materials: string[]
  changed: SectionTile[]
  removed: string[]
  count: number
  warnings: string[]
  stats: { parts: number; recomputed: number; chunks: number; changed: number }
}

// 每个叶节点在相交的 16³ section 中保存游程压缩的 [startOffset, length, material] 三元组流。
// 同一立柱或整块均匀写入自动合并为单条游程，避免千万级体素膨胀。
class Fragment {
  source: string
  data = new Int32Array(24)
  used = 0

  constructor(source: string) {
    this.source = source
  }

  append(cellOffset: number, material: number) {
    const u = this.used
    if (u >= 3 && this.data[u - 3] + this.data[u - 2] === cellOffset && this.data[u - 1] === material) {
      this.data[u - 2]++
      return
    }
    this.pushRun(cellOffset, 1, material)
  }

  appendSpan(startOffset: number, length: number, material: number) {
    if (length <= 0) return
    const u = this.used
    if (u >= 3 && this.data[u - 3] + this.data[u - 2] === startOffset && this.data[u - 1] === material) {
      this.data[u - 2] += length
      return
    }
    this.pushRun(startOffset, length, material)
  }

  private pushRun(startOffset: number, length: number, material: number) {
    if (this.used + 3 > this.data.length) {
      const next = new Int32Array(this.data.length * 2)
      next.set(this.data)
      this.data = next
    }
    this.data[this.used++] = startOffset
    this.data[this.used++] = length
    this.data[this.used++] = material
  }

  isFullUniform(): boolean {
    return this.used === 3 && this.data[0] === 0 && this.data[1] === SECTION_VOL
  }

  equals(other?: Fragment) {
    if (!other || this.used !== other.used) return false
    for (let i = 0; i < this.used; i++) if (this.data[i] !== other.data[i]) return false
    return true
  }

  usesAny(slots: Uint8Array) {
    for (let i = 2; i < this.used; i += 3) if (this.data[i] >= 0 && slots[this.data[i]]) return true
    return false
  }
}

class Paint {
  streams = new Map<string, Fragment>()
  private last?: Fragment
  private sx = NaN
  private sy = NaN
  private sz = NaN
  private source: string

  constructor(source: string) {
    this.source = source
  }

  private frag(sx: number, sy: number, sz: number): Fragment {
    if (this.last && sx === this.sx && sy === this.sy && sz === this.sz) return this.last
    this.sx = sx
    this.sy = sy
    this.sz = sz
    const key = sx + "," + sy + "," + sz
    let f = this.streams.get(key)
    if (!f) this.streams.set(key, (f = new Fragment(this.source)))
    this.last = f
    return f
  }

  add([x, y, z]: Point, material: number) {
    this.frag(x >> SECTION_SHIFT, y >> SECTION_SHIFT, z >> SECTION_SHIFT).append(sectionCell(x, y, z), material)
  }

  span(x: number, y0: number, y1: number, z: number, material: number) {
    if (y0 > y1) return
    const sx = x >> SECTION_SHIFT,
      sz = z >> SECTION_SHIFT
    const colBase = ((x & SECTION_MASK) << 8) | ((z & SECTION_MASK) << 4)
    const sy0 = y0 >> SECTION_SHIFT,
      sy1 = y1 >> SECTION_SHIFT
    for (let sy = sy0; sy <= sy1; sy++) {
      const ly0 = sy === sy0 ? y0 & SECTION_MASK : 0
      const ly1 = sy === sy1 ? y1 & SECTION_MASK : SECTION_MASK
      this.frag(sx, sy, sz).appendSpan(colBase | ly0, ly1 - ly0 + 1, material)
    }
  }

  box(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, material: number) {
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
          const f = this.frag(sx, sy, sz)
          if (fullY && fullZ && lx0 === 0 && lx1 === SECTION_MASK) {
            f.appendSpan(0, SECTION_VOL, material)
            continue
          }
          const len = ly1 - ly0 + 1
          for (let lx = lx0; lx <= lx1; lx++) {
            const xBase = lx << 8
            for (let lz = lz0; lz <= lz1; lz++) {
              f.appendSpan(xBase | (lz << 4) | ly0, len, material)
            }
          }
        }
      }
    }
  }
}

interface LeafCache {
  signature: string
  binding: ReturnType<typeof fillBinding>
  version?: string
  streams: Map<string, Fragment>
  report: Report
}
interface Chunk {
  layers: Fragment[]
  written: number
  count: number
}

// 复用单份 4096 临时缓冲合成 16³ 调色板 SectionTile；单层均匀块走 O(1) 零展开快路径。
class Compositor {
  private mats = new Int32Array(SECTION_VOL)
  private srcs = new Int32Array(SECTION_VOL)

  merge(key: string, layers: Fragment[]): { tile?: SectionTile; chunk: Chunk } {
    const [sx, sy, sz] = key.split(",").map(Number)
    if (layers.length === 1 && layers[0].isFullUniform()) {
      const m = layers[0].data[2]
      if (m < 0) return { chunk: { layers, written: 0, count: 0 } }
      return {
        tile: uniformSectionTile(key, sx, sy, sz, m, layers[0].source),
        chunk: { layers, written: SECTION_VOL, count: SECTION_VOL },
      }
    }
    const { mats, srcs } = this
    mats.fill(-1)
    srcs.fill(0)
    const sources: string[] = []
    for (const { source, data, used } of layers) {
      const owner = sources.push(source) - 1
      for (let i = 0; i < used; i += 3) {
        const start = data[i],
          end = start + data[i + 1],
          mat = data[i + 2]
        mats.fill(mat, start, end)
        if (mat >= 0) srcs.fill(owner, start, end)
      }
    }
    const tile = packSectionTile(key, sx, sy, sz, mats, srcs, sources)
    const count = tile?.count ?? 0
    return { tile, chunk: { layers, written: count, count } }
  }
}

function ruleVersion(binding: LeafCache["binding"], version?: UnitVersion) {
  if (!version || !binding?.owner || !binding.key) return
  const stamp = version(binding.owner, binding.key)
  if (stamp)
    return JSON.stringify([stamp, namespace(binding.owner), binding.key, Object.keys(binding.palette ?? {})])
}

function sameRule(leaf: LeafCache, binding: LeafCache["binding"], version?: string) {
  if (version || leaf.version) return version === leaf.version
  return binding?.apply === leaf.binding?.apply && binding?.palette === leaf.binding?.palette
}

function materialSlots(keys: string[], previous?: string[]) {
  if (!previous) return { catalog: keys }
  const remaining = new Set(keys)
  const catalog = new Array<string>(keys.length)
  let displaced: Uint8Array | undefined
  for (let i = 0; i < previous.length; i++) {
    if (i < catalog.length && remaining.delete(previous[i])) catalog[i] = previous[i]
    else {
      displaced ??= new Uint8Array(previous.length)
      displaced[i] = 1
    }
  }
  const added = remaining.values()
  for (let i = 0; i < catalog.length; i++) catalog[i] ??= added.next().value!
  return { catalog, displaced }
}

/** 增量 16³ 调色板分块体素求值器；单叶失败保留上一帧有效缓存。 */
export class ChunkRaster {
  private compositor = new Compositor()
  private catalog?: string[]
  private leaves = new Map<string, LeafCache>()
  private chunks = new Map<string, Chunk>()
  private edits = new Map<string, Fragment>()

  update(project: Project, unitVersion?: UnitVersion): Update {
    const { catalog, displaced } = materialSlots(Object.keys(project.palette), this.catalog)
    const fresh = !this.catalog || (!!displaced && !unitVersion)
    const versions = new Map<string, string | undefined>()
    const leaves = new Map<string, LeafCache>()
    const layers = new Map<string, Fragment[]>()
    const marks = new Paint("")
    let recomputed = 0
    function append(key: string, fragment: Fragment) {
      const stack = layers.get(key)
      if (stack) stack.push(fragment)
      else layers.set(key, [fragment])
    }
    const { materials, warnings } = visitRaster(
      project,
      (plan, render) => {
        const id = plan.part.id
        const signature = JSON.stringify(plan)
        const binding = fillBinding(project.fills[plan.fill])
        if (!versions.has(plan.fill)) versions.set(plan.fill, ruleVersion(binding, unitVersion))
        const version = versions.get(plan.fill)
        let previous = fresh ? undefined : this.leaves.get(id)
        if (displaced && previous) {
          for (const stream of previous.streams.values()) {
            if (stream.usesAny(displaced)) {
              previous = undefined
              break
            }
          }
        }
        let leaf: LeafCache
        if (previous && signature === previous.signature && sameRule(previous, binding, version)) {
          leaf = binding === previous.binding ? previous : { ...previous, binding }
        } else {
          const op = new Paint(id)
          let painted = 0
          const report = render({
            cell: (cell, m) => {
              if (m >= 0 && ++painted > MAX_CELLS) throw Error("写入格数超过 " + MAX_CELLS)
              op.add(cell, m)
            },
            span: (x, y0, y1, z, m) => {
              if (y0 <= y1) {
                if (m >= 0 && (painted += y1 - y0 + 1) > MAX_CELLS) throw Error("写入格数超过 " + MAX_CELLS)
                op.span(x, y0, y1, z, m)
              }
            },
            box: (x0, x1, y0, y1, z0, z1, m) => {
              if (x0 <= x1 && y0 <= y1 && z0 <= z1) {
                const vol = (x1 - x0 + 1) * (y1 - y0 + 1) * (z1 - z0 + 1)
                if (m >= 0 && (painted += vol) > MAX_CELLS) throw Error("写入格数超过 " + MAX_CELLS)
                op.box(x0, x1, y0, y1, z0, z1, m)
              }
            },
          })
          leaf = { signature, binding, version, report, streams: op.streams }
          recomputed++
          if (previous)
            for (const [key, stream] of op.streams) {
              const old = previous.streams.get(key)
              if (old && stream.equals(old)) op.streams.set(key, old)
            }
        }
        leaves.set(id, leaf)
        for (const [key, stream] of leaf.streams) append(key, stream)
        return leaf.report
      },
      (cell, m) => marks.add(cell, m),
      [...catalog],
    )
    for (const [key, stream] of marks.streams) {
      const old = fresh ? undefined : this.edits.get(key)
      if (old && !(displaced && old.usesAny(displaced)) && stream.equals(old)) marks.streams.set(key, old)
      append(key, marks.streams.get(key)!)
    }

    const chunks = new Map<string, Chunk>()
    const changed: SectionTile[] = [],
      removed: string[] = []
    let count = 0,
      written = 0,
      occupied = 0
    for (const [key, stack] of layers) {
      const old = fresh ? undefined : this.chunks.get(key)
      let next: Chunk
      if (old && old.layers.length === stack.length && stack.every((s, i) => s === old.layers[i])) {
        next = old
      } else {
        const { tile, chunk } = this.compositor.merge(key, stack)
        next = chunk
        if (tile) changed.push(tile)
        else if (old?.count) removed.push(key)
      }
      chunks.set(key, next)
      written += next.written
      if (written > MAX_CELLS) throw Error("写入格数超过 " + MAX_CELLS)
      count += next.count
      if (next.count) occupied++
    }
    if (!fresh) for (const [key, old] of this.chunks) if (old.count && !chunks.has(key)) removed.push(key)
    this.catalog = catalog
    this.leaves = leaves
    this.chunks = chunks
    this.edits = marks.streams
    return {
      fresh,
      materials,
      warnings,
      count,
      changed,
      removed,
      stats: { parts: leaves.size, recomputed, chunks: occupied, changed: changed.length + removed.length },
    }
  }
}
