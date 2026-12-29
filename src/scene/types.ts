import type { Point, Transform } from "../geometry/math.ts"
import type { TerrainColumn, TerrainShape } from "../geometry/terrain.ts"
export type { Point, Transform }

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
export type Sampling = "center" | "touch" | number // fraction 0..1
export interface Common {
  id: string // unique within the declaring building
  seed?: number
  name?: string
  transform?: Transform
  hidden?: boolean
  fill?: string // name in fills or palette, inherited
  params?: Record<string, number>
  sampling?: Sampling
}
export type RoadSide = "north" | "east" | "south" | "west"
export interface RoadLink {
  junction: string
  side: RoadSide
  direction: Point // outward in road-local coordinates
}
export interface RoadShape {
  kind: "road"
  points: Point[] // centre line at the top of the deck
  width: number
  thickness: number
  smooth?: boolean
  start?: RoadLink | null
  end?: RoadLink | null
  followWidth?: boolean
}
export interface JunctionShape {
  kind: "junction"
  center: Point
  width: number
  thickness: number
}
export type Shape =
  | RoadShape
  | JunctionShape
  | TerrainShape
  | { kind: "point"; center: Point; radius?: number }
  | { kind: "line"; points: Point[]; radius?: number; smooth?: boolean }
  | { kind: "face"; points: Point[]; triangles?: [number, number, number][]; thickness?: number; solid?: boolean } // default fan
  | { kind: "box"; center: Point; size: Point }
  | { kind: "ellipsoid"; center: Point; radii: Point }
  | { kind: "cylinder"; center: Point; radius: number; height: number; topRadius?: number }
  | { kind: "ring"; center: Point; radius: number; tube: number } // in XZ
export type Leaf = Common & Shape
export type Group = Common & {
  kind: "group"
  children: Part[]
  controls?: Record<string, number>
}
export type Part = Leaf | Group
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
  apply(s: Sample): string | undefined // undefined = skip, "air" = erase
}
export type Fills = Record<string, Fill>
export interface Camera {
  id: string
  name: string
  eye: Point
  target: Point
  fov: number // degrees
  ortho?: number // vertical span
  fitAspect?: number // preserve the orthographic composition in narrower panels
  avoidPanels?: boolean // keep the composition clear of the dock and side panels in Studio
  rect: [number, number, number, number] // x,y,w,h in fractions
}
export type Environment = "studio" | "coast" | "ink"
export interface Scene {
  environment?: Environment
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
