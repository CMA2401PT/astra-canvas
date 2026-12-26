import { Assets, namespace } from "./assets.ts"
import { boundsOf, frameBounds, type Bounds } from "../geometry/bounds.ts"
import {
  isBuilding,
  parameters,
  place,
  seedFor,
  type Building,
  type Instance,
  type Node,
  type Options,
  type Source,
} from "./building.ts"
import type { Layer } from "./document.ts"
import type { Group, Part, Project } from "./types.ts"

export const ROOT = "$root"
export interface Occurrence {
  definition: Building
  params: Record<string, number>
  seed: number
}
export interface Expansion {
  project: Project
  instances: Map<string, Occurrence>
  warnings: string[]
  bounds: Bounds
  boxes: Map<string, Bounds>
  variants: Map<string, string>
}

function applyPatch(part: Part, patch?: Partial<Part>) {
  if (!patch) return part
  for (const forbidden of ["id", "kind", "children", "__proto__", "generator", "building"]) {
    if (Object.hasOwn(patch, forbidden)) throw Error("不能通过修改层替换 " + forbidden)
  }
  const next = { ...part, ...structuredClone(patch) } as Part
  if (patch.transform) next.transform = { ...part.transform, ...patch.transform }
  if (patch.params) next.params = { ...part.params, ...patch.params }
  if (part.kind === "group" && next.kind === "group" && "controls" in patch)
    next.controls = { ...part.controls, ...patch.controls }
  return next
}

function checkLocal(id: string) {
  if (!id || typeof id !== "string" || id === ROOT || id.includes("/") || id in Object.prototype)
    throw Error("无效的局部 ID " + id)
}

function expand(source: Source, layer: Layer, stack: Occurrence[]): Expansion {
  const instances = new Map<string, Occurrence>(),
    changed = new Map(Object.entries(layer.changes ?? {}))
  const warnings: string[] = [],
    assets = new Assets()
  const seen = new Set<string>()
  const variants = new Map<string, string>()
  const painted = new Map<Part, string | undefined>()
  function edit(part: Part, variant?: string) {
    if (seen.has(part.id)) throw Error("重复的部件 ID " + part.id)
    seen.add(part.id)
    const patch = changed.get(part.id)
    changed.delete(part.id)
    const value = applyPatch(part, patch)
    if (variant) variants.set(part.id, variant)
    const result = variant ? applyPatch(value, layer.variants?.[variant]?.[part.id]) : value
    if (result.fill !== part.fill) painted.set(result, part.fill)
    return result
  }
  function instance(node: Instance, id: string, parentVariant = ""): Group {
    const def = node.building
    if (!def?.build) throw Error(id + " 缺少建筑定义，请检查导入和循环引用")
    // The same lot may alternate between different designs. Keep edits in
    // a separate branch for each chain of nested building definitions.
    const variant =
      id === ROOT ? "" : parentVariant + "/" + namespace(def).replaceAll("~", "~0").replaceAll("/", "~1")
    const group = edit(
      {
        kind: "group",
        id,
        children: [],
        name: node.name ?? def.name,
        transform: node.transform,
        hidden: node.hidden,
        controls: parameters(def.params, node.params, id),
        seed: node.seed ?? def.seed ?? 1,
      },
      variant,
    ) as Group
    if (variant && group.controls) {
      for (const key of Object.keys(group.controls))
        if (!Object.hasOwn(def.params ?? {}, key)) {
          warnings.push(id + " 的参数 " + key + " 在当前建筑中不存在，修改已保留")
          delete group.controls[key]
        }
    }
    const params = (group.controls = parameters(def.params, group.controls, id))
    const seed = group.seed!
    if (!Number.isSafeInteger(seed)) throw Error(id + " 种子应为整数")
    if (
      stack.length >= 64 ||
      stack.some(
        (parent) =>
          parent.definition === def &&
          seed === parent.seed &&
          Object.keys(params).every((k) => params[k] === parent.params[k]),
      )
    )
      throw Error("建筑循环引用或超过 64 层 " + [...stack.map((b) => b.definition.name), def.name].join(" → "))
    const current = { definition: def, params, seed }
    instances.set(id, current)
    const resolve = assets.scope(def)
    const prefix = id === ROOT ? "" : id + "/"
    function visit(child: Node): Part {
      checkLocal(child.id)
      const path = prefix + child.id
      if (child.kind === "instance") return instance(child, path, variant)
      const fill = child.fill && resolve(child.fill)
      if (child.kind === "group") {
        const { children, ...props } = child
        return edit({ ...structuredClone(props), id: path, fill, children: children.map(visit) }, variant)
      }
      return edit({ ...structuredClone(child), fill, id: path }, variant)
    }
    stack.push(current)
    try {
      const nodes = def.build({
        seed,
        params: Object.freeze({ ...params }),
        place,
        random: (key) => seedFor(seed, key) / 4294967296,
        seedFor: (key) => seedFor(seed, key),
        measure: (building, options) => measureInner(building, options, stack),
      })
      if (!Array.isArray(nodes)) throw Error("build 应返回部件数组")
      group.children = nodes.map(visit)
      return group
    } catch (e) {
      throw Error(id + " (" + def.name + ") · " + (e instanceof Error ? e.message : String(e)))
    } finally {
      stack.pop()
    }
  }
  function visitStatic(p: Part): Part {
    const output = edit(p)
    if (output.kind === "group") output.children = output.children.map(visitStatic)
    return output
  }
  let project: Project
  if (isBuilding(source)) {
    const root = instance(place(ROOT, source), ROOT)
    project = {
      palette: assets.palette,
      fills: assets.fills,
      scene: {
        title: source.name,
        selection: source.selection ?? ROOT,
        seed: root.seed!,
        parts: [root],
        environment: source.environment,
        cameras: structuredClone(source.cameras ?? []),
      },
    }
    for (const item of layer.placements ?? []) {
      checkLocal(item.id)
      const child = source.catalog?.[item.design]
      if (!child) {
        warnings.push("实例目录缺少 " + item.design)
        continue
      }
      root.children.push(instance(place(item.id, child, item), item.id))
    }
  } else {
    const scene = structuredClone(source.scene)
    scene.parts = scene.parts.map(visitStatic)
    project = { ...source, scene }
  }
  const scene = project.scene
  if (layer.added) scene.parts.push(...structuredClone(layer.added).map(visitStatic))
  for (const [part, original] of painted) {
    const key = part.fill
    if (key && key !== "air" && !Object.hasOwn(project.palette, key) && !Object.hasOwn(project.fills, key)) {
      warnings.push(part.id + " 当前缺少 " + key + "，已保留修改并使用原始填充")
      part.fill = original
    }
  }
  if (layer.cameras) scene.cameras = structuredClone(layer.cameras)
  for (const id of changed.keys()) warnings.push("修改对应的部件已不存在 " + id)
  const boxes = new Map<string, Bounds>()
  const bounds = boundsOf(scene.parts, undefined, boxes)
  if (!scene.cameras?.length && !layer.cameras) scene.cameras = [frameBounds(bounds)]
  return { project, instances, warnings, bounds, boxes, variants }
}

export function assemble(source: Source, layer: Layer = {}) {
  return expand(source, layer, [])
}
function measureInner(def: Building, options: Options = {}, stack: Occurrence[]) {
  const { params: controls, seed, transform } = options
  const values = {
    ...(controls && { controls }),
    ...(seed !== undefined && { seed }),
    ...(transform && { transform }),
  }
  return expand(def, { changes: { [ROOT]: values } }, stack).bounds
}
export function measure(def: Building, options?: Options) {
  return measureInner(def, options, [])
}

/** Pick the original building definition, without baking its parent pose or overrides. */
export function subtree(source: Source, path: string, layer: Layer = {}): Building {
  const occurrence = assemble(source, layer).instances.get(path)
  if (!occurrence) throw Error("找不到建筑实例 " + path)
  return occurrence.definition
}
