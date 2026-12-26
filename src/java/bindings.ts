import type { JavaItem } from "./catalog.ts"
import type { Composition, Layer } from "../scene/document.ts"
import { sourceFile, type Units } from "../workspace/sources.ts"
import type { Tile } from "../voxel/chunks.ts"
import { namespace } from "../scene/assets.ts"

export interface BindingRow {
  file: string
  building: string
  key: string
  name: string
  color: string
  shape: string
  count: number
  block?: string
  error?: string
}

export type Bindings = Record<string, Record<string, string>>
export interface Assignment {
  item: JavaItem
  id: string
  model: number
  state: string
  overrides: Record<string, string>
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

// Resolve ownership after compositing. A named private swatch travels with its
// definition. A shared visual swatch is interpreted by the building that used it.
export function projectMaterials(
  doc: Composition,
  units: Units,
  layer: Layer,
  bindings: Bindings,
  materials: string[],
  tiles: Iterable<Tile>,
  map?: (tile: Tile, indices: Uint32Array) => void,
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
    const ref = file + "\0" + key
    let index = rowIds.get(ref)
    if (index === undefined) {
      index = rows.length
      rowIds.set(ref, index)
      const m = doc.project.palette[id]
      const shape =
        m.shape ??
        (m.pattern === "glass"
          ? "glass"
          : m.pattern === "leaf"
            ? "leaves"
            : m.pattern === "water"
              ? "fluid"
              : m.glow && m.glow > 0.5
                ? "light"
                : "cube")
      rows.push({
        file,
        building: definitions.get(file)?.name ?? doc.project.scene.title,
        key,
        name: m.name,
        color: m.color,
        shape,
        count: 0,
        block: bindings[file]?.[key],
      })
    }
    cache.set(material, index)
    return index
  }
  for (const tile of tiles) {
    const { cells, sources } = tile
    const indices = map ? new Uint32Array(cells.length / 5) : undefined
    for (let i = 0; i < cells.length; i += 5) {
      let id = sources[cells[i + 4]]
      if (!id && doc.marks.size) {
        const mark = doc.marks.get(cells[i] + "," + cells[i + 1] + "," + cells[i + 2])
        if (mark !== undefined) id = layer.marks?.[mark].owner ?? ""
      }
      const row = lookup(id, cells[i + 3])
      rows[row].count++
      if (indices) indices[i / 5] = row
    }
    if (map && indices) map(tile, indices)
  }
  return rows
}

const sides = ["east", "south", "west", "north"]
// Explicit properties win. Only infer horizontal connections after all
// buildings, overrides and unbound cells have been composited.
export function connectedState(
  a: Assignment,
  at: (dx: number, dy: number, dz: number) => Assignment | undefined,
  headers: Uint32Array,
) {
  const shape = a.item.shape
  if (shape !== "fence" && shape !== "pane" && shape !== "wall") return a.state
  const props = { ...a.item.defaults }
  const top = shape === "wall" && at(0, 1, 0)
  const covered = top && headers[top.model * 4] === 1
  for (let i = 0; i < 4; i++) {
    const other = at(i === 0 ? 1 : i === 2 ? -1 : 0, 0, i === 1 ? 1 : i === 3 ? -1 : 0)
    const links =
      other &&
      ((other.item.shape === shape &&
        (shape !== "fence" ||
          (other.item.id === "minecraft:nether_brick_fence") ===
            (a.item.id === "minecraft:nether_brick_fence"))) ||
        (headers[other.model * 4] === 1 && other.item.shape !== "fluid" && other.item.shape !== "glass") ||
        (other.item.id.endsWith("_fence_gate") && shape !== "pane"))
    props[sides[i]] = shape === "wall" ? (links ? (covered ? "tall" : "low") : "none") : String(!!links)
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
