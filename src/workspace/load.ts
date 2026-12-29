import { createHash } from "node:crypto"
import { readFile } from "node:fs/promises"
import { join, sep } from "node:path"
import { ROOT } from "../scene/assembly.ts"
import { isBuilding, type Source } from "../scene/building.ts"
import { composeProject, isolate, type Layer } from "../scene/document.ts"
import { bundle, threeModule } from "./bundle.ts"
import { checkImports } from "./catalog.ts"
import { BundleInputs } from "./unit-versions.ts"
import type { UnitVersion } from "../scene/assets.ts"
import { fileStamp } from "./fs.ts"
import { app, inside, workspace } from "./paths.ts"
import type { Units } from "./sources.ts"

export type LoadedDocument = Awaited<ReturnType<typeof loadDocument>>
export const hash = (text: string) => createHash("sha256").update(text).digest("hex").slice(0, 24)

export async function stamps(files: string[]) {
  return (await Promise.all(files.map(fileStamp))).join("|")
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
  const inputs = new BundleInputs()
  await inputs.observe(layerPath)
  const raw = options.layer
    ? JSON.stringify(options.layer)
    : options.defaults
      ? "{}"
      : await readLayer(layerPath)
  let layer: Layer = JSON.parse(raw)
  await checkImports(layout, layer.imports)
  const [browserBundle, nodeBundle] = await Promise.all([
    bundle(entry, undefined, layout, inputs, layer.imports),
    bundle(entry, threeModule, layout, inputs, layer.imports),
    layout.config && inputs.observe(layout.config),
  ])
  const module = await import("data:text/javascript;base64," + Buffer.from(nodeBundle.text).toString("base64"))
  const entrySource: Source = module.default
  const units: Units = module.__astraUnits
  const unitVersion: UnitVersion | undefined = module.__astraVersion
  if (!entrySource || (!isBuilding(entrySource) && (!entrySource.scene || !entrySource.palette || !entrySource.fills)))
    throw Error(entry + " 需要默认导出建筑定义")
  if (layer.imports?.length && !isBuilding(entrySource)) throw Error("加入素材需要 defineBuilding 作品")
  if (options.subtree) layer = { branch: { path: options.subtree, context: layer } }
  if (options.seed !== undefined || options.params) {
    if (!isBuilding(entrySource)) throw Error("参数试验需要 defineBuilding 作品")
    const changes = (layer.changes ??= {})
    const root = changes[ROOT] ?? {}
    changes[ROOT] = {
      ...root,
      ...(options.seed !== undefined && { seed: options.seed }),
      controls: { ...("controls" in root ? root.controls : {}), ...options.params },
    }
  }
  const code = hash(browserBundle.text)
  const snapshot = { code, revision: hash(code + raw), layer, solo: options.solo }
  const files = [...browserBundle.files, layerPath, ...(layout.config ? [layout.config] : [])]
  const projectFiles = browserBundle.files.filter(
    (file) => !file.split(sep).includes("node_modules") && !inside(join(app, "src"), file),
  )
  return {
    base: entrySource,
    units,
    unitVersion,
    sources: projectFiles,
    layout,
    ...isolate(composeProject(entrySource, layer), layer, options.solo),
    snapshot,
    js: browserBundle.text,
    files,
    stamp: inputs.stamp(files),
  }
}
