import { readFilter } from "./filter.ts"
import { Assets, namespace } from "./assets.ts"
import { connectRoads } from "./roads.ts"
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
const MAX_DEPTH = 64
const FORBIDDEN_PATCH_KEYS = ["id", "kind", "children", "__proto__", "building"] as const

export interface Occurrence {
  definition: Building
  params: Record<string, number>
  seed: number
  checked?: Record<string, number>
}
export interface Expansion {
  project: Project
  instances: Map<string, Occurrence>
  warnings: string[]
  bounds: Bounds
  boxes: Map<string, Bounds>
  variants: Map<string, string>
}

function applyPatch(part: Part, patch?: Partial<Part>): Part {
  if (!patch) return part
  for (const forbidden of FORBIDDEN_PATCH_KEYS) {
    if (Object.hasOwn(patch, forbidden)) throw Error("不能通过修改层替换 " + forbidden)
  }
  const next = { ...part, ...structuredClone(patch) } as Part
  if (next.kind === "road" && "width" in patch && !("followWidth" in patch)) next.followWidth = false
  if (patch.transform) next.transform = { ...part.transform, ...patch.transform }
  if (part.params && patch.params) next.params = { ...part.params, ...patch.params }
  if (part.kind === "group" && next.kind === "group" && "controls" in patch)
    next.controls = { ...part.controls, ...patch.controls }
  return next
}

function assertLocalId(id: string) {
  if (!id || typeof id !== "string" || id === ROOT || id.includes("/") || id in Object.prototype)
    throw Error("无效的局部 ID " + id)
}

class Assembler {
  private readonly instances = new Map<string, Occurrence>()
  private readonly changed: Map<string, Partial<Part>>
  private readonly warnings: string[] = []
  private readonly assets = new Assets()
  private readonly seen = new Set<string>()
  private readonly variants = new Map<string, string>()
  private readonly painted = new Map<Part, string | undefined>()
  private linked = false
  private readonly layer: Layer
  private readonly stack: Occurrence[]

  constructor(layer: Layer, stack: Occurrence[]) {
    this.layer = layer
    this.stack = stack
    this.changed = new Map(Object.entries(layer.changes ?? {}))
  }

  run(source: Source): Expansion {
    let project: Project
    if (isBuilding(source)) {
      const root = this.expandInstance(place(ROOT, source), ROOT)
      project = {
        palette: this.assets.palette,
        fills: this.assets.fills,
        scene: {
          title: source.name,
          selection: source.selection ?? ROOT,
          seed: root.seed!,
          parts: [root],
          environment: source.environment,
          filter: source.filter,
          cameras: structuredClone(source.cameras ?? []),
        },
      }
      for (const item of this.layer.placements ?? []) {
        assertLocalId(item.id)
        const child = source.catalog?.[item.design]
        if (!child) {
          this.warnings.push("实例目录缺少 " + item.design)
          continue
        }
        root.children.push(this.expandInstance(place(item.id, child, item), item.id))
      }
    } else {
      const scene = structuredClone(source.scene)
      scene.parts = scene.parts.map((part) => this.visitStatic(part))
      project = { ...source, scene }
    }

    const { scene } = project
    if (this.layer.added) scene.parts.push(...structuredClone(this.layer.added).map((p) => this.visitStatic(p)))
    this.checkPainted(project)
    if (this.linked) connectRoads(scene.parts, this.warnings)
    const filter = this.layer.filter ?? scene.filter
    if (filter !== undefined) scene.filter = readFilter(filter)
    if (this.layer.cameras) scene.cameras = structuredClone(this.layer.cameras)
    for (const id of this.changed.keys()) this.warnings.push("修改对应的部件已不存在 " + id)

    const boxes = new Map<string, Bounds>()
    const bounds = boundsOf(scene.parts, undefined, boxes)
    if (!scene.cameras?.length && !this.layer.cameras) scene.cameras = [frameBounds(bounds)]
    return {
      project,
      instances: this.instances,
      warnings: this.warnings,
      bounds,
      boxes,
      variants: this.variants,
    }
  }

  private edit(part: Part, variant?: string): Part {
    if (this.seen.has(part.id)) throw Error("重复的部件 ID " + part.id)
    this.seen.add(part.id)
    const patch = this.changed.get(part.id)
    this.changed.delete(part.id)
    const value = applyPatch(part, patch)
    if (variant) this.variants.set(part.id, variant)
    const result = variant ? applyPatch(value, this.layer.variants?.[variant]?.[part.id]) : value
    if (result.kind === "road" && (result.start || result.end)) this.linked = true
    if (result.fill !== part.fill) this.painted.set(result, part.fill)
    return result
  }

  private expandInstance(node: Instance, id: string, parentVariant = ""): Group {
    const def = node.building
    if (!def?.build) throw Error(id + " 缺少建筑定义，请检查导入和循环引用")
    // 同一地块可能在不同楼型之间切换，按嵌套定义链隔离各自的编辑分支。
    const variant =
      id === ROOT ? "" : parentVariant + "/" + namespace(def).replaceAll("~", "~0").replaceAll("/", "~1")
    const group = this.edit(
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
      for (const key of Object.keys(group.controls)) {
        if (!Object.hasOwn(def.params ?? {}, key)) {
          this.warnings.push(id + " 的参数 " + key + " 在当前建筑中不存在，修改已保留")
          delete group.controls[key]
        }
      }
    }
    const seed = group.seed!
    if (!Number.isSafeInteger(seed)) throw Error(id + " 种子应为整数")
    const requested = parameters(def.params, group.controls, id)
    const checked = def.normalize?.(Object.freeze(requested), seed)
    const params = checked ? parameters(requested, checked, id) : requested
    if (checked) {
      for (const key of Object.keys(checked)) {
        if (params[key] !== requested[key])
          this.warnings.push(`${id} · ${def.name} 的 ${key} 从 ${requested[key]} 调整为 ${params[key]}`)
      }
    }
    group.controls = params
    if (
      this.stack.length >= MAX_DEPTH ||
      this.stack.some(
        (parent) =>
          parent.definition === def &&
          seed === parent.seed &&
          Object.keys(params).every((k) => params[k] === parent.params[k]),
      )
    )
      throw Error(
        "建筑循环引用或超过 64 层 " + [...this.stack.map((b) => b.definition.name), def.name].join(" → "),
      )

    const current = { definition: def, params, seed, checked }
    this.instances.set(id, current)
    const resolve = this.assets.scope(def)
    const prefix = id === ROOT ? "" : id + "/"

    this.stack.push(current)
    try {
      const nodes = def.build({
        seed,
        params: Object.freeze({ ...params }),
        place,
        random: (key) => seedFor(seed, key) / 4294967296,
        seedFor: (key) => seedFor(seed, key),
        measure: (building, options) => measureInner(building, options, this.stack),
      })
      if (!Array.isArray(nodes)) throw Error("build 应返回部件数组")
      group.children = nodes.map((child) => this.visitNode(child, prefix, resolve, variant))
      return group
    } catch (e) {
      throw Error(id + " (" + def.name + ") · " + (e instanceof Error ? e.message : String(e)))
    } finally {
      this.stack.pop()
    }
  }

  private visitNode(child: Node, prefix: string, resolve: (key: string) => string, variant: string): Part {
    assertLocalId(child.id)
    const path = prefix + child.id
    if (child.kind === "instance") return this.expandInstance(child, path, variant)
    const fill = child.fill && resolve(child.fill)
    if (child.kind === "group") {
      const { children, ...props } = child
      return this.edit(
        {
          ...structuredClone(props),
          id: path,
          fill,
          children: children.map((c) => this.visitNode(c, prefix, resolve, variant)),
        },
        variant,
      )
    }
    const part = { ...structuredClone(child), fill, id: path }
    // Authored references are local to the building. Studio overrides already use scene paths.
    if (prefix && part.kind === "road") {
      for (const link of [part.start, part.end]) if (link) link.junction = prefix + link.junction
    }
    return this.edit(part, variant)
  }

  private visitStatic(part: Part): Part {
    const output = this.edit(part)
    if (output.kind === "group") output.children = output.children.map((c) => this.visitStatic(c))
    return output
  }

  private checkPainted(project: Project) {
    for (const [part, original] of this.painted) {
      const key = part.fill
      if (key && key !== "air" && !Object.hasOwn(project.palette, key) && !Object.hasOwn(project.fills, key)) {
        this.warnings.push(part.id + " 当前缺少 " + key + "，已保留修改并使用原始填充")
        part.fill = original
      }
    }
  }
}

export function assemble(source: Source, layer: Layer = {}) {
  return new Assembler(layer, []).run(source)
}

function measureInner(def: Building, options: Options = {}, stack: Occurrence[]) {
  const { params: controls, seed, transform } = options
  const values = {
    ...(controls && { controls }),
    ...(seed !== undefined && { seed }),
    ...(transform && { transform }),
  }
  return new Assembler({ changes: { [ROOT]: values } }, stack).run(def).bounds
}

export function measure(def: Building, options?: Options) {
  return measureInner(def, options, [])
}

/** 取出建筑的原始定义，不烘焙父级变换或实例覆盖。 */
export function subtree(source: Source, path: string, layer: Layer = {}): Building {
  const occurrence = assemble(source, layer).instances.get(path)
  if (!occurrence) throw Error("找不到建筑实例 " + path)
  return occurrence.definition
}
