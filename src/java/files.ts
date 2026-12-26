import { randomUUID } from "node:crypto"
import { readFile, rename, writeFile, unlink } from "node:fs/promises"
import { basename, dirname, join } from "node:path"
import type { LoadedDocument } from "../workspace/load.ts"
import { address } from "../workspace/paths.ts"
import { palette } from "../scene/builtins.ts"
import { resolveBlock, type Bindings } from "./bindings.ts"
import { catalog } from "./catalog.ts"
import { javaResources } from "./resources.ts"

export function bindingPath(entry: string) {
  return join(dirname(entry), basename(entry) === "scene.ts" ? "java.json" : basename(entry, ".ts") + ".java.json")
}
export function buildingFiles(doc: LoadedDocument) {
  const files = new Map<string, string>()
  const units = new Set(doc.units.values())
  for (const src of doc.sources) {
    const file = address(doc.layout, src)
    if (units.has(file) || src === doc.layout.entry) files.set(file, src)
  }
  return files
}
async function read(file: string): Promise<Record<string, string>> {
  try {
    const data = JSON.parse(await readFile(file, "utf8"))
    if (
      !data ||
      typeof data !== "object" ||
      Array.isArray(data) ||
      Object.values(data).some((v) => typeof v !== "string")
    )
      throw Error("需要从材质键到 Java 方块名称的对象")
    return data
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return {}
    throw Error(file + " 绑定读取失败。" + (e as Error).message)
  }
}
export async function readBindings(doc: LoadedDocument): Promise<Bindings> {
  return Object.fromEntries(
    await Promise.all([...buildingFiles(doc)].map(async ([file, src]) => [file, await read(bindingPath(src))])),
  )
}

interface Change {
  file: string
  key: string
  block?: string
  previous?: string
}
export async function writeBinding(doc: LoadedDocument, change: Change) {
  const { file, key, block, previous } = change
  const src = buildingFiles(doc).get(file)
  if (!src) throw Error("建筑不在当前工程中")
  const def = [...doc.units].find(([, path]) => path === file)?.[0]
  const local = def?.palette ?? (src === doc.layout.entry ? doc.project.palette : {})
  if (
    typeof key !== "string" ||
    !key ||
    key.includes("::") ||
    key in Object.prototype ||
    (!Object.hasOwn(palette, key) && !Object.hasOwn(local, key))
  )
    throw Error("无效的建筑材质 " + key)
  if (block !== undefined && typeof block !== "string") throw Error("需要 Java 方块名称")
  const id = block === undefined ? undefined : resolveBlock(catalog((await javaResources()).pack), block).id
  const path = bindingPath(src)
  const lock = path + ".lock"
  const tmp = path + "." + randomUUID() + ".tmp"
  // A library can be shared by separate studio processes and command-line agents.
  await writeFile(lock, String(process.pid), { flag: "wx" }).catch((e) => {
    if (e.code === "EEXIST") throw Error("其他窗口正在保存绑定，请重试。" + lock)
    throw e
  })
  try {
    const data = await read(path)
    if (data[key] !== previous) throw Error("此绑定已被修改。请重新打开绑定面板")
    if (id === undefined) delete data[key]
    else data[key] = id
    await writeFile(tmp, JSON.stringify(data, null, 2) + "\n", { flag: "wx" })
    await rename(tmp, path)
    return { file, key, block: id, path }
  } finally {
    await unlink(tmp).catch(() => {})
    await unlink(lock)
  }
}
