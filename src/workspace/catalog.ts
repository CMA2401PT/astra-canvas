import { open, readdir, stat } from "node:fs/promises"
import { homedir } from "node:os"
import { basename, dirname, join, relative, resolve } from "node:path"
import { app, buildings, inside, modulePath, shared, type Workspace } from "./paths.ts"

export type ProjectGroup = "project" | "child" | "library" | "recent"
type KnownProject = { entry: string; title: string }

// Read a short literal label, never import or evaluate a building for a menu.
async function label(entry: string) {
  const file = await open(entry, "r")
  try {
    const { buffer, bytesRead } = await file.read(Buffer.alloc(16384))
    const source = buffer.toString("utf8", 0, bytesRead)
    return (
      /(?:defineBuilding|importOBJ)\s*\([^{}]*\{(?:[^{}]|\{[^{}]*\})*?\bname\s*:\s*(["'])([^"'\n]+)\1/.exec(
        source,
      )?.[2] ?? basename(dirname(entry))
    )
  } finally {
    await file.close()
  }
}

async function scan(rows: Map<string, ProjectGroup>, folder: string, group: ProjectGroup) {
  const entries = await readdir(folder, { withFileTypes: true }).catch(() => [])
  const contains = entries.some((e) => e.name === "scene.ts" && e.isFile())
  if (contains) rows.set(join(folder, "scene.ts"), group)
  for (const dir of entries) {
    if (!dir.isDirectory() || dir.name.startsWith(".") || dir.name === "node_modules") continue
    const child = join(folder, dir.name)
    const nested = contains && group === "project" ? "child" : group
    await scan(rows, child, child === join(buildings, "shared") ? "library" : nested)
  }
}

/** The CLI and picker traverse the same directories and never execute a work just to find it. */
export async function listBuildings(root: string, library?: string, search?: string) {
  if (!(await stat(root).catch(() => undefined))?.isDirectory()) throw Error("找不到建筑目录 " + root)
  const rows = new Map<string, ProjectGroup>()
  await scan(rows, root, "project")
  const entries = [...rows.keys()].map((entry) => {
    const rel = modulePath(relative(library ?? root, dirname(entry)))
    return { entry, path: library ? "@/" + rel : rel || "." }
  })
  entries.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0))
  if (search === undefined) return { root, buildings: entries.map((item) => item.path) }
  const query = search.trim().toLowerCase()
  const matches = []
  for (const { entry, path } of entries) {
    const title = await label(entry)
    if ((title + " " + path).toLowerCase().includes(query)) matches.push({ path, title })
  }
  return { root, matches }
}

export async function projectList(layout: Workspace, sources: string[], opened: KnownProject[]) {
  const rows = new Map<string, ProjectGroup>()
  const names = new Map(opened.map(({ entry, title }) => [entry, title]))
  // Only search dedicated collections and the active building, never a whole home directory.
  await scan(rows, buildings, "project")
  await scan(rows, join(app, "projects"), "project")
  for (const dir of await readdir(app, { withFileTypes: true })) {
    if (
      !dir.isDirectory() ||
      dir.name.startsWith(".") ||
      ["node_modules", "buildings", "projects", "out", "dist", "build"].includes(dir.name)
    )
      continue
    const root = join(app, dir.name)
    if (
      await stat(join(root, "scene.ts")).then(
        (s) => s.isFile(),
        () => false,
      )
    )
      await scan(rows, root, "project")
  }
  if (
    basename(layout.entry) === "scene.ts" &&
    !rows.has(layout.entry) &&
    !inside(layout.library, layout.root) &&
    layout.root !== homedir() &&
    dirname(layout.root) !== layout.root
  )
    await scan(rows, layout.root, "project")
  for (const src of sources) if (basename(src) === "scene.ts" && !rows.has(src)) rows.set(src, "child")
  if (layout.library !== buildings) await scan(rows, layout.library, "library")
  for (const { entry } of opened) if (!rows.has(entry)) rows.set(entry, "recent")
  const items = []
  for (const [entry, group] of rows) {
    const path = basename(entry) === "scene.ts" ? dirname(entry) : entry
    const title = names.get(entry) ?? (await label(entry).catch(() => undefined))
    if (!title) continue
    items.push({
      group,
      entry,
      title,
      path: inside(layout.library, path)
        ? "@/" + modulePath(relative(layout.library, path))
        : inside(app, path)
          ? modulePath(relative(app, path))
          : path,
    })
  }
  return { current: layout.entry, items }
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
  if (
    !(await stat(entry).then(
      (s) => s.isFile(),
      () => false,
    ))
  )
    throw Error("找不到建筑入口 " + entry)
  return entry
}
