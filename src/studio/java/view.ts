import type { Tile, Update } from "../../voxel/chunks.ts"
import type { Composition, Layer } from "../../scene/document.ts"
import type { Point } from "../../scene/types.ts"
import type { Projection } from "../viewport/preview.ts"
import type { Units } from "../../workspace/sources.ts"
import { connectedModel, projectMaterials, resolveMaterial, type Assignment, type Bindings } from "../../java/bindings.ts"
import { catalog, type JavaItem } from "../../java/catalog.ts"
import { JavaMesher } from "../../java/mesher.ts"
import { decodePack, type JavaPack } from "../../java/models.ts"
import type { BindingRow } from "../../java/bindings.ts"

export async function readJavaPack() {
  const response = await fetch("java/pack")
  if (!response.ok) throw Error((await response.json()).error)
  const pack = decodePack(new Uint8Array(await response.arrayBuffer()))
  return { pack, items: catalog(pack) }
}

export async function fetchBindings(): Promise<Bindings> {
  const res = await fetch("java/bindings")
  const data = await res.json()
  if (!res.ok) throw Error(data.error ?? "无法加载 Java 绑定")
  return data
}

export async function saveBinding(change: object): Promise<Bindings> {
  const res = await fetch("java/bind", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(change),
  })
  const data = await res.json()
  if (!res.ok) throw Error(data.error ?? "无法加载 Java 绑定")
  return data
}

interface Context {
  doc: Composition
  units: Units
  layer: Layer
  bindings: Bindings
}
export class JavaView {
  rows: BindingRow[] = []
  private slots: Assignment[] = []
  private ids = new Map<string, number>()
  private mapped = new Map<string, Int32Array>()
  private mesher: JavaMesher
  private pack: JavaPack
  private items: JavaItem[]

  constructor(resources: Awaited<ReturnType<typeof readJavaPack>>) {
    this.pack = resources.pack
    this.items = resources.items
    this.mesher = new JavaMesher(this.pack.models)
  }
  use(doc: Composition, units: Units, layer: Layer, bindings: Bindings): Projection {
    // Older worker replies still need the document and binding table that requested them.
    return {
      cache: this,
      transform: (tiles, patch) => this.transform(tiles, patch, { doc, units, layer, bindings }),
      mesh: this.mesh.bind(this),
    }
  }
  private transform(tiles: Iterable<Tile>, patch: Update, { doc, units, layer, bindings }: Context): Update {
    if (patch.fresh) {
      this.mapped.clear()
      this.slots = []
      this.ids.clear()
    }
    const entries: { tile: Tile; indices: Uint32Array }[] = []
    this.rows = projectMaterials(doc, units, layer, bindings, patch.materials, tiles, (tile, indices) =>
      entries.push({ tile, indices }),
    )
    const warnings = [...patch.warnings]
    let count = 0
    const models = this.rows.map((row) => {
      if (!row.block) return -1
      if (row.imported && /^minecraft:(barrier|light|structure_void)(\[|$)/.test(row.block)) {
        // Invisible in the world, but still bound and exported.
        count += row.count
        return -1
      }
      const key = row.imported ? "schem:" + row.block : row.block
      const known = this.ids.get(key)
      if (known !== undefined) return known
      try {
        const value = resolveMaterial(this.items, row)
        const index = this.slots.push(value) - 1
        this.ids.set(key, index)
        return index
      } catch (e) {
        row.error = (e as Error).message
        warnings.push(row.file + " · " + row.key + " · " + row.error)
        return -1
      }
    })
    const changed: Tile[] = [],
      removed = [...patch.removed]
    for (const key of removed) this.mapped.delete(key)
    const dirty = new Set(patch.changed.map((t) => t.key))
    for (const { tile, indices } of entries) {
      const { key, cells } = tile
      const previous = this.mapped.get(key)
      let same = !!previous && !dirty.has(key)
      let length = 0
      for (let j = 0; j < indices.length; j++) {
        const index = models[indices[j]]
        if (index < 0) continue
        if (
          same &&
          (previous![length + 3] !== index ||
            previous![length] !== cells[5 * j] ||
            previous![length + 1] !== cells[5 * j + 1] ||
            previous![length + 2] !== cells[5 * j + 2])
        )
          same = false
        length += 5
      }
      count += length / 5
      if (!length) {
        if (previous) {
          removed.push(key)
          this.mapped.delete(key)
        }
        continue
      }
      // A missing cell may move even when the bound block count stays the same.
      if (same && previous!.length === length) continue
      const next = new Int32Array(length)
      let n = 0
      for (let j = 0; j < indices.length; j++) {
        const index = models[indices[j]]
        if (index < 0) continue
        const i = 5 * j
        next[n++] = cells[i]
        next[n++] = cells[i + 1]
        next[n++] = cells[i + 2]
        next[n++] = index
        next[n++] = cells[i + 4]
      }
      this.mapped.set(key, next)
      changed.push({ ...tile, cells: next })
    }
    return {
      ...patch,
      count,
      changed,
      removed,
      materials: this.slots.map((a) => a.id),
      warnings,
      stats: { ...patch.stats, chunks: this.mapped.size, changed: changed.length + removed.length },
    }
  }
  mesh(cells: Int32Array, at: (x: number, y: number, z: number) => number, origin: Point) {
    const mapped = cells.slice()
    const slots = this.slots
    for (let i = 0; i < cells.length; i += 5) {
      const a = slots[cells[i + 3]]
      mapped[i + 3] = connectedModel(
        a,
        (dx, dy, dz) => slots[at(cells[i] + dx, cells[i + 1] + dy, cells[i + 2] + dz)],
        this.pack.models.headers,
      )
    }
    return this.mesher.mesh(mapped, (x, y, z) => slots[at(x, y, z)]?.model ?? 0, origin)
  }
  dispose() {
    this.mapped.clear()
    this.mesher.dispose()
  }
}
