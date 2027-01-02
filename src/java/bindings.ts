import type { JavaItem } from "./catalog.ts"
import type { Composition, Layer } from "../scene/document.ts"
import { sourceFile, type Units } from "../workspace/sources.ts"
import { SECTION_MASK, SECTION_SHIFT, SECTION_VOL, type SectionTile } from "../voxel/section.ts"
import { namespace } from "../scene/assets.ts"
import type { Matrix } from "../geometry/math.ts"
import type { Material } from "../scene/types.ts"

export interface BindingRow {
  file: string
  building: string
  key: string
  name: string
  color: string
  shape: string
  count: number
  block?: string
  imported?: boolean
  error?: string
}

export type Bindings = Record<string, Record<string, string>>
export interface Assignment {
  item: JavaItem
  id: string
  model: number
  state: string
  overrides: Record<string, string>
  exact?: string
}

export function stateKey(options: Record<string, string>) {
  return Object.keys(options)
    .sort()
    .map((k) => k + "=" + options[k])
    .join(",")
}
export function resolveBlock(items: JavaItem[], spec: string): Assignment {
  const match = /^(?:minecraft:)?([a-z0-9_]+)(?:\[([a-z0-9_=,]+)\])?$/.exec(spec)
  const item = match && items.find((b) => b.id === "minecraft:" + match[1])
  if (!item) throw Error("找不到可预览的 Java 方块 " + spec)
  const overrides: Record<string, string> = {}
  if (match[2])
    for (const option of match[2].split(",")) {
      const [key, value, ...more] = option.split("=")
      if (!value || more.length || !Object.hasOwn(item.defaults, key) || Object.hasOwn(overrides, key))
        throw Error("无效的方块属性 " + option)
      overrides[key] = value
    }
  const state = stateKey({ ...item.defaults, ...overrides })
  const model = item.states[state]
  if (!model) throw Error("无效或不可见的方块状态 " + spec)
  const key = stateKey(overrides)
  return { item, id: item.id + (key ? "[" + key + "]" : ""), model, state, overrides }
}

// Imported states can contain properties missing from the local render pack
// (notably waterlogged). Approximate only the preview, never the exported state.
export function resolveMaterial(items: JavaItem[], row: BindingRow): Assignment {
  if (!row.imported) return resolveBlock(items, row.block!)
  const exact = row.block!
  const [id, properties] = exact.split("[")
  const visible = id === "minecraft:grass" ? "minecraft:short_grass" : id
  const item =
    items.find((b) => b.id === visible) ?? items.find((b) => b.id === "minecraft:stone") ?? items[0]
  if (!item) throw Error("没有可用的 Java 方块预览模型")
  const props = { ...item.defaults }
  for (const pair of properties?.slice(0, -1).split(",") ?? []) {
    const [key, value] = pair.split("=")
    if (Object.hasOwn(props, key)) props[key] = value
  }
  const state = item.states[stateKey(props)] ? stateKey(props) : stateKey(item.defaults)
  return { item, id: exact, state, model: item.states[state], overrides: props, exact }
}

// Astra's positive yaw turns +Z towards +X, i.e. south towards east.
function orient(state: string, basis?: Matrix) {
  if (
    !basis ||
    !state.includes("[") ||
    basis[1][1] <= 0 ||
    basis[0][1] ||
    basis[2][1] ||
    basis[1][0] ||
    basis[1][2]
  )
    return state
  const quarters = (Math.atan2(basis[0][2], basis[2][2]) * 2) / Math.PI
  if (!Number.isInteger(quarters) || !quarters || basis[0][0] * basis[2][2] - basis[2][0] * basis[0][2] <= 0)
    return state
  const [id, props] = state.split("[")
  const turn = (value: string) => {
    const n = sides.indexOf(value)
    return n < 0 ? value : sides[(n - quarters + 4) % 4]
  }
  const output = props
    .slice(0, -1)
    .split(",")
    .map((pair) => {
      const [key, value] = pair.split("=")
      if (key === "axis" && quarters % 2 && value !== "y") return "axis=" + (value === "x" ? "z" : "x")
      if (key === "rotation" && /^\d+$/.test(value))
        return "rotation=" + ((Number(value) - 4 * quarters + 16) % 16)
      if (key === "shape" && id.endsWith("rail")) {
        const parts = value.split("_").map(turn)
        if (["east", "west"].includes(parts[0]) && ["north", "south"].includes(parts[1])) parts.reverse()
        return (
          "shape=" + parts.join("_").replace("west_east", "east_west").replace("south_north", "north_south")
        )
      }
      return turn(key) + "=" + turn(value)
    })
  return id + "[" + output.sort().join(",") + "]"
}

export interface TileBinding {
  tile: SectionTile
  /** 整块 4096 格共享同一个行号时直接记录，零数组分配。 */
  uniformRow?: number
  /** 单来源混合块：按 tile.mats[p] 索引到行号（-1 为空气）。 */
  matRows?: Int32Array
  /** 多来源或含手修标记的块：按 XZY 格下标直接给出行号（-1 为空气）。 */
  cellRows?: Int32Array
}

export function tileRowAt(binding: TileBinding, p: number): number {
  if (binding.uniformRow !== undefined) return binding.uniformRow
  if (binding.matRows) return binding.matRows[binding.tile.mats![p]]
  return binding.cellRows![p]
}

// Resolve ownership after compositing. A named private swatch travels with its
// definition. A shared visual swatch is interpreted by the building that used it.
export function projectMaterials(
  doc: Composition,
  units: Units,
  layer: Layer,
  bindings: Bindings,
  materials: string[],
  tiles: Iterable<SectionTile>,
  map?: (binding: TileBinding) => void,
) {
  const definitions = new Map([...units].map(([def, path]) => [path, def]))
  const privateFiles = new Map([...units].map(([def, path]) => [namespace(def), path]))
  const sources = new Map<string, Map<number, number>>()
  const owners = new Map<string, string>()
  const rows: BindingRow[] = []
  const rowIds = new Map<string, number>()
  function lookup(source: string, material: number) {
    let cache = sources.get(source)
    if (!cache) sources.set(source, (cache = new Map()))
    const known = cache.get(material)
    if (known !== undefined) return known
    const id = materials[material]
    const [scope, local] = id.split("::")
    let file = local && privateFiles.get(scope)
    if (!file) {
      file = owners.get(source)
      if (!file) owners.set(source, (file = sourceFile(doc, units, source)))
    }
    const key = local ?? id
    const m = doc.project.palette[id]
    const override = bindings[file]?.[key]
    const imported = !override && m.java ? orient(m.java, doc.index.get(source)?.pose.basis) : undefined
    const ref = file + "\0" + key + (imported ? "\0" + imported : "")
    let index = rowIds.get(ref)
    if (index === undefined) {
      index = rows.length
      rowIds.set(ref, index)
      const shape = inferSwatchShape(m)
      rows.push({
        file,
        building: definitions.get(file)?.name ?? doc.project.scene.title,
        key,
        name: m.name,
        color: m.color,
        shape,
        count: 0,
        block: override ?? imported,
        ...(imported && { imported: true }),
      })
    }
    cache.set(material, index)
    return index
  }
  const hasMarks = doc.marks.size > 0
  for (const tile of tiles) {
    const { matPalette, mats, srcPalette, srcs, sources: tileSources } = tile
    const mayHaveMark = hasMarks && tileSources.includes("")
    if (!mayHaveMark && !mats && !srcs) {
      const m = matPalette[0]
      if (m >= 0) {
        const row = lookup(tileSources[srcPalette[0]] ?? "", m)
        rows[row].count += SECTION_VOL
        if (map) map({ tile, uniformRow: row })
      }
      continue
    }
    if (!mayHaveMark && !srcs && mats) {
      const src = tileSources[srcPalette[0]] ?? ""
      const matRows = new Int32Array(matPalette.length).fill(-1)
      const counts = new Uint32Array(matPalette.length)
      for (let i = 0; i < matPalette.length; i++) {
        if (matPalette[i] >= 0) matRows[i] = lookup(src, matPalette[i])
      }
      for (let p = 0; p < SECTION_VOL; p++) counts[mats[p]]++
      for (let i = 0; i < matPalette.length; i++) {
        if (matRows[i] >= 0 && counts[i] > 0) rows[matRows[i]].count += counts[i]
      }
      if (map) map({ tile, matRows })
      continue
    }
    const bx = tile.sx << SECTION_SHIFT,
      by = tile.sy << SECTION_SHIFT,
      bz = tile.sz << SECTION_SHIFT
    const cellRows = map ? new Int32Array(SECTION_VOL).fill(-1) : undefined
    for (let p = 0; p < SECTION_VOL; p++) {
      const m = mats ? matPalette[mats[p]] : matPalette[0]
      if (m < 0) continue
      let id = tileSources[srcs ? srcPalette[srcs[p]] : srcPalette[0]] ?? ""
      if (!id && hasMarks) {
        const mark = doc.marks.get((bx + (p >> 8)) + "," + (by + (p & SECTION_MASK)) + "," + (bz + ((p >> 4) & SECTION_MASK)))
        if (mark !== undefined) id = layer.marks?.[mark].owner ?? ""
      }
      const row = lookup(id, m)
      rows[row].count++
      if (cellRows) cellRows[p] = row
    }
    if (map && cellRows) map({ tile, cellRows })
  }
  return rows
}

function inferSwatchShape(m: Material): string {
  if (m.shape) return m.shape
  if (m.pattern === "glass") return "glass"
  if (m.pattern === "leaf") return "leaves"
  if (m.pattern === "water") return "fluid"
  if (m.glow && m.glow > 0.5) return "light"
  return "cube"
}

function wallSideState(links: boolean, covered: boolean): string {
  if (!links) return "none"
  return covered ? "tall" : "low"
}

function canConnectHorizontally(
  self: Assignment,
  shape: string,
  other: Assignment | undefined,
  headers: Uint32Array,
): boolean {
  if (!other) return false
  if (other.item.shape === shape) {
    if (shape !== "fence") return true
    return (other.item.id === "minecraft:nether_brick_fence") === (self.item.id === "minecraft:nether_brick_fence")
  }
  if (headers[other.model * 4] === 1 && other.item.shape !== "fluid" && other.item.shape !== "glass") {
    return true
  }
  return other.item.id.endsWith("_fence_gate") && shape !== "pane"
}

const sides = ["east", "south", "west", "north"]
// Explicit properties win. Only infer horizontal connections after all
// buildings, overrides and unbound cells have been composited.
export function connectedState(
  a: Assignment,
  at: (dx: number, dy: number, dz: number) => Assignment | undefined,
  headers: Uint32Array,
) {
  if (a.exact) return a.state
  const shape = a.item.shape
  if (shape !== "fence" && shape !== "pane" && shape !== "wall") return a.state
  const props = { ...a.item.defaults }
  const top = shape === "wall" ? at(0, 1, 0) : undefined
  const covered = !!top && headers[top.model * 4] === 1
  for (let i = 0; i < 4; i++) {
    const dx = i === 0 ? 1 : i === 2 ? -1 : 0
    const dz = i === 1 ? 1 : i === 3 ? -1 : 0
    const links = canConnectHorizontally(a, shape, at(dx, 0, dz), headers)
    props[sides[i]] = shape === "wall" ? wallSideState(links, covered) : String(links)
  }
  if (shape === "wall") {
    const [e, s, w, n] = sides.map((k) => (a.overrides[k] ?? props[k]) !== "none")
    props.up = String(!!top || !((e && w && !s && !n) || (s && n && !e && !w)))
  }
  const key = stateKey({ ...props, ...a.overrides })
  return a.item.states[key] ? key : a.state
}

export function connectedModel(
  a: Assignment,
  at: (dx: number, dy: number, dz: number) => Assignment | undefined,
  headers: Uint32Array,
) {
  const key = connectedState(a, at, headers)
  return key === a.state ? a.model : a.item.states[key]
}

export function connectedHash(
  a: Assignment,
  at: (dx: number, dy: number, dz: number) => Assignment | undefined,
  headers: Uint32Array,
): number {
  const key = connectedState(a, at, headers)
  return a.item.hashes?.[key] ?? a.item.hashes?.[a.state] ?? 0
}
