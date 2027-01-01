import assert from "node:assert/strict"
import test from "node:test"
import { rasterize } from "astra-canvas"
import { loadDocument } from "../src/workspace/load.ts"
import { exportSchematic } from "../src/java/schematic.ts"

test("从样本量出的 7、11、7 柱网能扩成五间，能换柱距，门洞和嵌窗随之移动", async () => {
  for (const [bays, spacing, centerBay] of [
    [3, 7, 11],
    [5, 7, 11],
    [3, 5, 9],
  ]) {
    const doc = await loadDocument("@/shared/architecture/chinese/jade-hall", { params: { bays, spacing, centerBay, gate: 1 } })
    const { cells, materials, warnings } = rasterize(doc.project)
    assert.deepEqual(warnings, [])
    const line = new Map<string, string>()
    for (let i = 0; i < cells.length; i += 5) {
      if (cells[i + 1] === 6) line.set(cells[i] + "," + cells[i + 2], materials[cells[i + 3]].split("::").at(-1)!)
    }
    const post = Math.floor(centerBay / 2),
      face = post + spacing + 1
    for (let x = 0; x <= post + (spacing * (bays - 1)) / 2 + 1; x++) {
      const expected = x >= post && (x - post) % spacing < 2
      for (const sign of [-1, 1]) assert.equal(line.get(sign * x + "," + face) === "lacquer", expected)
    }
    assert.equal(line.get(post + 3 + "," + (face - 2)), "paper")
    assert.equal(line.get(post + 2 + "," + (face - 1)), "beam")
    for (let z = -face; z <= face; z++) assert(!line.has("0," + z))
  }
})

test("听云渡集成青瓦厅堂、三券廊桥与提栅闸楼并无警告构建", async () => {
  const doc = await loadDocument("@/projects/showcase/waterfront-atelier")
  assert.deepEqual(doc.warnings, [])
  assert(doc.sources.some((f) => f.includes("jade-hall")))
  for (const key of ["quay-house", "quay-pergola", "arc-promenade", "sampan", "jin-veranda", "jin-pagoda"]) assert(doc.sources.some((f) => f.includes(key)), "missing " + key)
  assert(doc.sources.some((f) => f.includes("jade-bridge")))
  assert(doc.sources.some((f) => f.includes("arc-grille")))
  const { cells, warnings } = rasterize(doc.project)
  assert.deepEqual(warnings, [])
  assert(cells.length / 5 > 100000)
})
