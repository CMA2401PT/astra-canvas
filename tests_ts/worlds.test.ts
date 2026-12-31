import assert from "node:assert/strict"
import test from "node:test"
import { rasterize } from "astra-canvas"
import { loadDocument } from "../src/workspace/load.ts"
import hearth, { site as hearthSite } from "../buildings/projects/worlds/first-spring/hearth/scene.ts"

test("留灯崖屋 · 室内净空、观景窗与壁炉完整且零警告", () => {
  const { warnings, cells, materials } = rasterize(hearth)
  assert.deepEqual(warnings, [])
  assert.deepEqual(hearthSite, [59, 115, -400])
  const map = new Map<string, string>()
  for (let i = 0; i < cells.length; i += 5) {
    map.set(cells.subarray(i, i + 3).join(","), materials[cells[i + 3]])
  }
  // 室内走廊中央保持通透空气，壁炉点火、正立面为玻璃、地毯铺满地板。
  assert.equal(map.has("0,2,-3"), false)
  assert.equal(map.get("-4,1,-5"), "spring-hearth::fire")
  assert.equal(map.get("0,2,0"), "spring-hearth::glass")
  assert.equal(map.get("0,0,-4"), "spring-hearth::rugCream")
})

test("花火云津 · 主城结构完整、501×501 边界对齐且零警告", async () => {
  const doc = await loadDocument("@/projects/worlds/year-of-the-ram")
  assert.deepEqual(doc.warnings, [])
  assert.equal(doc.project.scene.cameras.length, 1)
  assert.equal(doc.project.scene.cameras[0].id, "skyline")
  assert.equal(Math.round(doc.bounds.max[0] - doc.bounds.min[0]), 501)
  assert.equal(Math.round(doc.bounds.max[2] - doc.bounds.min[2]), 501)
  assert(doc.instances.size > 1000)
})
