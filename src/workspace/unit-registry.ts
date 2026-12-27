import type { Building } from "../scene/building.ts"
import type { UnitVersion } from "../scene/assets.ts"

// Installed in the same ESM bundle once esbuild has completed its import graph.
declare const __astraUnitHashes: ReadonlyMap<string, string>

export const units = new Map<Building, string>()
const originals = new WeakMap<Building, Map<string, () => string | undefined>>()

// Reading descriptors avoids running getters during registration, even for
// buildings in a catalog which the scene never instantiates.
function own<T extends object, K extends keyof T>(object: T, key: K): T[K] | undefined {
  return Object.getOwnPropertyDescriptor(object, key)?.value
}

export function register(definition: Building, file: string) {
  if (!definition || units.has(definition)) return
  units.set(definition, file)
  const fills = own(definition, "fills")
  const build = own(definition, "build")
  if (!fills || typeof build !== "function") return

  // Snapshot the actual exports before an importer can replace the rule.
  const rules = new Map<string, () => string | undefined>()
  originals.set(definition, rules)
  for (const key of Object.keys(fills)) {
    const rule = own(fills, key)
    const apply = rule && own(rule, "apply")
    if (!rule || typeof apply !== "function") continue
    const name = own(rule, "name")
    const preview = own(rule, "preview")
    if (typeof name !== "string" || typeof preview !== "string") continue
    const params = own(rule, "params")
    rules.set(key, () => {
      if (
        own(definition, "build") !== build ||
        own(definition, "fills") !== fills ||
        own(fills, key) !== rule ||
        own(rule, "apply") !== apply ||
        own(rule, "name") !== name ||
        own(rule, "preview") !== preview ||
        own(rule, "params") !== params
      )
        return
      const version = __astraUnitHashes.get(file)
      if (version) return version + ":" + key
    })
  }
}

export const unitVersion: UnitVersion = (definition, key) => {
  return originals.get(definition)?.get(key)?.()
}
