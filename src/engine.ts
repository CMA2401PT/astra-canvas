import type { Source } from "./scene/building.ts"
import { assemble, measure, ROOT, subtree } from "./scene/assembly.ts"
import {
  changesAt,
  changeTable,
  composeProject,
  isolate,
  makeMark,
  resolveMark,
  type Composition,
  type Entry,
  type Layer,
  type Mark,
} from "./scene/document.ts"
import type { Environment, Project, Scene, SchematicGrid, Voxels } from "./scene/types.ts"
import { ChunkRaster } from "./voxel/chunks.ts"
import { rasterize as evaluateProject, rasterizeVolume } from "./voxel/raster.ts"
import { SectionVolume, type SectionTile } from "./voxel/section.ts"

export {
  assemble,
  changesAt,
  changeTable,
  ChunkRaster,
  composeProject,
  evaluateProject,
  isolate,
  makeMark,
  measure,
  rasterizeVolume,
  resolveMark,
  ROOT,
  SectionVolume,
  subtree,
}

export type {
  Composition,
  Entry,
  Environment,
  Layer,
  Mark,
  Project,
  Scene,
  SchematicGrid,
  SectionTile,
  Source,
  Voxels,
}

/** 将建筑或项目与可选的 edits.json 覆盖层合成并一次性求值为体素。 */
export function rasterize(source: Source, layer: Layer = {}): Voxels {
  const { project, warnings } = composeProject(source, layer)
  const result = evaluateProject(project)
  return { ...result, warnings: [...warnings, ...result.warnings] }
}
