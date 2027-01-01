import { ChunkRaster } from "../voxel/chunks.ts"
import { SECTION_EDGE, SECTION_MASK, SECTION_SHIFT, SECTION_VOL, sectionCell } from "../voxel/section.ts"
import { map3 } from "../geometry/math.ts"
import type { LoadedDocument } from "../workspace/load.ts"
import {
  connectedState,
  projectMaterials,
  resolveMaterial,
  tileRowAt,
  type Assignment,
  type TileBinding,
} from "./bindings.ts"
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

export function collectBlocks(
  entries: TileBinding[],
  slots: (Assignment | undefined)[],
  count: number,
  headers: Uint32Array,
): Schematic {
  const min: [number, number, number] = [Infinity, Infinity, Infinity],
    max: [number, number, number] = [-Infinity, -Infinity, -Infinity]
  const bySection = new Map<string, TileBinding>()
  const bySy = new Map<number, Map<number, TileBinding[]>>()

  for (const entry of entries) {
    const { tile } = entry
    bySection.set(tile.key, entry)
    const bx = tile.sx << SECTION_SHIFT,
      by = tile.sy << SECTION_SHIFT,
      bz = tile.sz << SECTION_SHIFT
    if (!tile.mats) {
      min[0] = Math.min(min[0], bx)
      min[1] = Math.min(min[1], by)
      min[2] = Math.min(min[2], bz)
      max[0] = Math.max(max[0], bx + SECTION_EDGE - 1)
      max[1] = Math.max(max[1], by + SECTION_EDGE - 1)
      max[2] = Math.max(max[2], bz + SECTION_EDGE - 1)
    } else {
      const { mats, matPalette } = tile
      for (let p = 0; p < SECTION_VOL; p++) {
        if (matPalette[mats[p]] < 0) continue
        const x = bx + (p >> 8),
          y = by + (p & SECTION_MASK),
          z = bz + ((p >> 4) & SECTION_MASK)
        if (x < min[0]) min[0] = x
        if (y < min[1]) min[1] = y
        if (z < min[2]) min[2] = z
        if (x > max[0]) max[0] = x
        if (y > max[1]) max[1] = y
        if (z > max[2]) max[2] = z
      }
    }
    let zMap = bySy.get(tile.sy)
    if (!zMap) bySy.set(tile.sy, (zMap = new Map()))
    let xList = zMap.get(tile.sz)
    if (!xList) zMap.set(tile.sz, (xList = []))
    xList.push(entry)
  }

  const size = map3((i) => max[i] - min[i] + 1)
  const [width, , length] = size
  volumeOf(size)

  function at(x: number, y: number, z: number): Assignment | undefined {
    const entry = bySection.get((x >> SECTION_SHIFT) + "," + (y >> SECTION_SHIFT) + "," + (z >> SECTION_SHIFT))
    if (!entry) return
    const row = tileRowAt(entry, sectionCell(x, y, z))
    return row >= 0 ? slots[row] : undefined
  }

  const palette = new Map([["minecraft:air", 0]])
  const cache = slots.map(() => new Map<string, number>())
  const positions = new Uint32Array(count)
  const ids = new Uint32Array(count)
  let out = 0

  const sys = [...bySy.keys()].sort((a, b) => a - b)
  for (const sy of sys) {
    const zMap = bySy.get(sy)!
    const szs = [...zMap.keys()].sort((a, b) => a - b)
    for (const sz of szs) zMap.get(sz)!.sort((a, b) => a.tile.sx - b.tile.sx)
    const yStart = Math.max(min[1], sy << SECTION_SHIFT)
    const yEnd = Math.min(max[1], (sy << SECTION_SHIFT) + SECTION_EDGE - 1)
    for (let y = yStart; y <= yEnd; y++) {
      const ly = y & SECTION_MASK
      const yOffset = (y - min[1]) * length * width
      for (const sz of szs) {
        const xList = zMap.get(sz)!
        const zStart = Math.max(min[2], sz << SECTION_SHIFT)
        const zEnd = Math.min(max[2], (sz << SECTION_SHIFT) + SECTION_EDGE - 1)
        for (let z = zStart; z <= zEnd; z++) {
          const lz = z & SECTION_MASK
          const yzOffset = yOffset + (z - min[2]) * width
          const zShift = lz << 4
          for (const entry of xList) {
            const { tile } = entry
            const bx = tile.sx << SECTION_SHIFT
            const xStart = Math.max(min[0], bx)
            const xEnd = Math.min(max[0], bx + SECTION_EDGE - 1)
            if (entry.uniformRow !== undefined) {
              const row = entry.uniformRow
              const a = slots[row]
              if (!a) continue
              const needsConn = a.item.shape === "fence" || a.item.shape === "pane" || a.item.shape === "wall"
              if (!needsConn) {
                let id = cache[row].get(a.state)
                if (id === undefined) {
                  const block = a.exact ?? javaState(a, a.state)
                  id = palette.get(block) ?? palette.size
                  palette.set(block, id)
                  cache[row].set(a.state, id)
                }
                for (let x = xStart; x <= xEnd; x++) {
                  positions[out] = yzOffset + (x - min[0])
                  ids[out] = id
                  out++
                }
                continue
              }
            }
            for (let x = xStart; x <= xEnd; x++) {
              const p = ((x & SECTION_MASK) << 8) | zShift | ly
              const row = tileRowAt(entry, p)
              if (row < 0) continue
              const a = slots[row]
              if (!a) continue
              const key = connectedState(a, (dx, dy, dz) => at(x + dx, y + dy, z + dz), headers)
              let id = cache[row].get(key)
              if (id === undefined) {
                const block = a.exact ?? javaState(a, key)
                id = palette.get(block) ?? palette.size
                palette.set(block, id)
                cache[row].set(key, id)
              }
              positions[out] = yzOffset + (x - min[0])
              ids[out] = id
              out++
            }
          }
        }
      }
    }
  }
  return {
    min,
    size,
    palette,
    positions: out === count ? positions : positions.subarray(0, out),
    ids: out === count ? ids : ids.subarray(0, out),
  }
}

export async function exportSchematic(doc: LoadedDocument) {
  const [{ pack }, bindings] = await Promise.all([javaResources(), readBindings(doc)])
  const items = catalog(pack)
  const patch = new ChunkRaster().update(doc.project)
  if (!patch.count) throw Error("当前范围内没有可导出的体素")
  const entries: TileBinding[] = []
  const rows = projectMaterials(
    doc,
    doc.units,
    doc.snapshot.layer,
    bindings,
    patch.materials,
    patch.changed,
    (binding) => entries.push(binding),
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
