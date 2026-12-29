import { mixHash } from "../geometry/math.ts"
import type { Bounds } from "../geometry/bounds.ts"
import type { Camera, Common, Environment, Fills, Leaf, Palette, Transform, Project } from "./types.ts"

export type Parameters = Record<string, number>
export interface Options {
  params?: Parameters
  seed?: number
  transform?: Transform
}
export interface Instance extends Options {
  kind: "instance"
  id: string
  name?: string
  hidden?: boolean
  building: Building
}
export type Node = Leaf | (Common & { kind: "group"; children: Node[] }) | Instance
export interface BuildContext {
  params: Readonly<Parameters>
  seed: number
  random(key: string | number): number
  seedFor(key: string | number): number
  place: typeof place
  measure(building: Building, options?: Options): Bounds
}
export interface Building {
  name: string
  /** Stable key for private materials and fills. Defaults to name. */
  namespace?: string
  seed?: number
  params?: Parameters
  /** Resolve controls before building, measuring or displaying them. Return only the keys checked. */
  normalize?(params: Readonly<Parameters>, seed: number): Parameters
  palette?: Palette
  fills?: Fills
  selection?: string
  cameras?: Camera[]
  environment?: Environment
  /** Reusable designs offered in the editor's insertion menu. */
  parcel?: { min?: number; max?: number }
  catalog?: Record<string, Building>
  build(context: BuildContext): Node[]
}
export type Source = Building | Project
export function isBuilding(s: Source): s is Building {
  return "build" in s && typeof s.build === "function"
}

export function defineBuilding(definition: Building): Building {
  if (!definition.name?.trim()) throw Error("建筑需要名称")
  if (definition.parcel && (definition.params?.width === undefined || definition.params.depth === undefined))
    throw Error("框选地块需要声明 width 和 depth 默认参数")
  return definition
}

export function place(
  id: string,
  building: Building,
  options: Options & { name?: string; hidden?: boolean } = {},
): Instance {
  return { ...options, id, building, kind: "instance" }
}

// 用键名派生种子，增删相邻决策不会影响其余位置的随机结果。
export function seedFor(seed: number, key: string | number) {
  let h = seed | 0
  const label = String(key)
  for (let i = 0; i < label.length; i++) h = Math.imul(h ^ label.charCodeAt(i), 0x01000193)
  return mixHash(h)
}

export function parameters(defaults: Parameters = {}, values: Parameters = {}, path = ""): Parameters {
  const result = { ...defaults, ...values }
  for (const [key, value] of Object.entries(result)) {
    if (!Object.hasOwn(defaults, key)) throw Error(path + " 未声明生成参数 " + key)
    if (!Number.isFinite(value)) throw Error(path + " 参数需要有限数 " + key)
  }
  return result
}
