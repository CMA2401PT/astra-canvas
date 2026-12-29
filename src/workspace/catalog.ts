import { open, readFile, readdir, realpath } from "node:fs/promises"
import { homedir } from "node:os"
import { basename, dirname, join, relative, resolve } from "node:path"
import { atomicWrite, isDirectory, isFile } from "./fs.ts"
import { coverExists, coverName } from "./covers.ts"
import { app, buildings, inside, modulePath, shared, type Workspace } from "./paths.ts"
import {
  isGenerator,
  isShared,
  searchCatalog,
  type AssetInfo,
  type CatalogItem,
  type FolderInfo,
  type ProjectGroup,
} from "./asset-info.ts"

export type { ProjectGroup } from "./asset-info.ts"
type KnownProject = { entry: string; title: string }

export function assetPath(entry: string) {
  return join(
    dirname(entry),
    basename(entry) === "scene.ts" ? "asset.json" : basename(entry, ".ts") + ".asset.json",
  )
}

async function prefix(entry: string) {
  const file = await open(entry, "r")
  try {
    const { buffer, bytesRead } = await file.read(Buffer.alloc(16384))
    return buffer.toString("utf8", 0, bytesRead)
  } finally {
    await file.close()
  }
}

// A partial or malformed sidecar must never promote a work or prevent opening it.
async function readInfo(entry: string): Promise<AssetInfo | undefined> {
  try {
    const { category, generator, tags, use, source, share, sample } = JSON.parse(await prefix(assetPath(entry)))
    if (typeof category !== "string" || !category.trim()) return
    if (tags !== undefined && (!Array.isArray(tags) || !tags.every((t) => typeof t === "string"))) return
    if ([use, source].some((v) => v !== undefined && typeof v !== "string")) return
    const info: AssetInfo = {
      category,
      ...(generator === true ? { generator: true } : {}),
      tags,
      use,
      source,
      share: share === true,
    }
    if (
      Array.isArray(sample?.size) &&
      sample.size.length === 3 &&
      sample.size.every((n: number) => Number.isSafeInteger(n) && n > 0) &&
      Array.isArray(sample.controls) &&
      sample.controls.every((key: unknown) => typeof key === "string")
    )
      info.sample = { size: sample.size, controls: sample.controls }
    return info
  } catch {
    return undefined
  }
}

async function readFolderInfo(folder: string): Promise<FolderInfo | undefined> {
  try {
    const { title, summary } = JSON.parse(await prefix(join(folder, "folder.json")))
    if (typeof title !== "string" || !title.trim()) return
    if (summary !== undefined && typeof summary !== "string") return
    return { title, ...(summary ? { summary } : {}) }
  } catch {
    return undefined
  }
}

export async function recordSample(entry: string, sample: NonNullable<AssetInfo["sample"]>) {
  const file = assetPath(entry)
  if (!(await readInfo(entry))) throw Error("请先在 " + file + " 填写素材类别 category")
  const source = await readFile(file, "utf8")
  const data = { ...JSON.parse(source), sample }
  const lines = Object.entries(data).map(
    ([key, value]) => "  " + JSON.stringify(key) + ": " + JSON.stringify(value),
  )
  await atomicWrite(file, "{\n" + lines.join(",\n") + "\n}\n", async () => {
    if ((await readFile(file, "utf8")) !== source) throw Error("素材说明已经修改，未写入样例")
  })
}

async function published(library: string, entry: string) {
  if ((await readInfo(entry))?.share) return true
  const root = library === buildings ? join(library, "shared") : library
  if (!inside(root, entry)) return false
  // A helper inside a shared scene is still private unless its author promotes it.
  for (let dir = dirname(dirname(entry)); inside(root, dir); dir = dirname(dir)) {
    if (await isFile(join(dir, "scene.ts"))) return false
    if (dir === root) break
  }
  return true
}

// JSON editing can only reference a directory advertised by this library. It cannot supply module code.
export async function checkImports(layout: Workspace, paths: string[] = []) {
  if (!Array.isArray(paths)) throw Error("imports 需要共享素材路径列表")
  if (!paths.length) return
  const root = await realpath(layout.library)
  const self = await realpath(layout.entry)
  for (const path of new Set(paths)) {
    if (
      typeof path !== "string" ||
      !path.startsWith("@/") ||
      path
        .slice(2)
        .split("/")
        .some((s) => !s || s.startsWith(".") || s.includes("\\") || s === "node_modules")
    )
      throw Error("请使用 @/ 开头的共享素材目录")
    const entry = join(shared(layout.library, path), "scene.ts")
    if (!(await isFile(entry))) throw Error("找不到共享素材 " + path)
    const actual = await realpath(entry)
    if (
      actual === self ||
      actual !== join(root, path.slice(2), "scene.ts") ||
      !(await published(layout.library, entry))
    )
      throw Error("该入口不能作为共享素材引入 " + path)
  }
}

// Read a short literal label, never import or evaluate a building for a menu.
async function label(entry: string) {
  const source = await prefix(entry)
  return (
    /defineSchematic\s*\(\s*(["'])([^"'\n]+)\1/.exec(source)?.[2] ??
    /(?:defineBuilding|importOBJ)\s*\([^{}]*\{(?:[^{}]|\{[^{}]*\})*?\bname\s*:\s*(["'])([^"'\n]+)\1/.exec(
      source,
    )?.[2] ??
    basename(dirname(entry))
  )
}

function ownerOf(rows: Map<string, ProjectGroup>, entry: string) {
  for (let folder = dirname(dirname(entry)); ; folder = dirname(folder)) {
    const parent = join(folder, "scene.ts")
    if (rows.get(parent) === "project" || rows.get(parent) === "library") return parent
    if (folder === dirname(folder)) return
  }
}

async function describe(
  rows: Map<string, ProjectGroup>,
  displayPath: (entry: string) => string,
  names = new Map<string, string>(),
) {
  const result: CatalogItem[] = []
  const entries = [...rows]
  for (let i = 0; i < entries.length; i += 24) {
    const batch = await Promise.all(
      entries.slice(i, i + 24).map(async ([entry, group]) => {
        const title = names.get(entry) ?? (await label(entry).catch(() => undefined))
        if (!title) return
        const owner = group === "child" ? ownerOf(rows, entry) : undefined
        return {
          entry,
          group,
          title,
          path: displayPath(entry),
          info: await readInfo(entry),
          owner: owner && displayPath(owner),
        }
      }),
    )
    for (const item of batch) if (item) result.push(item)
  }
  const titles = new Map(result.map(({ path, title }) => [path, title]))
  for (const item of result) if (item.owner) item.ownerTitle = titles.get(item.owner)
  return result
}

async function scan(
  rows: Map<string, ProjectGroup>,
  folder: string,
  group: ProjectGroup,
  folders?: Map<string, FolderInfo>,
) {
  const entries = await readdir(folder, { withFileTypes: true }).catch(() => [])
  const contains = entries.some((e) => e.name === "scene.ts" && e.isFile())
  if (contains) rows.set(join(folder, "scene.ts"), group)
  if (folders && entries.some((e) => e.name === "folder.json" && e.isFile())) {
    const meta = await readFolderInfo(folder)
    if (meta) folders.set(folder, meta)
  }
  for (const dir of entries) {
    if (!dir.isDirectory() || dir.name.startsWith(".") || dir.name === "node_modules") continue
    const child = join(folder, dir.name)
    const nested = contains ? "child" : group
    await scan(rows, child, child === join(buildings, "shared") ? "library" : nested, folders)
  }
}

/** The CLI and picker traverse the same directories and never execute a work just to find it. */
export async function listBuildings(root: string, library?: string, search?: string) {
  if (!(await isDirectory(root))) throw Error("找不到建筑目录 " + root)
  const rows = new Map<string, ProjectGroup>()
  await scan(rows, root, "project")
  const displayPath = (entry: string) => {
    const rel = modulePath(relative(library ?? root, dirname(entry)))
    return library ? "@/" + rel : rel || "."
  }
  if (search === undefined) return { root, buildings: [...rows.keys()].map(displayPath).sort() }
  const matches = searchCatalog(await describe(rows, displayPath), search).map(({ path, title }) => ({
    path,
    title,
  }))
  return { root, matches }
}

export async function findAssets(library: string, query: string, all = false, limit = 8) {
  if (!Number.isSafeInteger(limit) || limit < 1) throw Error("--limit 需要正整数")
  if (!(await isDirectory(library))) throw Error("找不到建筑库 " + library)
  const rows = new Map<string, ProjectGroup>()
  const folderMap = new Map<string, FolderInfo>()
  await scan(rows, library, library === buildings ? "project" : "library", folderMap)
  const folders: Record<string, FolderInfo> = {}
  for (const [dir, info] of folderMap) {
    if (inside(library, dir)) folders["@/" + modulePath(relative(library, dir))] = info
  }
  const items = await describe(rows, (entry) => "@/" + modulePath(relative(library, dirname(entry))))
  const scope = all ? items : items.filter(isShared)
  const results = searchCatalog(scope, query, folders)
  const terms = [...new Set(query.trim().split(/\s+/).filter(Boolean))]
  // A missing combination can still be assembled from separate pieces.
  const related =
    !results.length && terms.length > 1
      ? terms.slice(0, 8).map((term) => ({
          term,
          candidates: searchCatalog(scope, term, folders)
            .slice(0, Math.min(limit, 3))
            .map(({ path, title }) => ({ path, title })),
        }))
      : undefined
  const matches = results.slice(0, limit).map((item) => ({
    path: item.path,
    title: item.title,
    role: isShared(item) ? "共享" : item.group === "project" ? "作品" : "作品内",
    ...(isGenerator(item) ? { generator: true } : {}),
    owner: item.owner,
    ownerTitle: item.ownerTitle,
    category: item.info?.category,
    source: item.info?.source,
    tags: item.info?.tags,
    sample: item.info?.sample,
    use: item.info?.use,
  }))
  return {
    searched: scope.length,
    total: results.length,
    matches,
    related,
    next: results.length
      ? "对可信候选用 fit 路径 --size 宽,高,深 --param 名=值 试放。"
      : all
        ? "换用部件名或用途分别查找。未匹配到关键词不能说明需要从头写。"
        : "用 --all 查作品内的案例，或拆成构件分别检索。",
  }
}

export async function projectList(layout: Workspace, sources: string[], opened: KnownProject[]) {
  const rows = new Map<string, ProjectGroup>()
  const folderMap = new Map<string, FolderInfo>()
  const names = new Map(opened.map(({ entry, title }) => [entry, title]))
  // Only search dedicated collections and the active building, never a whole home directory.
  await scan(rows, buildings, "project", folderMap)
  await scan(rows, join(app, "projects"), "project", folderMap)
  for (const dir of await readdir(app, { withFileTypes: true })) {
    if (
      !dir.isDirectory() ||
      dir.name.startsWith(".") ||
      ["node_modules", "buildings", "projects", "out", "dist", "build"].includes(dir.name)
    )
      continue
    const root = join(app, dir.name)
    if (await isFile(join(root, "scene.ts"))) await scan(rows, root, "project", folderMap)
  }
  if (
    basename(layout.entry) === "scene.ts" &&
    !rows.has(layout.entry) &&
    !inside(layout.library, layout.root) &&
    layout.root !== homedir() &&
    dirname(layout.root) !== layout.root
  )
    await scan(rows, layout.root, "project", folderMap)
  for (const src of sources) if (basename(src) === "scene.ts" && !rows.has(src)) rows.set(src, "child")
  if (layout.library !== buildings) await scan(rows, layout.library, "library", folderMap)
  for (const { entry } of opened) if (!rows.has(entry)) rows.set(entry, "recent")
  const displayFolder = (path: string) =>
    inside(layout.library, path)
      ? "@/" + modulePath(relative(layout.library, path))
      : inside(app, path)
        ? modulePath(relative(app, path))
        : path
  const items = await describe(
    rows,
    (entry) => displayFolder(basename(entry) === "scene.ts" ? dirname(entry) : entry),
    names,
  )
  const folders: Record<string, FolderInfo> = {}
  for (const [dir, info] of folderMap) {
    folders[displayFolder(dir)] = info
  }
  await Promise.all(
    items.map(async (item) => {
      const name = coverName(item.entry)
      if (await coverExists(name)) item.preview = "covers/" + name
    }),
  )
  return { current: layout.entry, items, folders }
}

export async function projectEntry(input: unknown, layout: Workspace) {
  if (typeof input !== "string" || !input.trim() || input.includes("\0"))
    throw Error("请输入建筑目录或 scene.ts 路径")
  const path = input.trim()
  const file = path.startsWith("@/")
    ? shared(layout.library, path)
    : path.startsWith("~/")
      ? resolve(homedir(), path.slice(2))
      : resolve(path.startsWith("./") || path.startsWith("../") ? layout.root : app, path)
  const entry = file.endsWith(".ts") ? file : join(file, "scene.ts")
  if (!(await isFile(entry))) throw Error("找不到建筑入口 " + entry)
  return entry
}
