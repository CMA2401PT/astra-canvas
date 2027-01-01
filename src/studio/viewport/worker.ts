import { ChunkRaster } from "../../voxel/chunks.ts"
import { tileBuffers } from "../../voxel/section.ts"
import { composeProject, isolate, type Layer } from "../../scene/document.ts"

const raster = new ChunkRaster()

self.onmessage = async ({ data }: { data: { code: string; layer: Layer; solo?: string } }) => {
  try {
    const module = await import(new URL(data.code + ".js", self.location.href).href)
    const { project } = isolate(composeProject(module.default, data.layer), data.layer, data.solo)
    const patch = raster.update(project, module.__astraVersion)
    const buffers = new Set<ArrayBuffer>()
    for (const tile of patch.changed) for (const b of tileBuffers(tile)) buffers.add(b)
    self.postMessage({ patch }, { transfer: [...buffers] })
  } catch (e) {
    self.postMessage({ error: String(e) })
  }
}
