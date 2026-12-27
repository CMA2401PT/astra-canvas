import { MAX_CELLS, visitRaster, type Report } from "./raster.ts"
import { fillBinding, namespace, type UnitVersion } from "../scene/assets.ts"
import type { Point, Project } from "../scene/types.ts"

const SHIFT = 5
export const EDGE = 1 << SHIFT
const MASK = EDGE - 1
const VOLUME = EDGE ** 3

export function offset(x: number, y: number, z: number) {
  return (x & MASK) + EDGE * ((z & MASK) + EDGE * (y & MASK))
}

export interface Tile {
  key: string
  cells: Int32Array
  sources: string[]
}
export interface Update {
  fresh: boolean
  materials: string[]
  changed: Tile[]
  removed: string[]
  count: number
  warnings: string[]
  stats: { parts: number; recomputed: number; chunks: number; changed: number }
}

// Each leaf retains a short stream of [local cell, material] pairs in each
// overlapping chunk. Erasures are first-class writes; skips never enter a stream.
class Fragment {
  source: string
  data = new Int32Array(16)
  used = 0

  constructor(source: string) {
    this.source = source
  }

  append(offset: number, material: number) {
    if (this.used === this.data.length) {
      const next = new Int32Array(2 * this.used)
      next.set(this.data)
      this.data = next
    }
    this.data[this.used++] = offset
    this.data[this.used++] = material
  }

  equals(other?: Fragment) {
    if (!other || this.used !== other.used) return false
    for (let i = 0; i < this.used; i++) if (this.data[i] !== other.data[i]) return false
    return true
  }

  usesAny(slots: Uint8Array) {
    for (let i = 1; i < this.used; i += 2) if (this.data[i] >= 0 && slots[this.data[i]]) return true
    return false
  }
}

class Paint {
  streams = new Map<string, Fragment>()
  private last?: Fragment
  private x = NaN
  private y = NaN
  private z = NaN
  private source: string

  constructor(source: string) {
    this.source = source
  }

  add([x, y, z]: Point, material: number) {
    const a = x >> SHIFT,
      b = y >> SHIFT,
      c = z >> SHIFT
    if (!this.last || a !== this.x || b !== this.y || c !== this.z) {
      this.x = a
      this.y = b
      this.z = c
      const key = a + "," + b + "," + c
      this.last = this.streams.get(key)
      if (!this.last) this.streams.set(key, (this.last = new Fragment(this.source)))
    }
    this.last.append(offset(x, y, z), material)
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
  written: number // distinct coordinates, even if later erased
  count: number
}

// One reusable dense scratch buffer per evaluator, never one per sparse tile.
class Compositor {
  private slots = new Int32Array(VOLUME)
  private cells = new Int32Array(5 * VOLUME)

  merge(key: string, layers: Fragment[]) {
    const [a, b, c] = key.split(",").map((v) => Number(v) * EDGE)
    const { slots, cells } = this
    const sources: string[] = []
    slots.fill(-1)
    let used = 0
    for (const { source, data, used: end } of layers) {
      const owner = sources.push(source) - 1
      for (let i = 0; i < end; i += 2) {
        const p = data[i],
          material = data[i + 1]
        let at = slots[p]
        if (at < 0) {
          if (material < 0) continue
          slots[p] = at = used
          used += 5
          cells[at] = a + (p & MASK)
          cells[at + 1] = b + (p >> (2 * SHIFT))
          cells[at + 2] = c + ((p >> SHIFT) & MASK)
        }
        cells[at + 3] = material
        cells[at + 4] = owner
      }
    }
    let length = 0
    for (let i = 0; i < used; i += 5) {
      if (cells[i + 3] < 0) continue
      if (length !== i) cells.copyWithin(length, i, i + 5)
      length += 5
    }
    const tile: Tile = { key, sources, cells: cells.slice(0, length) }
    return { tile, chunk: { layers, written: used / 5, count: length / 5 } }
  }
}

// A new ESM bundle gives even untouched rules a new function identity. Share
// samples only for a known dependency closure and the same private lookup scope.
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

// Keep all surviving IDs that still fit. Only a deletion can displace an
// existing ID. A renamed private swatch can occupy its predecessor's slot,
// but its previous owners must be sent again even for identical cell data.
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

/** One evaluator per preview. Failed builds leave the last good frame intact. */
export class ChunkRaster {
  private compositor = new Compositor()
  private catalog?: string[]
  private leaves = new Map<string, LeafCache>()
  private chunks = new Map<string, Chunk>()
  private edits = new Map<string, Fragment>()

  update(project: Project, unitVersion?: UnitVersion): Update {
    // Keep integer IDs stable when subtrees are reordered or introduce new
    // materials. Visual changes are handled by the mesh cache, not the sampler.
    const { catalog, displaced } = materialSlots(Object.keys(project.palette), this.catalog)
    // Without dependency versions, removal may also change a private lookup
    // in an otherwise identical function. Retain the conservative reset.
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
          // Don't retain the previous bundle through closures in the old binding.
          leaf = binding === previous.binding ? previous : { ...previous, binding }
        } else {
          const op = new Paint(id)
          // Each candidate cell is visited once per leaf. Stop a runaway solid
          // before retaining all its fragments up to the larger sample budget.
          let painted = 0
          const report = render((cell, m) => {
            if (m >= 0 && ++painted > MAX_CELLS) throw Error("写入格数超过 " + MAX_CELLS)
            op.add(cell, m)
          })
          leaf = { signature, binding, version, report, streams: op.streams }
          recomputed++
          // A long road or terrain can span many tiles even when a control
          // point only changes one end. Preserve the other tiles by identity.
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
    const changed: Tile[] = [],
      removed: string[] = []
    let count = 0,
      written = 0,
      occupied = 0
    for (const [key, stack] of layers) {
      const old = fresh ? undefined : this.chunks.get(key)
      let next: Chunk
      // Check local draw order as well as identity. Reordering buildings in
      // disjoint chunks has no effect; reordering overlapping ones does.
      if (old && old.layers.length === stack.length && stack.every((s, i) => s === old.layers[i])) {
        next = old
      } else {
        const { tile, chunk } = this.compositor.merge(key, stack)
        next = chunk
        if (next.count) changed.push(tile)
        else if (old?.count) removed.push(key)
      }
      chunks.set(key, next)
      written += next.written
      if (written > MAX_CELLS) throw Error("写入格数超过 " + MAX_CELLS)
      count += next.count
      if (next.count) occupied++
    }
    if (!fresh) for (const [key, old] of this.chunks) if (old.count && !chunks.has(key)) removed.push(key)
    // Commit only after validation. A broken fill can be repaired without losing
    // the cache or leaving the renderer out of sync with its last good frame.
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
