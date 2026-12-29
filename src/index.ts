export { defineSchematic, type SchematicOptions } from "./java/structure.ts"
export { importOBJ, type ObjOptions } from "./geometry/obj.ts"
export { envelope, type Envelope, type EnvelopeOptions, type EnvelopePlane } from "./geometry/envelope.ts"
export { lots, type Lot, type Plan } from "./scene/lots.ts"
import { composeProject, type Layer } from "./scene/document.ts"
import { rasterize as evaluate } from "./voxel/raster.ts"
import type { Source } from "./scene/building.ts"

export {
  defineBuilding,
  place,
  seedFor,
  type Building,
  type BuildContext,
  type Instance,
  type Node,
  type Options,
  type Source,
} from "./scene/building.ts"
export { ROOT, measure, subtree } from "./scene/assembly.ts"
export { road, junction, type RoadPort } from "./scene/roads.ts"
export {
  terrain,
  plain,
  mountain,
  lake,
  river,
  terrainField,
  type TerrainColumn,
  type TerrainFeature,
  type TerrainShape,
} from "./geometry/terrain.ts"
export type { Point2 } from "./geometry/math.ts"
export { boundsOf, type Bounds } from "./geometry/bounds.ts"
export {
  loft,
  patch,
  union,
  difference,
  intersection,
  regular,
  rectangle,
  type Section,
  type Profile,
  type MeshForm,
} from "./geometry/forms.ts"
export type * from "./scene/types.ts"
export { palette, fills, terrainHeight } from "./scene/builtins.ts"
export { composeProject, isolate, changeTable, changesAt, makeMark, type Layer } from "./scene/document.ts"

/** Evaluate a source project together with the optional edits.json layer. */
export function rasterize(source: Source, layer: Layer = {}) {
  const { project, warnings } = composeProject(source, layer)
  const result = evaluate(project)
  return { ...result, warnings: [...warnings, ...result.warnings] }
}

export { floorPlate, type FloorPlate } from "./geometry/floor-plate.ts"
