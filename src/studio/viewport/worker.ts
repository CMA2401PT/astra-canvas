import { ChunkRaster } from "../../voxel/chunks.ts"
import { composeProject, isolate, type Layer } from "../../scene/document.ts"

const raster = new ChunkRaster()

self.onmessage = async ({ data }: { data: { code: string; layer: Layer; solo?: string } }) => {
  try {
    const module = await import(new URL(data.code + ".js", self.location.href).href)
    const { project } = isolate(composeProject(module.default, data.layer), data.layer, data.solo)
    const patch = raster.update(project, module.__astraVersion)
    self.postMessage({ patch }, { transfer: patch.changed.map((tile) => tile.cells.buffer) })
  } catch (e) {
    self.postMessage({ error: String(e) })
  }
}
