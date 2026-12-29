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

test("两岸书院不加载原件，改跨度后桥面、两端石阶、三孔拱券及两岸仍接合", async () => {
  for (const span of [5, 7, 9]) {
    const doc = await loadDocument("@/projects/jade-river", { params: { bridgeBays: span, towerFloors: (span - 1) / 2 } })
    assert.equal(doc.sources.filter((f) => f.endsWith(".schem")).length, 0)
    assert.equal(doc.instances.get("crossing/gallery")?.params.bays, span)
    const { cells, sources, warnings } = rasterize(doc.project)
    assert.deepEqual(warnings, [])
    const landing = (span * 7 + 1) / 2 + 14
    const road = new Map<number, number>()
    let holes = 0,
      gap = false
    for (let i = 0; i < cells.length; i += 5) {
      const x = cells[i],
        y = cells[i + 1],
        z = cells[i + 2]
      if (z === 22 && Math.abs(x) <= landing + 1 && y <= 7) road.set(x, Math.max(y, road.get(x) ?? -100))
      if (sources[cells[i + 4]] === "land") {
        const axis = landing + 22
        assert(!(Math.abs(x + axis) <= 32 && Math.abs(z + 43) <= 25 && y >= 16))
        assert(!(Math.abs(x - axis - 10) <= 25 && Math.abs(z + 58) <= 25 && y >= 9))
      }
    }
    assert.equal(road.get(0), 5)
    assert.equal(road.get(landing + 1), -1)
    assert.equal(road.get(-landing - 1), -1)
    for (let x = -landing; x <= landing + 1; x++) assert(Math.abs(road.get(x)! - road.get(x - 1)!) <= 1)
    const stone = new Set<number>()
    for (let i = 0; i < cells.length; i += 5) if (cells[i + 2] === 22 && cells[i + 1] === -2) stone.add(cells[i])
    for (let x = -landing + 11; x <= landing - 11; x++) {
      if (!stone.has(x) && !gap) holes++
      gap = !stone.has(x)
    }
    assert.equal(holes, 3)
    if (span === 7) assert.equal((await exportSchematic(doc)).unbound, 0)
  }
})
