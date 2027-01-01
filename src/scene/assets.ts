import type { Building } from "./building.ts"
import type { Fill, Fills, Palette } from "./types.ts"
import { palette as builtin, fills as defaults } from "./builtins.ts"

type Scope = (key: string) => string
export type UnitVersion = (definition: Building, key: string) => string | undefined

// Each expansion creates fresh wrappers. Cache the underlying function and
// its private material scope separately from the displayed name.
interface Binding {
  apply: Fill["apply"]
  palette?: Palette
  owner?: Building
  key?: string
}
const bindings = new WeakMap<Fill, Binding>()

export function fillBinding(rule?: Fill): Binding | undefined {
  if (rule) return bindings.get(rule) ?? { apply: rule.apply }
}

export function namespace(def: Building) {
  return def.namespace ?? def.name
}

/** Bind material references in their defining file, including the result of each
 * procedural fill. Asset IDs stay stable when instances are reordered or culled. */
export class Assets {
  readonly palette: Palette = { ...builtin }
  readonly fills: Fills = { ...defaults }
  private scopes = new Map<Building, Scope>()
  private owners = new Map<string, Building>()

  scope(def: Building): Scope {
    const previous = this.scopes.get(def)
    if (previous) return previous
    const owner = namespace(def)
    if (!owner || owner.includes("::")) throw Error("无效的素材命名空间 " + owner)
    const reserve = (key: string) => {
      if (!key || key === "air" || key.includes("::") || key in Object.prototype)
        throw Error(def.name + " 的素材名称无效 " + key)
      const id = owner + "::" + key
      if (this.owners.has(id))
        throw Error(id + " 重名，请给不同建筑指定不同的 namespace，或检查填充与材质是否同名")
      this.owners.set(id, def)
      return id
    }
    const materials = new Map<string, string>(),
      rules = new Map<string, string>()
    for (const [key, m] of Object.entries(def.palette ?? {})) {
      const id = reserve(key)
      materials.set(key, id)
      this.palette[id] = m
    }
    function lookup(key: string) {
      if (materials.has(key)) return materials.get(key)!
      if (key === "air" || Object.hasOwn(builtin, key)) return key
      throw Error(def.name + " 未定义材质 " + key)
    }
    for (const [key, fn] of Object.entries(def.fills ?? {})) {
      const id = reserve(key)
      this.fills[id] = {
        ...fn,
        ...(fn.schematic && { schematic: { ...fn.schematic, keys: fn.schematic.keys.map(lookup) } }),
        preview: lookup(fn.preview),
        ...(fn.columnSpans && {
          columnSpans(x, z, params) {
            const spans = fn.columnSpans!(x, z, params)
            if (!spans) return spans
            let mapped: [number, number, string?][] | undefined
            for (let i = 0; i < spans.length; i++) {
              const s = spans[i]
              if (s[2] !== undefined) {
                mapped ??= spans.slice() as [number, number, string?][]
                mapped[i] = [s[0], s[1], lookup(s[2])]
              }
            }
            return mapped ?? spans
          },
        }),
        apply(sample) {
          const output = fn.apply(sample)
          return output === undefined ? undefined : lookup(output)
        },
      }
      bindings.set(this.fills[id], { apply: fn.apply, palette: def.palette, owner: def, key })
      rules.set(key, id)
    }
    const resolve = (key: string) =>
      rules.get(key) ?? materials.get(key) ?? (Object.hasOwn(defaults, key) ? key : lookup(key))
    this.scopes.set(def, resolve)
    return resolve
  }
}
