import { ChunkRaster, type Tile } from "../voxel/chunks.ts"
import { map3 } from "../geometry/math.ts"
import type { LoadedDocument } from "../workspace/load.ts"
import { connectedState, projectMaterials, resolveMaterial, type Assignment } from "./bindings.ts"
import { catalog } from "./catalog.ts"
import { readBindings } from "./files.ts"
import { javaResources } from "./resources.ts"
import { DATA_VERSION, encodeSchematic, volumeOf, type Schematic } from "./sponge.ts"

// The fixed R3 state tables omit waterlogged. Restore the Java 26.3 default
// once per palette entry so readers need not guess missing properties.
const wet = /_coral(?:_wall_fan|_fan)?$|^(conduit|sea_pickle)$/
const dryFamilies =
  /(?:^|_)(bars|amethyst_bud|campfire|candle|chain|chest|dripleaf|fence|copper_grate|copper_lantern|leaves|pane|rail|lightning_rod|sculk_sensor|shelf|sign|slab|stairs|copper_golem_statue|trapdoor|wall)$/
const dryBlocks = new Set(
  `barrier resin_clump amethyst_cluster heavy_core pointed_dripstone dried_ghast ladder lantern soul_lantern glow_lichen light decorated_pot mangrove_propagule hanging_roots mangrove_roots scaffolding sculk_shrieker sulfur_spike big_dripleaf_stem sculk_vein`.split(
    " ",
  ),
)

export function javaState(a: Assignment, state: string) {
  const name = a.item.id.slice("minecraft:".length)
  if (name.endsWith("_leaves") && a.overrides.persistent === undefined)
    state = state.replace("persistent=false", "persistent=true")
  const properties = state ? state.split(",") : []
  if (!("waterlogged" in a.item.defaults)) {
    if (wet.test(name)) properties.push("waterlogged=true")
    else if (dryFamilies.test(name) || dryBlocks.has(name)) properties.push("waterlogged=false")
  }
  return a.item.id + (properties.length ? "[" + properties.sort().join(",") + "]" : "")
}

interface Entry {
  tile: Tile
  indices: Uint32Array
}
export function collectBlocks(
  entries: Entry[],
  slots: (Assignment | undefined)[],
  count: number,
  headers: Uint32Array,
): Schematic {
  // Keep the full design extent, even if an outer material is unbound.
  const min: [number, number, number] = [Infinity, Infinity, Infinity],
    max: [number, number, number] = [-Infinity, -Infinity, -Infinity]
  for (const {
    tile: { cells },
  } of entries) {
    for (let i = 0; i < cells.length; i += 5)
      for (let j = 0; j < 3; j++) {
        min[j] = Math.min(min[j], cells[i + j])
        max[j] = Math.max(max[j], cells[i + j])
      }
  }
  const size = map3((i) => max[i] - min[i] + 1)
  const [width, height, length] = size
  const volume = volumeOf(size)
  // A single numeric sort puts sparse writes into Sponge order without one
  // JS object per block. Each exact integer contains (linear position, row).
  const stride = slots.length
  if (!Number.isSafeInteger(volume * stride)) throw Error("材质与建筑尺寸过多，请分区导出")
  const sorted = new Float64Array(count)
  let n = 0
  for (const {
    tile: { cells },
    indices,
  } of entries)
    for (let i = 0; i < indices.length; i++) {
      const row = indices[i]
      if (!slots[row]) continue
      const x = cells[i * 5] - min[0],
        y = cells[i * 5 + 1] - min[1],
        z = cells[i * 5 + 2] - min[2]
      sorted[n++] = (x + width * (z + length * y)) * stride + row
    }
  sorted.sort()
  const positions = Uint32Array.from(sorted, (v) => Math.floor(v / stride))
  const ids = new Uint32Array(count)
  function at(x: number, y: number, z: number) {
    if (x < 0 || x >= width || y < 0 || y >= height || z < 0 || z >= length) return
    const index = x + width * (z + length * y)
    let lo = 0,
      hi = count
    while (lo < hi) {
      const mid = (lo + hi) >>> 1
      if (positions[mid] < index) lo = mid + 1
      else hi = mid
    }
    if (positions[lo] === index) return slots[sorted[lo] % stride]
  }

  const palette = new Map([["minecraft:air", 0]])
  const cache = slots.map(() => new Map<string, number>())
  for (let i = 0; i < count; i++) {
    const row = sorted[i] % stride
    const a = slots[row]!
    const pos = positions[i]
    const key = connectedState(
      a,
      (dx, dy, dz) =>
        at((pos % width) + dx, Math.floor(pos / (width * length)) + dy, (Math.floor(pos / width) % length) + dz),
      headers,
    )
    let id = cache[row].get(key)
    if (id === undefined) {
      const block = a.exact ?? javaState(a, key)
      id = palette.get(block) ?? palette.size
      palette.set(block, id)
      cache[row].set(key, id)
    }
    ids[i] = id
  }
  return { min, size, palette, positions, ids }
}

export async function exportSchematic(doc: LoadedDocument) {
  const [{ pack }, bindings] = await Promise.all([javaResources(), readBindings(doc)])
  const items = catalog(pack)
  const patch = new ChunkRaster().update(doc.project)
  if (!patch.count) throw Error("当前范围内没有可导出的体素")
  const entries: Entry[] = []
  const rows = projectMaterials(
    doc,
    doc.units,
    doc.snapshot.layer,
    bindings,
    patch.materials,
    patch.changed,
    (tile, indices) => entries.push({ tile, indices }),
  )
  let unbound = 0
  const slots = rows.map((row) => {
    if (!row.block) {
      unbound += row.count
      return
    }
    try {
      return resolveMaterial(items, row)
    } catch (e) {
      throw Error(row.file + " · " + row.key + " · " + (e as Error).message)
    }
  })
  const blocks = patch.count - unbound
  if (!blocks) throw Error("当前范围内没有已绑定的 Java 方块，请先打开「绑定」选材")
  const input = collectBlocks(entries, slots, blocks, pack.models.headers)
  const bytes = await encodeSchematic(input)
  const warnings = [...doc.warnings, ...patch.warnings]
  if (unbound) warnings.push(unbound + " 格未绑定，已留空")
  return {
    bytes,
    blocks,
    unbound,
    size: input.size,
    min: input.min,
    states: input.palette.size,
    dataVersion: DATA_VERSION,
    warnings,
  }
}
