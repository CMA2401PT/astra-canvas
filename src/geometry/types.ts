import type { Point, Point2, Transform } from "./math.ts"

export type { Point, Point2, Transform }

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

export interface TerrainColumn {
  readonly ground: number // 土地顶面，水下为河床或湖底
  readonly water?: number // 水面
}

/** 自定义高度场采样函数。inset 为当前位置到轮廓边界的向内距离（>= 0）。 */
export type TerrainHeightSample = (x: number, z: number, inset: number) => number

export type TerrainOutline = { points: Point2[]; y: number }

export type TerrainFeature = TerrainOutline &
  (
    | { kind: "plain" }
    | { kind: "mountain"; height: number }
    | { kind: "ridge"; height: number; width: number; smooth: boolean }
    | {
        kind: "heightfield"
        x0: number
        z0: number
        step: number
        cols: number
        rows: number
        values: number[]
        maxHeight?: number
        blend?: number
      }
    | { kind: "lake"; depth: number }
    | { kind: "river"; depth: number; width: number; smooth: boolean }
  )

export interface TerrainShape {
  kind: "terrain"
  base: number
  resolution?: number
  features: TerrainFeature[]
}

export interface MeshForm {
  kind: "face"
  points: Point[]
  triangles: [number, number, number][]
  solid: boolean
  thickness?: number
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
