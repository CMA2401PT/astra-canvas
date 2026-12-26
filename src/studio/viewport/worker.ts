import { ChunkRaster } from "../../voxel/chunks.ts"
import { composeProject, isolate, type Layer } from "../../scene/document.ts"

let code = ""
let raster = new ChunkRaster()

self.onmessage = async ({ data }: { data: { code: string; layer: Layer; solo?: string } }) => {
  try {
    const source = (await import(new URL(data.code + ".js", self.location.href).href)).default
    const { project } = isolate(composeProject(source, data.layer), data.layer, data.solo)
    if (code !== data.code) {
      raster = new ChunkRaster()
      code = data.code
    }
    const patch = raster.update(project)
    self.postMessage({ patch }, { transfer: patch.changed.map((tile) => tile.cells.buffer) })
  } catch (e) {
    self.postMessage({ error: String(e) })
  }
}
