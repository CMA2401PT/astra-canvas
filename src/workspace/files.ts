import { basename, dirname, join } from "node:path"
import type { LoadedDocument } from "./load.ts"
import { address } from "./paths.ts"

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
