import { existsSync, readFileSync } from "node:fs"
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from "node:path"
import { fileURLToPath } from "node:url"

export const app = fileURLToPath(new URL("../../", import.meta.url))
export const buildings = join(app, "buildings")
export interface Workspace {
  entry: string
  root: string
  library: string
  layerPath: string
  config?: string
}

export function inside(dir: string, file: string) {
  const rel = relative(dir, file)
  return rel !== ".." && !rel.startsWith(".." + sep) && !isAbsolute(rel)
}

/** Paths shared by the loader, the UI and CLI are module specifiers on every OS. */
export function modulePath(path: string) {
  return path.split(sep).join("/")
}

function findLibrary(start: string, fallback?: string) {
  for (let folder = start; ; folder = dirname(folder)) {
    const config = join(folder, "astra.json")
    if (existsSync(config)) {
      const spec = JSON.parse(readFileSync(config, "utf8"))
      if (typeof spec.library !== "string" || !spec.library.trim())
        throw Error(config + " 需指定 library 目录")
      return { library: resolve(folder, spec.library), config }
    }
    if (dirname(folder) === folder) break
  }
  return { library: resolve(fallback || process.env.ASTRA_LIBRARY || buildings) }
}

export function shared(library: string, query: string) {
  const file = resolve(library, query.slice(2))
  if (!inside(library, file)) throw Error("建筑库引用超出库的范围 " + query)
  return file
}

export function resolveInput(input: string) {
  return input.startsWith("@/") ? shared(findLibrary(process.cwd()).library, input) : resolve(input)
}

export function workspace(input: string, inheritedLibrary?: string): Workspace {
  const file = resolveInput(input)
  const entry = file.endsWith(".ts") ? file : join(file, "scene.ts")
  const root = dirname(entry),
    name = basename(entry, ".ts")
  // A project can point at a sibling library whose own buildings import one another via @/.
  const library = findLibrary(
    root,
    inheritedLibrary && inside(inheritedLibrary, root) ? inheritedLibrary : undefined,
  )
  return {
    entry,
    root,
    ...library,
    layerPath: join(root, name === "scene" ? "edits.json" : name + ".edits.json"),
  }
}

export function address(w: Workspace, file: string) {
  if (inside(w.library, file) && (!inside(w.library, w.root) || !inside(w.root, file)))
    return "@/" + modulePath(relative(w.library, file))
  return (inside(w.root, file) ? "./" : "") + modulePath(relative(w.root, file))
}
