import assert from "node:assert/strict"
import { test } from "node:test"
import { measure, rasterize, ROOT } from "astra-canvas"
import pagoda, { pagodaPlan } from "../buildings/shared/architecture/chinese/jin-pagoda/scene.ts"

test("八角塔各层收分，翼角不越直径 37 的山顶，鎏金塔刹与塔身相连", () => {
  for (const floors of [5, 7]) {
    const plan = pagodaPlan({ floors })
    const height = floors === 5 ? 86 : 110
    assert.equal(plan.height, height)
    assert.equal(plan.floorY.length, floors)
    assert.deepEqual(measure(pagoda, { params: { floors } }).center, [0.5, height / 2, 0.5])
    const result = rasterize(pagoda, { changes: { [ROOT]: { controls: { floors } } } })
    assert.deepEqual(result.warnings, [])
    const keys = new Set<number>()
    const wings = new Map<number, number>()
    for (let i = 0; i < result.cells.length; i += 5) {
      const [x, y, z, id] = result.cells.subarray(i, i + 4)
      assert(Math.hypot(Math.abs(x) + 0.5, Math.abs(z) + 0.5) <= 18.5)
      keys.add(x + 128 * z + 16384 * y)
      if (result.materials[id].endsWith("::pin") && (x || z)) {
        const r = Math.max(Math.abs(x), Math.abs(z))
        wings.set(r, (wings.get(r) ?? 0) + 1)
      }
    }
    for (let i = 0; i < floors; i++) assert.equal(wings.get(16 - i), 8)
    assert(keys.has((height - 1) * 16384))
    const pending = [0]
    while (pending.length) {
      const p = pending.pop()!
      if (!keys.delete(p)) continue
      for (const d of [1, -1, 128, -128, 16384, -16384]) if (keys.has(p + d)) pending.push(p + d)
    }
    assert.equal(keys.size, 0)
  }
})
