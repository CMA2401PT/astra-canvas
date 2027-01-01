import { strFromU8, unzipSync, type Unzipped } from "fflate"

export interface JavaModels {
  headers: Uint32Array
  fast: Float32Array
  refs: Uint32Array
  quads: Float32Array
  atlas: Uint8Array
  surfaces: Uint8Array
  info: { side: number; layers: number; atlasWidth: number; atlasHeight: number }
  fragments?: Record<number, { offset: number[]; model: number }[]>
}

export interface JavaBlock {
  id: string
  model: number
  color: string
  /** Keys are full, alphabetically ordered state strings. The empty key means no properties. */
  states: Record<string, number>
  /** Exact u32 hashes matching assets/states.bin for each state key. */
  hashes?: Record<string, number>
  defaults: Record<string, string>
}

export interface JavaPack {
  models: JavaModels
  blocks: JavaBlock[]
}

export interface JavaBundle extends JavaPack {
  /** 原始 assets/* 文件集合，供渲染引擎直接装载完整材质与状态映射。 */
  assets: Record<string, Uint8Array>
}

export const modelFiles = [
  "headers.bin",
  "fast.bin",
  "quad-references.bin",
  "quad-records.bin",
  "atlas-color.bin",
  "surface-layers.bin",
  "textures-info.json",
]

export function decodeModels(files: Unzipped): JavaModels {
  function read(name: string) {
    const data = files["assets/" + name]
    if (!data?.length) throw Error("Java 模型资源缺少 " + name)
    return data
  }
  function words(name: string, stride: number) {
    const data = read(name)
    if (data.byteLength % stride) throw Error("Java 模型记录长度无效 " + name)
    return data.byteOffset % 4 ? data.slice() : data
  }
  function ints(name: string) {
    const bytes = words(name, 16)
    return new Uint32Array(bytes.buffer, bytes.byteOffset, bytes.byteLength / 4)
  }
  function floats(name: string, stride: number) {
    const bytes = words(name, stride)
    return new Float32Array(bytes.buffer, bytes.byteOffset, bytes.byteLength / 4)
  }
  const info = JSON.parse(strFromU8(read("textures-info.json")))
  const atlas = read("atlas-color.bin")
  const surfaces = read("surface-layers.bin")
  if (
    atlas.length !== 4 * info.atlasWidth * info.atlasHeight ||
    surfaces.length < 4 * info.side ** 2 * info.layers
  )
    throw Error("Java 方块贴图尺寸不匹配")
  return {
    headers: ints("headers.bin"),
    fast: floats("fast.bin", 64),
    refs: ints("quad-references.bin"),
    quads: floats("quad-records.bin", 112),
    atlas,
    surfaces,
    info,
    fragments: JSON.parse(strFromU8(files["fragments.json"])),
  }
}

export function decodePack(bytes: Uint8Array): JavaPack {
  const files = unzipSync(bytes)
  return { models: decodeModels(files), blocks: JSON.parse(strFromU8(files["blocks.json"])) }
}

export function decodeBundle(bytes: Uint8Array): JavaBundle {
  const files = unzipSync(bytes)
  const assets: Record<string, Uint8Array> = {}
  for (const [name, data] of Object.entries(files)) {
    if (name.startsWith("assets/")) assets[name.slice(7)] = data
  }
  return { models: decodeModels(files), blocks: JSON.parse(strFromU8(files["blocks.json"])), assets }
}
