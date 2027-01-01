import type { TextureSet } from "neomega-r2-core"
import type { Update } from "../../voxel/chunks.ts"
import { SECTION_VOL, type SectionTile } from "../../voxel/section.ts"
import type { Composition, Layer } from "../../scene/document.ts"
import type { Projection, ProjectionResult } from "../viewport/preview.ts"
import type { Units } from "../../workspace/sources.ts"
import {
  projectMaterials,
  resolveMaterial,
  type Assignment,
  type BindingRow,
  type Bindings,
  type TileBinding,
} from "../../java/bindings.ts"
import { catalog, type JavaItem } from "../../java/catalog.ts"
import { decodeBundle, type JavaBundle } from "../../java/models.ts"
import { javaAssetsToTextureSet } from "../viewport/r2-palette.ts"

export interface JavaResources {
  pack: JavaBundle
  items: JavaItem[]
  textureSet: TextureSet
}

export async function readJavaPack(): Promise<JavaResources> {
  const response = await fetch("java/pack")
  if (!response.ok) throw Error((await response.json()).error)
  const pack = decodeBundle(new Uint8Array(await response.arrayBuffer()))
  return { pack, items: catalog(pack), textureSet: javaAssetsToTextureSet(pack.assets) }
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

/** 将分块体素映射为 Java 方块绑定视图，直接输出供 r2-core 渲染的数据结构，无需二次网格化。 */
export class JavaView {
  rows: BindingRow[] = []
  private slots: Assignment[] = []
  private ids = new Map<string, number>()
  private pack: JavaBundle
  private items: JavaItem[]
  private textureSet: TextureSet

  constructor(resources: JavaResources) {
    this.pack = resources.pack
    this.items = resources.items
    this.textureSet = resources.textureSet
  }

  use(doc: Composition, units: Units, layer: Layer, bindings: Bindings): Projection {
    return {
      cache: this,
      project: (tiles, patch) => this.project(tiles, patch, { doc, units, layer, bindings }),
    }
  }

  private project(tiles: Iterable<SectionTile>, patch: Update, { doc, units, layer, bindings }: Context): ProjectionResult {
    if (patch.fresh) {
      this.slots = []
      this.ids.clear()
    }
    const tileBindings = new Map<string, TileBinding>()
    this.rows = projectMaterials(doc, units, layer, bindings, patch.materials, tiles, (binding) => {
      tileBindings.set(binding.tile.key, binding)
    })
    const warnings = [...patch.warnings]
    let count = 0
    const rowModels = new Int32Array(this.rows.length)
    for (let i = 0; i < this.rows.length; i++) {
      const row = this.rows[i]
      if (!row.block) {
        rowModels[i] = -1
        continue
      }
      if (row.imported && /^minecraft:(barrier|light|structure_void)(\[|$)/.test(row.block)) {
        // Invisible in the world, but still bound and exported.
        count += row.count
        rowModels[i] = -1
        continue
      }
      const key = row.imported ? "schem:" + row.block : row.block
      const known = this.ids.get(key)
      if (known !== undefined) {
        rowModels[i] = known
        continue
      }
      try {
        const value = resolveMaterial(this.items, row)
        const index = this.slots.push(value) - 1
        this.ids.set(key, index)
        rowModels[i] = index
      } catch (e) {
        row.error = (e as Error).message
        warnings.push(row.file + " · " + row.key + " · " + row.error)
        rowModels[i] = -1
      }
    }

    let boundChunks = 0
    for (const b of tileBindings.values()) {
      let tileCount = 0
      if (b.uniformRow !== undefined) {
        if (rowModels[b.uniformRow] >= 0) tileCount = SECTION_VOL
      } else if (b.matRows && b.tile.mats) {
        const matRows = b.matRows
        const mats = b.tile.mats
        for (let p = 0; p < SECTION_VOL; p++) {
          const r = matRows[mats[p]]
          if (r >= 0 && rowModels[r] >= 0) tileCount++
        }
      } else if (b.cellRows) {
        const cellRows = b.cellRows
        for (let p = 0; p < SECTION_VOL; p++) {
          const r = cellRows[p]
          if (r >= 0 && rowModels[r] >= 0) tileCount++
        }
      }
      if (tileCount > 0) {
        count += tileCount
        boundChunks++
      }
    }

    return {
      count,
      warnings,
      stats: {
        ...patch.stats,
        chunks: boundChunks,
        changed: patch.changed.length + patch.removed.length,
        meshed: boundChunks,
      },
      java: {
        textureSet: this.textureSet,
        bindings: tileBindings,
        rowModels,
        slots: this.slots,
        headers: this.pack.models.headers,
        slotNames: this.slots.map((a) => a.id),
      },
    }
  }

  dispose() {
    this.slots = []
    this.ids.clear()
  }
}
