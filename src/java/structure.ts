import { gunzipSync } from "fflate"
import { defineBuilding } from "../scene/building.ts"
import type { Material, Palette, Point, SchematicGrid } from "../scene/types.ts"
import { MAX_CELLS } from "../voxel/raster.ts"
import { shortBlockId } from "./color.ts"

export interface SchematicOptions {
  namespace?: string
  anchor?: "center" | "min"
  crop?: readonly [number, number, number, number, number, number]
  replace?: Record<string, string>
}

// Only extract the block volume. Skip metadata and entities without materializing
// a second tree of NBT objects. Sponge v2 and v3 differ in the root and Blocks.
function readBlocks(bytes: Uint8Array) {
  const limit = 128 * 1024 * 1024
  const input = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  if (bytes.length < 10) throw Error(".schem 文件不完整")
  const zipped = input.getUint16(0) === 0x1f8b
  const length = zipped ? input.getUint32(bytes.length - 4, true) : bytes.length
  if (length > limit) throw Error(".schem 解压后超过 128 MiB，请先切分为单座建筑")
  const data = zipped ? gunzipSync(bytes) : bytes
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength)
  const decoder = new TextDecoder()
  const fields = new Map<string, number>()
  const palette = new Map<number, string>()
  let stream: Uint8Array | undefined
  let cursor = 0
  function take(n: number) {
    const start = cursor
    cursor += n
    if (n < 0 || cursor > data.length) throw Error(".schem 的 NBT 数据不完整")
    return start
  }
  function string() {
    const length = view.getUint16(take(2))
    const start = take(length)
    return decoder.decode(data.subarray(start, cursor))
  }
  function count() {
    const n = view.getInt32(take(4))
    if (n < 0 || n > data.length - cursor) throw Error(".schem 数组长度无效")
    return n
  }
  function visit(type: number, path: string, depth: number) {
    if (depth > 64) throw Error(".schem 嵌套过深")
    if (type === 10) {
      for (let t = data[take(1)]; t; t = data[take(1)]) {
        const key = string()
        if ((path === "Palette" || path === "Blocks.Palette") && t === 3) {
          const index = view.getInt32(take(4))
          if (index < 0 || index > 65535 || palette.has(index)) throw Error(".schem 方块索引无效")
          palette.set(index, key)
        } else visit(t, !depth && key === "Schematic" ? "" : path ? path + "." + key : key, depth + 1)
      }
    } else if (type === 9) {
      const child = data[take(1)]
      const n = count()
      for (let i = 0; i < n; i++) visit(child, "-", depth + 1)
    } else if (type === 7 || type === 11 || type === 12) {
      const start = take(count() * (type === 7 ? 1 : type === 11 ? 4 : 8))
      if (type === 7 && (path === "BlockData" || path === "Blocks.Data"))
        stream = data.subarray(start, cursor)
    } else if (type === 8) take(view.getUint16(take(2)))
    else if (type === 2) fields.set(path, view.getUint16(take(2)))
    else if (type === 3) fields.set(path, view.getInt32(take(4)))
    else if (type === 1 || type === 4 || type === 5 || type === 6) take(type === 1 ? 1 : type === 5 ? 4 : 8)
    else throw Error(".schem 包含未知 NBT 类型 " + type)
  }
  if (data[take(1)] !== 10) throw Error("需要 Sponge .schem 文件")
  string()
  visit(10, "", 0)
  const size: Point = [fields.get("Width") ?? 0, fields.get("Height") ?? 0, fields.get("Length") ?? 0]
  if (
    ![2, 3].includes(fields.get("Version") ?? 0) ||
    size.some((n) => n <= 0 || n > 65535) ||
    !palette.size ||
    !stream
  )
    throw Error("需要含方块表与数据的 Sponge v2/v3 .schem 文件")
  return { size, palette, stream: stream as Uint8Array }
}

// A small offline palette. Common swatches use the same hues as the Java pack.
// prettier-ignore
const colors: Record<string, string> = {
  red_terracotta: "8f3d2f", black_terracotta: "251710", white_terracotta: "d2b2a1", cyan_terracotta: "575b5b",
  gray_terracotta: "3a2a24", brown_terracotta: "4d3324", light_gray_terracotta: "876b62", orange_terracotta: "a25426",
  green_terracotta: "4c532a", lime_terracotta: "687635", yellow_terracotta: "ba8523", pink_terracotta: "a24e4f",
  blue_terracotta: "4a3c5b", light_blue_terracotta: "726d8a", purple_terracotta: "764656", magenta_terracotta: "96586d",
  spruce_log: "4a331b", spruce_wood: "3c2712", oak_log: "7b613a", oak_wood: "715834", birch_log: "dbd8cf", birch_wood: "e0dfdb",
  jungle_log: "69502a", jungle_wood: "57451a", acacia_log: "766053", acacia_wood: "696258",
  coarse_dirt: "7d5a3f", dark_prismarine: "355f4e", prismarine_bricks: "66ada1", red_sandstone: "bb641f",
  coal_block: "121111", nether_wart_block: "750403", red_nether_bricks: "4a080a", polished_granite: "9c6d5c",
  white: "e5e3dc", orange: "db7024", magenta: "be43af", light_blue: "59adcf", yellow: "ecc334",
  lime: "82b431", pink: "e98db0", gray: "474c50", light_gray: "a5a5a0", cyan: "26838e", purple: "8041b3",
  blue: "414996", brown: "755033", green: "586e27", red: "aa3831", black: "242328",
  dark_oak: "49311c", oak: "af8954", birch: "d2bf84", spruce: "795735", jungle: "ad7851", acacia: "b25e39",
  cherry: "e9bbb5", mangrove: "833a37", sand: "e2d29c", sandstone: "e2d39f", terracotta: "a55f48",
  quartz: "e8e4dc", smooth_quartz: "f0eee6", snow: "eff8fb", stone: "8a8985", stone_brick: "82817d",
  cobblestone: "787878", andesite: "939393", granite: "a47764", bricks: "ad5c47", brick: "ad5c47",
  iron: "d2d5d6", gold: "f6d342", water: "4499cc", glass: "a5d7ea", dirt: "866144", grass: "799b44",
  deepslate: "48494c", obsidian: "221d33", blackstone: "3f383e", nether_brick: "46252b", prismarine: "68a596",
}

function material(state: string): Material {
  const name = shortBlockId(state)
  const id = name.split("[")[0].replace(/^stripped_/, "")
  const family = [id, id.split("_").slice(0, 2).join("_"), id.split("_")[0]].find((key) =>
    Object.hasOwn(colors, key),
  )
  const hue = family && colors[family]
  const m: Material = { name, java: state, color: "#" + (hue ?? "93918c"), texture: 0.38 }
  if (id.endsWith("_leaves") || id === "vine")
    Object.assign(m, { color: id === "spruce_leaves" ? "#2e4c2e" : "#537c31", pattern: "leaf" })
  else if (/^(barrier|light|structure_void)$/.test(id)) m.opacity = 0
  else if (id.includes("glass")) Object.assign(m, { pattern: "glass", opacity: 0.5 })
  else if (id === "water") Object.assign(m, { pattern: "water", opacity: 0.78 })
  else if (/(lantern|glowstone|torch|shroomlight)$/.test(id))
    Object.assign(m, { color: "#ffe29a", glow: 0.72 })
  else if (id.endsWith("_fence")) m.shape = "fence"
  else if (id.endsWith("_slab") && name.includes("type=bottom")) m.shape = "slab"
  else if (id.endsWith("_planks")) m.pattern = "plank"
  return m
}

function replaceState(source: string, replace: Record<string, string> = {}) {
  const name = shortBlockId(source)
  const base = name.split("[")[0]
  if (/^(cave_|void_)?air$/.test(base)) return
  const key = [source, name, "minecraft:" + base, base].find((k) => Object.hasOwn(replace, k))
  let value = key ? replace[key] : source
  const family = base.match(/_(stairs|slab|fence_gate|fence|wall|log|wood|leaves|door|trapdoor|pane)$/)?.[0]
  if (key && family && value.endsWith(family)) value += name.slice(base.length)
  if (!value.includes(":")) value = "minecraft:" + value
  if (!/^[a-z0-9_.-]+:[a-z0-9_./-]+(?:\[[a-z0-9_]+=[a-z0-9_-]+(?:,[a-z0-9_]+=[a-z0-9_-]+)*\])?$/.test(value))
    throw Error("无效的 .schem 方块状态 " + value)
  if (!/^minecraft:(cave_|void_)?air$/.test(value)) return value
}

/** Keep one sparse, shared voxel array for all placements. Air is transparent. */
export function defineSchematic(name: string, bytes: Uint8Array, options: SchematicOptions = {}) {
  const { size: full, palette: states, stream } = readBlocks(bytes)
  const [w, h, l] = full
  const bounds = options.crop ?? [0, 0, 0, w, h, l]
  if (
    bounds.length !== 6 ||
    !bounds.every(Number.isSafeInteger) ||
    full.some((n, i) => bounds[i] < 0 || bounds[i + 3] > n || bounds[i] >= bounds[i + 3])
  )
    throw Error("crop 需要源文件范围内的 [x0,y0,z0,x1,y1,z1]，不含上界")
  const [x0, y0, z0, x1, y1, z1] = bounds
  const size: Point = [x1 - x0, y1 - y0, z1 - z0]
  const palette: Palette = {}
  const keys: string[] = []
  const lookup = new Map<number, number>()
  // Only retain palette entries used inside the cropped region.
  let positions = new Uint32Array(1024),
    ids = new Uint16Array(1024)
  let blocks = 0,
    cursor = 0
  for (let i = 0; i < w * h * l; i++) {
    let index = 0
    for (let shift = 0; ; shift += 7) {
      if (shift > 14 || cursor >= stream.length) throw Error(".schem 的方块数据不完整或索引过大")
      const v = stream[cursor++]
      index |= (v & 127) << shift
      if (v < 128) break
    }
    let id = lookup.get(index)
    if (id === -1) continue
    const x = i % w,
      z = Math.floor(i / w) % l,
      y = Math.floor(i / (w * l))
    if (x < x0 || x >= x1 || y < y0 || y >= y1 || z < z0 || z >= z1) continue
    if (id === undefined) {
      const raw = states.get(index)
      if (raw === undefined) throw Error(".schem 方块表缺少索引 " + index)
      const state = replaceState(raw, options.replace)
      if (!state) {
        lookup.set(index, -1)
        continue
      }
      // '=' is reserved by the CLI's --bind key=value syntax.
      const key = state.replaceAll("=", ":")
      id = keys.push(key) - 1
      palette[key] = material(state)
      lookup.set(index, id)
    }
    if (blocks >= MAX_CELLS) throw Error("单个素材超过 " + MAX_CELLS + " 格，请使用 crop 裁剪")
    if (blocks === positions.length) {
      const next = new Uint32Array(blocks * 2),
        slots = new Uint16Array(blocks * 2)
      next.set(positions)
      slots.set(ids)
      positions = next
      ids = slots
    }
    positions[blocks] = x - x0 + size[0] * (z - z0 + size[2] * (y - y0))
    ids[blocks++] = id
  }
  if (cursor !== stream.length) throw Error(".schem 方块数量和尺寸不一致")
  if (!blocks) throw Error(".schem 范围内没有非空气方块")
  const grid: SchematicGrid = { size, keys, positions: positions.slice(0, blocks), ids: ids.slice(0, blocks) }
  const center: Point = [size[0] / 2, size[1] / 2, size[2] / 2]
  const anchor: Point = options.anchor === "min" ? center : [center[0] % 1, center[1], center[2] % 1]
  const building = defineBuilding({
    name,
    namespace: options.namespace,
    palette,
    fills: {
      structure: {
        name: "原貌方块",
        preview: keys[ids[0]],
        schematic: grid,
        apply({ uvw }) {
          const [x, y, z] = uvw.map((v, i) => Math.min(size[i] - 1, Math.floor(size[i] * v)))
          const pos = x + size[0] * (z + size[2] * y)
          let lo = 0,
            hi = blocks
          while (lo < hi) {
            const mid = (lo + hi) >>> 1
            if (grid.positions[mid] < pos) lo = mid + 1
            else hi = mid
          }
          if (grid.positions[lo] === pos) return keys[grid.ids[lo]]
        },
      },
    },
    build: () => [{ id: "blocks", kind: "box", center: anchor, size, fill: "structure" }],
  })
  return Object.assign(building, { size, blocks })
}
