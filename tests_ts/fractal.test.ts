import { test } from "node:test"
import assert from "node:assert/strict"
import { ROOT, composeProject, measure, rasterize, subtree } from "astra-canvas"
import sanctuary from "../buildings/shared/landmarks/fantasy/cloud-citadel/scene.ts"

test("云上丹阙在自己的定义中三岔递归，末梢仍能独立展开整座楼阁", () => {
  const scene = composeProject(sanctuary)
  assert.equal(scene.instances.size, 13)
  for (const [id, instance] of scene.instances) {
    const level = id === ROOT ? 0 : id.split("/").length
    assert.equal(instance.definition, sanctuary)
    assert.equal(instance.params.depth, 2 - level)
    const parentSize = scene.boxes.get("mountain")!.size[1]
    const key = id === ROOT ? "mountain" : id + "/mountain"
    assert(Math.abs(scene.boxes.get(key)!.size[1] - parentSize * 0.52 ** level) < 1e-6)
  }
  assert.equal(subtree(sanctuary, "isle0/isle240"), sanctuary)
  assert.deepEqual(measure(subtree(sanctuary, "isle0/isle240")), scene.bounds)
  assert.equal(Object.keys(scene.project.fills).filter((key) => key === "sky::strata").length, 1)
})

test("改变深度、间距和种子可调整边界，局部覆盖只影响选中的分支", () => {
  const local = composeProject(sanctuary, { changes: { isle0: { controls: { depth: 0 } } } })
  assert.equal(local.instances.size, 10)
  assert(!local.instances.has("isle0/isle120"))
  assert(local.instances.has("isle120/isle120"))
  const preset = (depth: number, reach = 60, seed = 31) => measure(sanctuary, { params: { depth, reach }, seed })
  assert(preset(0).size[0] < preset(1).size[0])
  assert(preset(2, 50).size[0] < preset(2, 68).size[0])
  assert.deepEqual(preset(1), preset(1))
  assert.notDeepEqual(preset(0), preset(0, 60, 57))
  assert.throws(() => preset(4), /递归深度/)
})

test("递归后的末端能命中格子，全部填充使用同一份本地素材库", () => {
  const out = rasterize(sanctuary)
  assert.deepEqual(out.warnings, [])
  const ids = new Set<string>()
  const materials = new Set<string>()
  for (let i = 0; i < out.cells.length; i += 5) {
    ids.add(out.sources[out.cells[i + 4]])
    materials.add(out.materials[out.cells[i + 3]])
  }
  assert(ids.has("isle0/isle120/hall0"))
  assert(materials.has("sky::turquoise"))
  assert([...materials].every((key) => key.startsWith("sky::")))
})
