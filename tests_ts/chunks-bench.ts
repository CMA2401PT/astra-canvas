import { loadDocument } from "../src/workspace/load.ts"
/** Run manually with node tests_ts/chunks-bench.ts. Uses the example in memory only. */
const { base: source } = await loadDocument("buildings/projects/showcase/landscape-town", { defaults: true })
import { ChunkRaster } from "../src/voxel/chunks.ts"
import { composeProject, type Layer } from "../src/scene/document.ts"
import { VoxelMap } from "../src/studio/viewport/preview.ts"

const building = "block-0-0/lot-0-0"
const marks: Layer["marks"] = [{ material: "marble", at: [12, 2, 12] }]
const controls = { floors: 22 }
const steps: [string, Layer][] = [
  ["首次打开", {}],
  ["原样更新", {}],
  ["单格手修", { marks }],
  ["改一栋楼的层数", { marks, changes: { [building]: { controls } } }],
  ["再改这栋楼的种子", { marks, changes: { [building]: { controls, seed: 1 } } }],
]

const raster = new ChunkRaster()
const view = new VoxelMap()
const rows = steps.map(([action, layer]) => {
  const t0 = performance.now()
  const { project, warnings } = composeProject(source, layer)
  const t1 = performance.now()
  const patch = raster.update(project)
  const t2 = performance.now()
  const { stats, count } = view.apply(project, patch)
  const t3 = performance.now()
  if (warnings.length || patch.warnings.length) console.warn(...warnings, ...patch.warnings)
  return {
    action,
    count,
    ...stats,
    composeMs: Math.round(t1 - t0),
    rasterMs: Math.round(t2 - t1),
    meshMs: Math.round(t3 - t2),
    totalMs: Math.round(t3 - t0),
  }
})
view.dispose()
console.table(rows)
