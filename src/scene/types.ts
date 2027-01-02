import type { ColorFilter } from "./filter.ts"
import type {
  Camera,
  Common,
  Group,
  JunctionShape,
  Leaf,
  Part,
  Point,
  Point2,
  RoadLink,
  RoadShape,
  RoadSide,
  Sampling,
  Shape,
  TerrainColumn,
  TerrainFeature,
  TerrainShape,
  Transform,
} from "../geometry/types.ts"

export type {
  Camera,
  Common,
  Group,
  JunctionShape,
  Leaf,
  Part,
  Point,
  Point2,
  RoadLink,
  RoadShape,
  RoadSide,
  Sampling,
  Shape,
  TerrainColumn,
  TerrainFeature,
  TerrainShape,
  Transform,
}

export interface Material {
  name: string
  java?: string // source block state for imported schematics
  color: string // #rrggbb
  opacity?: number
  pattern?: "grain" | "brick" | "plank" | "tile" | "glass" | "metal" | "leaf" | "water"
  texture?: number // 0..1
  shape?: "cube" | "flower" | "fence" | "slab"
  glow?: number // 0..1
}
export type Palette = Record<string, Material>

export interface Sample {
  seed: number
  cell: Point // integer
  world: Point // center
  local: Point // in leaf space
  uvw: Point // normalized within local bounds
  part: Leaf
  params: Record<string, number>
  coverage: number
  along: number // distance along line
  distance: number // to line / face / point
  road?: { offset: number; depth: number } // signed offset and depth below the deck surface
  terrain?: TerrainColumn // local ground and optional water surface at this XZ
  random(salt?: number): number
}
export interface SchematicGrid {
  size: Point
  keys: string[]
  positions: Uint32Array
  ids: Uint16Array
}
export interface Fill {
  schematic?: SchematicGrid
  name: string
  preview: string // palette key
  params?: Record<string, number> // defaults
  /**
   * 可选柱状高度区间提示（输入局部整数格坐标 floor(local.x), floor(local.z)，返回闭区间 [yMin, yMax, solidFill?] 数组）。
   * 省略 solidFill 时逐格调用 apply；提供 solidFill 时整段直接以该材质实心填充（适用于深层实心基岩核心）。
   */
  columnSpans?: (
    localX: number,
    localZ: number,
    params: Record<string, number>,
  ) => readonly (readonly [number, number, string?])[] | undefined
  apply(s: Sample): string | undefined // undefined = skip, "air" = erase
}
export type Fills = Record<string, Fill>

export type Environment = "studio" | "coast" | "ink"
export interface Scene {
  environment?: Environment
  filter?: ColorFilter
  selection?: string
  title: string
  seed: number
  parts: Part[]
  cameras: Camera[]
  edits?: Record<string, string> // "x,y,z" -> material key or air
}
export interface Project {
  scene: Scene
  palette: Palette
  fills: Fills
}
export interface Voxels {
  cells: Int32Array // [x,y,z,materialIndex,sourceIndex,...]
  materials: string[]
  sources: string[] // part ids, "" = edits
  warnings: string[]
}
