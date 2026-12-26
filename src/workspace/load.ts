import { createHash } from "node:crypto"
import { readFile, stat } from "node:fs/promises"
import { join, sep } from "node:path"
import { ROOT } from "../scene/assembly.ts"
import { isBuilding, type Source } from "../scene/building.ts"
import { composeProject, isolate, type Layer } from "../scene/document.ts"
import { bundle, threeModule } from "./bundle.ts"
import { app, inside, workspace } from "./paths.ts"
import type { Units } from "./sources.ts"

export type LoadedDocument = Awaited<ReturnType<typeof loadDocument>>
export const hash = (text: string) => createHash("sha256").update(text).digest("hex").slice(0, 24)

export async function stamps(files: string[]) {
  return (
    await Promise.all(
      files.map((f) =>
        stat(f).then(
          (s) => [s.mtimeMs, s.ctimeMs, s.size],
          () => "-",
        ),
      ),
    )
  ).join()
}
async function readLayer(path: string) {
  try {
    return await readFile(path, "utf8")
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e
  }
  return "{}"
}

export interface ViewOptions {
  seed?: number
  params?: Record<string, number>
  subtree?: string
  solo?: string
  defaults?: boolean
}
export async function loadDocument(
  dir: string,
  options: ViewOptions & { layer?: Layer } = {},
  inheritedLibrary?: string,
) {
  const layout = workspace(dir, inheritedLibrary)
  const { entry, layerPath } = layout
  const [source, runtime] = await Promise.all([
    bundle(entry, undefined, layout),
    bundle(entry, threeModule, layout),
  ])
  const module = await import("data:text/javascript;base64," + Buffer.from(runtime.text).toString("base64"))
  const base: Source = module.default
  const units: Units = module.__astraUnits
  if (!base || (!isBuilding(base) && (!base.scene || !base.palette || !base.fills)))
    throw Error(entry + " 需要默认导出建筑定义")
  const raw = options.layer
    ? JSON.stringify(options.layer)
    : options.defaults
      ? "{}"
      : await readLayer(layerPath)
  let layer: Layer = JSON.parse(raw)
  if (options.subtree) layer = { branch: { path: options.subtree, context: layer } }
  if (options.seed !== undefined || options.params) {
    if (!isBuilding(base)) throw Error("参数试验需要 defineBuilding 作品")
    const changes = (layer.changes ??= {})
    const root = changes[ROOT] ?? {}
    changes[ROOT] = {
      ...root,
      ...(options.seed !== undefined && { seed: options.seed }),
      controls: { ...("controls" in root ? root.controls : {}), ...options.params },
    }
  }
  const code = hash(source.text)
  const snapshot = { code, revision: hash(code + raw), layer, solo: options.solo }
  const files = [...source.files, layerPath, ...(layout.config ? [layout.config] : [])]
  const sources = source.files.filter(
    (file) => !file.split(sep).includes("node_modules") && !inside(join(app, "src"), file),
  )
  return {
    base,
    units,
    sources,
    layout,
    ...isolate(composeProject(base, layer), layer, options.solo),
    snapshot,
    js: source.text,
    files,
    stamp: await stamps(files),
  }
}
