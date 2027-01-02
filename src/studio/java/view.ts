import type { TextureSet } from "neomega-r2-core"
import type * as T from "three"
import type { Update } from "../../voxel/chunks.ts"
import { SECTION_MASK, SECTION_SHIFT, SECTION_VOL, sectionCell, type SectionTile } from "../../voxel/section.ts"
import type { Composition, Layer } from "../../scene/document.ts"
import type { Project } from "../../scene/types.ts"
import type { Projection, ProjectionResult } from "../viewport/preview.ts"
import type { Units } from "../../workspace/sources.ts"
import {
  connectedHash,
  projectMaterials,
  resolveMaterial,
  tileRowAt,
  type Assignment,
  type BindingRow,
  type Bindings,
  type TileBinding,
} from "../../java/bindings.ts"
import { catalog, type JavaItem } from "../../java/catalog.ts"
import { decodeBundle, type JavaBundle } from "../../java/models.ts"
import { javaAssetsToTextureSet } from "../viewport/r2-palette.ts"
import { computeTilesBounds } from "../viewport/r2-stage.ts"
import type { R2SceneSource } from "../viewport/r2-source.ts"

function isConnectableJava(a: Assignment): boolean {
  if (a.exact) return false
  const s = a.item.shape
  return s === "fence" || s === "pane" || s === "wall"
}

/** 将 Java 方块绑定结果封装为实现 `R2SceneSource` 的独立场景源。 */
export function createJavaSceneSource(input: {
  id: number
  environment?: Project["scene"]["environment"]
  bounds: T.Box3
  tiles: ReadonlyMap<string, SectionTile>
  textureKey: string
  textureSet: TextureSet
  bindings: ReadonlyMap<string, TileBinding>
  rowModels: Int32Array
  slots: readonly Assignment[]
  headers: Uint32Array
  slotNames: readonly string[]
}): R2SceneSource {
  const { id, environment, bounds, tiles, textureKey, textureSet, bindings, rowModels, slots, headers, slotNames } =
    input
  const primaryHashes = new Uint32Array(slots.length)
  const connectable = new Uint8Array(slots.length)
  for (let i = 0; i < slots.length; i++) {
    const a = slots[i]
    primaryHashes[i] = a.item.hashes?.[a.state] ?? 0
    connectable[i] = isConnectableJava(a) ? 1 : 0
  }
  const slotAt = (x: number, y: number, z: number): Assignment | undefined => {
    const b = bindings.get((x >> SECTION_SHIFT) + "," + (y >> SECTION_SHIFT) + "," + (z >> SECTION_SHIFT))
    if (!b) return undefined
    const r = tileRowAt(b, sectionCell(x & SECTION_MASK, y & SECTION_MASK, z & SECTION_MASK))
    if (r < 0) return undefined
    const s = rowModels[r]
    return s >= 0 ? slots[s] : undefined
  }

  return {
    id,
    environment,
    bounds,
    tiles,
    textureKey,
    textureSet,
    encodeTile(tile, out) {
      const binding = bindings.get(tile.key)
      if (!binding) return false
      const bx = tile.sx << SECTION_SHIFT
      const by = tile.sy << SECTION_SHIFT
      const bz = tile.sz << SECTION_SHIFT
      if (binding.uniformRow !== undefined) {
        const s = rowModels[binding.uniformRow]
        if (s < 0) return false
        if (!connectable[s]) {
          out.fill(primaryHashes[s])
          return true
        }
        const a = slots[s]
        for (let p = 0; p < SECTION_VOL; p++) {
          const wx = bx + (p >> 8)
          const wz = bz + ((p >> 4) & SECTION_MASK)
          const wy = by + (p & SECTION_MASK)
          out[p] = connectedHash(a, (dx, dy, dz) => slotAt(wx + dx, wy + dy, wz + dz), headers)
        }
        return true
      }
      if (binding.matRows && tile.mats) {
        const matRows = binding.matRows
        let anyConnect = false
        let anyNonAir = false
        for (let i = 0; i < matRows.length; i++) {
          const r = matRows[i]
          if (r < 0) continue
          const s = rowModels[r]
          if (s >= 0) {
            anyNonAir = true
            if (connectable[s]) anyConnect = true
          }
        }
        if (!anyNonAir) return false
        const mats = tile.mats
        if (!anyConnect) {
          const localHashes = new Uint32Array(matRows.length)
          for (let i = 0; i < matRows.length; i++) {
            const r = matRows[i]
            const s = r >= 0 ? rowModels[r] : -1
            localHashes[i] = s >= 0 ? primaryHashes[s] : 0
          }
          for (let p = 0; p < SECTION_VOL; p++) out[p] = localHashes[mats[p]]
          return true
        }
        for (let p = 0; p < SECTION_VOL; p++) {
          const r = matRows[mats[p]]
          const s = r >= 0 ? rowModels[r] : -1
          if (s < 0) out[p] = 0
          else if (!connectable[s]) out[p] = primaryHashes[s]
          else {
            const wx = bx + (p >> 8)
            const wz = bz + ((p >> 4) & SECTION_MASK)
            const wy = by + (p & SECTION_MASK)
            out[p] = connectedHash(slots[s], (dx, dy, dz) => slotAt(wx + dx, wy + dy, wz + dz), headers)
          }
        }
        return true
      }
      if (binding.cellRows) {
        const cellRows = binding.cellRows
        let any = false
        for (let p = 0; p < SECTION_VOL; p++) {
          const r = cellRows[p]
          const s = r >= 0 ? rowModels[r] : -1
          if (s < 0) {
            out[p] = 0
            continue
          }
          any = true
          if (!connectable[s]) {
            out[p] = primaryHashes[s]
          } else {
            const wx = bx + (p >> 8)
            const wz = bz + ((p >> 4) & SECTION_MASK)
            const wy = by + (p & SECTION_MASK)
            out[p] = connectedHash(slots[s], (dx, dy, dz) => slotAt(wx + dx, wy + dy, wz + dz), headers)
          }
        }
        return any
      }
      return false
    },
    materialAt(tile, wx, wy, wz) {
      const b = bindings.get(tile.key)
      const r = b ? tileRowAt(b, sectionCell(wx & SECTION_MASK, wy & SECTION_MASK, wz & SECTION_MASK)) : -1
      const slot = r >= 0 ? rowModels[r] : -1
      return slot >= 0 ? slotNames[slot] : undefined
    },
  }
}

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
      project: (tiles, patch, id = 1, environment) =>
        this.project(tiles, patch, { doc, units, layer, bindings }, id, environment),
    }
  }

  private project(
    tiles: Iterable<SectionTile>,
    patch: Update,
    { doc, units, layer, bindings }: Context,
    id: number,
    environment?: Project["scene"]["environment"],
  ): ProjectionResult {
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

    const tileMap = new Map<string, SectionTile>()
    for (const tile of tiles) tileMap.set(tile.key, tile)
    return {
      count,
      warnings,
      stats: {
        ...patch.stats,
        chunks: boundChunks,
        changed: patch.changed.length + patch.removed.length,
        meshed: boundChunks,
      },
      scene: createJavaSceneSource({
        id,
        environment,
        bounds: computeTilesBounds(tileMap.values()),
        tiles: tileMap,
        textureKey: "java:" + this.textureSet.catalog.models.length,
        textureSet: this.textureSet,
        bindings: tileBindings,
        rowModels,
        slots: this.slots,
        headers: this.pack.models.headers,
        slotNames: this.slots.map((a) => a.id),
      }),
    }
  }

  dispose() {
    this.slots = []
    this.ids.clear()
  }
}
