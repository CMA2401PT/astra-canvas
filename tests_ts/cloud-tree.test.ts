import assert from "node:assert/strict"
import { test } from "node:test"
import tree from "../buildings/shared/nature/trees/cloud-tree/scene.ts"
import { rasterize } from "../src/index.ts"

function grow(width: number, height: number, seed: number, blossom: number) {
  const { cells, materials, warnings } = rasterize({ ...tree, params: { width, height, blossom }, seed })
  assert.deepEqual(warnings, [])
  const blocks = new Map<string, string>()
  let top = 0
  for (let i = 0; i < cells.length; i += 5) {
    const x = cells[i], y = cells[i + 1], z = cells[i + 2]
    assert(Math.max(Math.abs(x + 0.5), Math.abs(z + 0.5)) <= width / 2)
    assert(y >= 0)
    top = Math.max(top, y + 1)
    blocks.set([x, y, z].join(), materials[cells[i + 3]].split("::").at(-1)!)
  }
  assert.equal(top, height)
  assert.match(blocks.get("0,0,0") ?? "", /^(spruce|knot)$/)
  return blocks
}

test("云冠花树换季保留枝形，换种子改变树形", () => {
  const pink = grow(17, 18, 825, 1)
  const green = grow(17, 18, 825, 0)
  assert.deepEqual(pink, grow(17, 18, 825, 1))
  assert.notDeepEqual([...pink.keys()], [...grow(17, 18, 329, 1).keys()])
  assert.deepEqual([...pink.keys()], [...green.keys()])
  assert(new Set(pink.values()).has("cherry"))
  assert(new Set(green.values()).has("birch"))
})

test("云冠花树的宽高极值都能落地并保持冠幅", () => {
  for (const width of [9, 28]) {
    for (const height of [10, 30]) grow(width, height, 42, 0)
  }
})
