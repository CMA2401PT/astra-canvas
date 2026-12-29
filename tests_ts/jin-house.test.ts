import assert from "node:assert/strict"
import { test } from "node:test"
import { measure, rasterize, ROOT } from "astra-canvas"
import house, { housePlan } from "../buildings/shared/architecture/chinese/jin-house/scene.ts"

function inspect(seed: number, controls: Record<string, number>, adjustments: RegExp[] = []) {
  const plan = housePlan(seed, controls)
  const { width, depth, height, front } = plan
  const w = (width - 1) / 2,
    d = (depth - 1) / 2
  const box = measure(house, { seed, params: controls })
  assert.deepEqual(box.min, [-w, 0, -d])
  assert.deepEqual(box.max, [w + 1, height, d + 1])
  const { cells, materials, sources, warnings } = rasterize(house, {
    changes: { [ROOT]: { seed, controls } },
  })
  assert.equal(warnings.length, adjustments.length)
  adjustments.forEach((pattern, i) => assert.match(warnings[i], pattern))
  const result = new Map<string, string>()
  let top = 0,
    letters = 0
  for (let i = 0; i < cells.length; i += 5) {
    const [x, y, z, material, source] = cells.subarray(i, i + 5)
    assert(Math.abs(x) <= w && Math.abs(z) <= d && y >= 0)
    top = Math.max(top, y + 1)
    const name = materials[material].split("::").at(-1)!
    result.set([x, y, z].join(), name)
    if (sources[source] === "sign" && name === "light") letters++
  }
  assert.equal(height, top)
  assert.equal(letters > 0, plan.kind !== 0)
  for (let x = -1; x <= 1; x++) {
    for (let z = front - 2; z <= front + 2; z++) assert(result.has([x, 0, z].join()))
    for (let z = front - 2; z <= d; z++) {
      for (let y = 1; y <= 4; y++) assert(!result.has([x, y, z].join()), "三格门道应保持畅通")
    }
  }
  return { result, plan }
}

test("民居、商铺与客栈能在含檐范围内组合四种形制", () => {
  for (const form of [0, 1, 2, 3]) {
    for (const kind of [0, 1, 2]) {
      const { plan } = inspect(kind * 31 + form, {
        width: 43,
        depth: 35,
        floors: kind === 0 ? 2 : 3,
        form,
        kind,
      })
      assert.equal(plan.form, form)
    }
  }
  inspect(17, { width: 21, depth: 17, floors: 1, kind: 1 })
  inspect(23, { width: 22, depth: 18, floors: 3 }, [/width 从 22 调整为 21/, /depth 从 18 调整为 17/])
  const narrow = inspect(9, { width: 23, depth: 21, floors: 2, form: 3 }, [/form 从 3 调整为 0/])
  assert.equal(narrow.plan.form, 0)
  assert.equal(inspect(9, { width: 31, depth: 21, floors: 2, form: 3 }).plan.form, 3)
})

test("同种子可重建楼房，青灰换瓦保持屋面轮廓与楼梯位置", () => {
  const params = { width: 35, depth: 27, floors: 3, form: 1 }
  const { result, plan } = inspect(20, { ...params, tone: 0 })
  const grey = inspect(20, { ...params, tone: 1 }).result
  assert.deepEqual(result, inspect(20, { ...params, tone: 0 }).result)
  assert.deepEqual([...result.keys()], [...grey.keys()])
  assert.notDeepEqual(plan, housePlan(73, { ...params, tone: 0 }))
  const { z, b } = plan.levels[0]
  for (let y = 1; y <= plan.levels[2].y; y++) {
    assert.equal(result.get([-3, y, z - b + 1].join()), "ladder")
  }
})
