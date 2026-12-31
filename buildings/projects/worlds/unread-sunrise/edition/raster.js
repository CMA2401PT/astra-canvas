import { composeProject, ROOT } from "astra-canvas"
import { ChunkRaster } from "../../../../../src/voxel/chunks.ts"
import world from "../scene.ts"

// The stars, the sun and the water are still real voxels. Only the flat sky is removed.
const { project, warnings, index } = composeProject(world, { changes: { [ROOT]: { controls: { sky: 0 } } } })
const patch = new ChunkRaster().update(project)
const issues = warnings.concat(patch.warnings)
if (issues.length) throw Error(issues.join("\n"))

const sun = index.get("sun").pose.origin
const { scene, palette } = project
// The worker has evaluated the fill functions. The renderer only needs the palette and cameras.
self.postMessage({ scene, palette, patch, sun }, patch.changed.map(tile => tile.cells.buffer))
