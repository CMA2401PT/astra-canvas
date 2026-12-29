import { test } from "node:test"
import assert from "node:assert/strict"
import { rasterize } from "astra-canvas"
import { loadDocument } from "../src/workspace/load.ts"

test("听云渡整合吊脚水台、曲阶花桥、乌篷船与合坡水阁且无警告", async () => {
  const doc = await loadDocument("@/projects/showcase/waterfront-atelier")
  assert.deepEqual(doc.warnings, [])
  for (const key of ["quay-house", "quay-pergola", "arc-promenade", "sampan", "jin-veranda", "jin-pagoda"]) {
    assert(doc.sources.some((s) => s.includes(key)), "missing " + key)
  }
  const { cells, warnings } = rasterize(doc.project)
  assert.deepEqual(warnings, [])
  assert(cells.length / 5 > 400000)
})
