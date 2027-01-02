import { readFile } from "node:fs/promises"
import { existsSync } from "node:fs"
import { join } from "node:path"
import { strFromU8, strToU8, unzipSync, zipSync } from "fflate"
import { linearToSrgb, SRGB_TO_LINEAR_LUT, srgbToLinear } from "./color.ts"
import { app } from "../workspace/paths.ts"
import { decodeModels, modelFiles, type JavaBlock, type JavaModels, type JavaPack } from "./models.ts"

// tables.zip, BNS2. Each SNM1 value points to a name tree and a leaf.
// Edges are concatenated from root to leaf to recover the Java properties.
function javaNames(bytes: Uint8Array, visit: (hash: number, id: string, props: string) => void) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  let pos = 0
  const u16 = (i: number) => view.getUint16(i, true)
  const u32 = (i: number) => view.getUint32(i, true)
  function take(n: number) {
    const start = pos
    pos += n
    if (pos > bytes.length) throw Error("Java 方块名称表不完整")
    return start
  }
  function text(n: number) {
    const start = take(n)
    return strFromU8(bytes.subarray(start, start + n))
  }
  if (text(4) !== "BNS2") throw Error("不支持的 Java 方块名称表")
  const edges = text(u32(take(4)))
  pos = Math.ceil(pos / 4) * 4
  const size = u32(take(4))
  if (text(4) !== "SNM1") throw Error("不支持的 Java 方块索引")
  const count = u32(take(4))
  if (u32(take(4)) !== 0x04040404 || size !== 12 + 8 * count) throw Error("Java 方块索引格式有误")
  const hashes = take(4 * count)
  const indices = take(4 * count)
  const trees = Array.from({ length: u16(take(2)) }, () => {
    const id = text(u16(take(2)))
    const length = u32(take(4))
    if (length % 10) throw Error("方块状态表无效 " + id)
    pos = Math.ceil(pos / 4) * 4
    return { id, base: take(length), length }
  })
  for (let i = 0; i < count; i++) {
    const entry = u32(indices + 4 * i)
    const { id, base, length } = trees[entry >>> 16]
    let node = entry & 0xffff
    let props = ""
    for (let depth = 0; node !== 0xffff; depth++) {
      if (node * 10 >= length || depth * 10 >= length) throw Error("方块状态索引无效 " + id)
      const p = base + node * 10
      props = edges.slice(u16(p), u16(p + 2)) + props
      node = depth ? u16(p + 8) : u16(p + 4) ^ 0xffff
    }
    visit(u32(hashes + 4 * i), id, props)
  }
}

function stateKey(properties: string) {
  return properties.slice(1, -1).replaceAll('"', "").split(",").sort().join(",")
}

const encodeByte = (v: number) => Math.round(255 * linearToSrgb(v))

// 部分资源包会给自带彩色的树叶叠加通用绿色滤镜，这里用原始像素还原。
function intrinsicLeaves({ headers, fast, info, surfaces }: JavaModels, model: number) {
  if (headers[model * 4] !== 3) return
  const size = info.side ** 2 * 4
  const base = headers[model * 4 + 1] * 4
  for (let face = 0; face < 6; face++) {
    const p = base + face * 16
    const start = fast[p + 6] * size
    if (start < 0 || fast[p + 8] === 1) continue
    let n = 0
    const rgb = [0, 0, 0]
    for (let i = start; i < start + size; i += 4) {
      if (surfaces[i + 3] < 26) continue
      for (let c = 0; c < 3; c++) rgb[c] += SRGB_TO_LINEAR_LUT[surfaces[i + c]]
      n++
    }
    if (!n) continue
    for (let c = 0; c < 3; c++) {
      fast[p + 8 + c] = 1
      fast[p + 12 + c] = encodeByte(rgb[c] / n) / 255
    }
  }
}

// 简化面已烘焙 sRGB 代表色；通用网格按线性光加权采样贴图区域并忽略透明像素。
function swatch(models: JavaModels, model: number) {
  const { headers, fast, quads, refs, atlas, info } = models
  const { atlasWidth: w, atlasHeight: h } = info
  const mesh = headers[4 * model] === 2
  const offset = headers[4 * model + 1]
  const count = headers[4 * model + 2]
  const rgb = [0, 0, 0]
  let weight = 0
  for (let face = 0; face < count; face++) {
    if (!mesh) {
      if (face === 2) continue
      const p = offset * 4 + face * 16
      for (let c = 0; c < 3; c++) rgb[c] += srgbToLinear(fast[p + 12 + c])
      weight++
      continue
    }
    const q = 28 * refs[(offset + face) * 4 + 2]
    const x0 = Math.round(quads[q + 16] * w),
      y0 = Math.round(quads[q + 17] * h)
    const width = Math.round(quads[q + 18] * w),
      height = Math.round(quads[q + 19] * h)
    for (let y = y0; y < y0 + height; y++)
      for (let x = x0; x < x0 + width; x++) {
        const p = (y * w + x) * 4
        const alpha = atlas[p + 3] / 255
        if (!alpha) continue
        for (let c = 0; c < 3; c++) rgb[c] += SRGB_TO_LINEAR_LUT[atlas[p + c]] * quads[q + 20 + c] * alpha
        weight += alpha
      }
  }
  return (
    "#" +
    rgb
      .map((v) =>
        encodeByte(v / (weight || 1))
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
  )
}

function indexBlocks(models: JavaModels, states: Uint8Array, names: Uint8Array, defaults: Record<string, string>) {
  const data = new DataView(states.buffer, states.byteOffset, states.byteLength)
  const byHash = new Map<number, number>()
  for (let i = 0; i < states.length; i += 8) byHash.set(data.getUint32(i, true), data.getUint32(i + 4, true))
  const entries = new Map<string, { states: Record<string, number>; hashes: Record<string, number> }>()
  javaNames(names, (hash, id, props) => {
    const model = byHash.get(hash) ?? 0
    if (model * 4 >= models.headers.length) throw Error("方块模型编号越界 " + id)
    let entry = entries.get(id)
    if (!entry) entries.set(id, (entry = { states: {}, hashes: {} }))
    const key = stateKey(props)
    entry.states[key] = model
    entry.hashes[key] = hash
  })
  const blocks: JavaBlock[] = []
  for (const [id, { states, hashes }] of entries) {
    const key = stateKey(defaults[id] ?? "[]")
    const model = states[key]
    if (!model) continue
    if (id === "minecraft:cherry_leaves" || id === "minecraft:pale_oak_leaves")
      for (const m of new Set(Object.values(states))) intrinsicLeaves(models, m)
    const props = Object.fromEntries(key ? key.split(",").map((pair) => pair.split("=")) : [])
    blocks.push({ id, states, hashes, defaults: props, model, color: swatch(models, model) })
  }
  if (!blocks.length) throw Error("Java 方块名和材质表不匹配")
  return blocks.sort((a, b) => a.id.localeCompare(b.id))
}

function resourceFolder() {
  const folders = [process.env.ASTRA_JAVA_ASSETS, join(app, ".astra/java")]
  for (const folder of folders) {
    if (!folder || !existsSync(join(folder, "tables.zip"))) continue
    if (existsSync(join(folder, "default-materials.zip")) || existsSync(join(folder, "render.zip"))) return folder
  }
  throw Error(
    "未找到 Java 资源。请将配套的 default-materials.zip（或 render.zip）与 tables.zip 放入 .astra/java，或设置 ASTRA_JAVA_ASSETS 指向资源目录。",
  )
}

async function readMaterials(folder: string) {
  const standalone = join(folder, "default-materials.zip")
  if (existsSync(standalone)) return readFile(standalone)
  const bundle = await readFile(join(folder, "render.zip"))
  const packName = "browser-materials/default-materials.zip"
  const material = unzipSync(bundle, { filter: (f) => f.name === packName })[packName]
  if (!material) throw Error("render.zip 缺少 " + packName)
  return material
}

async function load(folder: string) {
  const [material, tables] = await Promise.all([readMaterials(folder), readFile(join(folder, "tables.zip"))])
  const keep = new Set(
    [
      ...modelFiles,
      "atlas-normals.bin",
      "atlas-specular.bin",
      "surface-normals.bin",
      "surface-specular.bin",
      "states.bin",
      "catalog.json",
    ].map((name) => "assets/" + name),
  )
  const files = unzipSync(material, { filter: (f) => keep.has(f.name) })
  const { models: catalog } = JSON.parse(strFromU8(files["assets/catalog.json"]))
  const fragments: JavaModels["fragments"] = {}
  for (let i = 0; i < catalog.length; i++) if (catalog[i].fragments) fragments[i] = catalog[i].fragments
  files["fragments.json"] = strToU8(JSON.stringify(fragments))
  const models = decodeModels(files)
  const java = unzipSync(tables, {
    filter: (f) => f.name === "java_hash_to_block.bin" || f.name === "java_default_properties.json",
  })
  const blocks = indexBlocks(
    models,
    files["assets/states.bin"],
    java["java_hash_to_block.bin"],
    JSON.parse(strFromU8(java["java_default_properties.json"])),
  )
  const fastCopy = new Uint8Array(models.fast.byteLength)
  fastCopy.set(new Uint8Array(models.fast.buffer, models.fast.byteOffset, models.fast.byteLength))
  files["assets/fast.bin"] = fastCopy
  let bytes: Uint8Array | undefined
  return {
    pack: { models, blocks },
    get bytes() {
      return (bytes ??= zipSync({ ...files, "blocks.json": strToU8(JSON.stringify(blocks)) }, { level: 2 }))
    },
  }
}

type Resources = { pack: JavaPack; bytes: Uint8Array }
let cache: { folder: string; loaded: Promise<Resources> } | undefined

export async function javaResources(): Promise<Resources> {
  const folder = resourceFolder()
  if (cache?.folder !== folder) {
    const loaded = load(folder).catch((e) => {
      if (cache?.folder === folder) cache = undefined
      throw Error("无法加载 Java 方块资源 " + folder + "。" + e.message)
    })
    cache = { folder, loaded }
  }
  return cache.loaded
}
