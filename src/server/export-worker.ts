import { parentPort, workerData } from "node:worker_threads"
import { loadDocument } from "../workspace/load.ts"
import { exportSchematic } from "../java/schematic.ts"

const { entry, library, code, layer, solo } = workerData
const doc = await loadDocument(entry, { layer, solo }, library)
if (doc.snapshot.code !== code) {
  parentPort!.postMessage({ error: "建筑源码已变化，请等待工作台刷新后重新导出" })
} else {
  const { bytes, blocks, unbound } = await exportSchematic(doc)
  parentPort!.postMessage({ bytes, blocks, unbound })
}
