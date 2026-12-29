import { test } from "node:test"
import assert from "node:assert/strict"
import { composeProject, measure, rasterize, ROOT } from "astra-canvas"
import { loadDocument } from "../src/workspace/load.ts"
import district from "../buildings/shared/architecture/modern/district/scene.ts"
import helix from "../buildings/shared/architecture/modern/helix-tower/scene.ts"
import grove from "../buildings/shared/nature/trees/grove/scene.ts"
import cherry from "../buildings/shared/nature/trees/cherry-tree/scene.ts"

test("松湾镇及其引用的所有共享设计均可按默认参数独立展开", async () => {
  const { base: town } = await loadDocument("buildings/projects/showcase/landscape-town", { defaults: true })
  const { instances, warnings } = composeProject(town)
  assert.deepEqual(warnings, [])
  const designs = new Set(Array.from(instances.values(), (item) => item.definition))
  for (const design of designs) {
    const local = composeProject(design)
    assert.ok(
      local.bounds.size.every((n) => n > 0),
      design.name,
    )
    assert.deepEqual(local.warnings, [], design.name)
  }
  assert.ok(measure(helix, { params: { floors: 19 } }).size[1] > measure(helix, { params: { floors: 7 } }).size[1])
})

test("districts measure each tower inside its own parcel and keep decisions local to the lot", () => {
  function plan(width: number, depth: number, seed: number, density = 1) {
    const { bounds, boxes, instances } = composeProject(district, {
      changes: { [ROOT]: { seed, controls: { width, depth, density } } },
    })
    assert.equal(bounds.size[0], width)
    assert.equal(bounds.size[2], depth)
    const sites: Record<string, unknown> = {}
    for (const [id, instance] of instances) {
      const address = /^lot-(\d+)-(\d+)$/.exec(id)
      if (!address) continue
      const lotX = width / Math.max(1, Math.floor(width / 36))
      const lotZ = depth / Math.max(1, Math.floor(depth / 36))
      const x = Number(address[1]) * lotX - width / 2,
        z = Number(address[2]) * lotZ - depth / 2
      const box = boxes.get(id)!
      assert.ok(box.min[0] >= x + 5 && box.max[0] <= x + lotX - 5, id)
      assert.ok(box.min[2] >= z + 5 && box.max[2] <= z + lotZ - 5, id)
      sites[id] = [instance.definition.name, instance.seed, instance.params, box]
    }
    return sites
  }
  const full = plan(121, 79, 47)
  assert.equal(Object.keys(full).length, 6)
  assert.equal(Object.keys(plan(32, 32, 21)).length, 1)
  assert.deepEqual(plan(121, 79, 47), full)
  assert.notDeepEqual(plan(121, 79, 50), full)
  const partial = plan(121, 79, 47, 0.5)
  assert.ok(Object.keys(partial).length > 0 && Object.keys(partial).length < 6)
  for (const [id, record] of Object.entries(partial)) assert.deepEqual(record, full[id])
})

test("a grove places seeded tree instances, each with its own canopy fill and palette", () => {
  const layer = { changes: { [ROOT]: { controls: { width: 36, depth: 24, density: 1, relief: 0 } } } }
  const { instances } = composeProject(grove, layer)
  const trees = [...instances.values()].filter(({ definition }) => definition === cherry)
  assert.ok(trees.length >= 4)
  assert.equal(new Set(trees.map((t) => t.seed)).size, trees.length)
  const result = rasterize(grove, layer)
  assert.deepEqual(result.warnings, [])
  assert.ok(result.materials.includes("wood"))
})
