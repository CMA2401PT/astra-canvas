import { ROOT } from "../scene/assembly.ts"
import type { Building } from "../scene/building.ts"
import type { Composition } from "../scene/document.ts"

/** The loader registers each definition once, even if it is re-exported by a packed entry. */
export type Units = Map<Building, string>

/** A picked leaf belongs to the nearest enclosing instance with a source file. */
export function locatePart(doc: Composition, units: Units, id: string) {
  for (let entry = doc.index.get(id); entry; entry = entry.parent) {
    const instance = entry.part.id
    const definition = doc.instances.get(instance)?.definition
    const file = definition && units.get(definition)
    if (file) return { instance, file }
  }
}

/** Unattached brush strokes and static projects use the entry's bindings. */
export function sourceFile(doc: Composition, units: Units, id = ROOT) {
  return (
    locatePart(doc, units, id)?.file ??
    locatePart(doc, units, ROOT)?.file ??
    [...units.values()].at(-1) ??
    "./scene.ts"
  )
}
