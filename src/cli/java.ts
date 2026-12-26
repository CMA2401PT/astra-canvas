import { catalog, searchBlocks, type JavaItem } from "../java/catalog.ts"
import { projectMaterials, resolveBlock } from "../java/bindings.ts"
import { readBindings, writeBinding } from "../java/files.ts"
import { javaResources } from "../java/resources.ts"
import { loadDocument, type ViewOptions } from "../workspace/load.ts"
import { sourceFile } from "../workspace/sources.ts"
import { ChunkRaster } from "../voxel/chunks.ts"

export async function blocks(query?: string, shape?: string, color?: string, limit = "16") {
  const n = Number(limit)
  if (!Number.isSafeInteger(n) || n < 1) throw Error("--limit 需要正整数")
  const items = catalog((await javaResources()).pack)
  const matches = searchBlocks(items, { query, shape, color })
  const describe = ({ id, name, shape, color, defaults, states }: JavaItem) => {
    const properties: Record<string, Set<string>> = {}
    for (const state of Object.keys(states))
      for (const pair of state.split(",")) {
        const [k, v] = pair.split("=")
        if (k) (properties[k] ??= new Set()).add(v)
      }
    return {
      id,
      name,
      shape,
      color,
      defaults,
      properties: Object.fromEntries(Object.entries(properties).map(([k, v]) => [k, [...v].sort()])),
    }
  }
  return { total: matches.length, blocks: matches.slice(0, n).map(describe) }
}

export async function bindings(
  dir: string,
  options: ViewOptions,
  values: { bind?: string; unbind?: string; file?: string; missing?: boolean },
) {
  const doc = await loadDocument(dir, options)
  const data = await readBindings(doc)
  // A pack may re-export its root definition from another file. Bind where its cells originate.
  const file = values.file ?? sourceFile(doc, doc.units)
  if (values.file !== undefined && !Object.hasOwn(data, file)) throw Error("建筑不在当前工程中 " + file)
  if (values.bind !== undefined || values.unbind !== undefined) {
    if (values.bind !== undefined && values.unbind !== undefined) throw Error("请一次只修改一个绑定")
    if (options.subtree || options.solo || options.defaults || options.seed !== undefined || options.params)
      throw Error("请直接指定要写入的建筑文件，绑定由所有实例共享")
    const i = values.bind?.indexOf("=") ?? -1
    if (values.bind !== undefined && i < 1) throw Error("--bind 需要 材质键=方块名")
    const key = values.unbind ?? values.bind!.slice(0, i)
    return writeBinding(doc, { file, key, block: values.bind?.slice(i + 1), previous: data[file]?.[key] })
  }
  const items = catalog((await javaResources()).pack)
  const patch = new ChunkRaster().update(doc.project)
  const rows = projectMaterials(doc, doc.units, doc.snapshot.layer, data, patch.materials, patch.changed)
  const result = rows
    .filter((row) => !values.file || row.file === file)
    .map((row) => {
      if (row.block) {
        try {
          const value = resolveBlock(items, row.block)
          return { ...row, block: value.id }
        } catch (e) {
          return { ...row, error: (e as Error).message }
        }
      }
      const suggestions = searchBlocks(items, { preferShape: row.shape, color: row.color })
        .slice(0, 3)
        .map((i) => i.id)
      return { ...row, suggestions }
    })
  const missing = result.filter((row) => !row.block || "error" in row)
  return {
    total: result.length,
    missing: missing.length,
    unboundCells: missing.reduce((n, r) => n + r.count, 0),
    materials: values.missing ? missing : result,
  }
}
