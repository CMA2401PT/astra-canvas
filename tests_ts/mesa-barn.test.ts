import assert from "node:assert/strict"
import { test } from "node:test"
import { readFileSync } from "node:fs"
import { measure, rasterize } from "astra-canvas"
import barn, { barnPlan } from "../buildings/shared/architecture/folk/mesa-barn/scene.ts"

const bindings = JSON.parse(
  readFileSync(new URL("../buildings/shared/architecture/folk/mesa-barn/java.json", import.meta.url), "utf8"),
)
const large = { span: 20, bays: 4, vents: 2, silo: 3, tone: 1 }
const key = (x: number, y: number, z: number) => x + 256 * z + 65536 * y
function sample(options: Parameters<typeof barnPlan>[0] = {}) {
  const params = { ...barn.params, ...options },
    plan = barnPlan(options)
  const { cells, materials, warnings } = rasterize({ ...barn, params })
  assert.deepEqual(warnings, [])
  assert.deepEqual(measure(barn, { params }).size, [plan.width, plan.height, plan.depth])
  const blocks = new Map<number, string>()
  for (let i = 0; i < cells.length; i += 5) {
    const [x, y, z, id] = cells.subarray(i, i + 4)
    const mat = materials[id].split("::").at(-1)!
    assert(bindings[mat] || barn.palette?.[mat]?.java, mat)
    blocks.set(key(x, y, z), mat)
  }
  return { plan, blocks, at: (x: number, y: number, z: number) => blocks.get(key(x, y, z)) }
}

test("Western 6 号谷仓的开间、山墙、折坡、气楼与侧仓保留实测比例", () => {
  const { at, plan } = sample()
  assert.deepEqual([plan.width, plan.height, plan.depth], [36, 21, 23])
  assert.deepEqual([plan.h * 2, plan.b * 2 + 1, plan.ridge, plan.top], [12, 17, 16, 20])
  for (const z of [-8, 0, 8]) assert.equal(at(5, 3, z), "post")
  const heights = Array.from({ length: 8 }, (_, x) => {
    let y = plan.ridge
    while (y && !at(x, y, -4)) y--
    return y
  })
  assert.deepEqual(heights, [16, 16, 15, 15, 14, 13, 11, 9])
  for (const x of [-3, -2, -1, 0, 1, 2]) assert(!at(x, 2, 8))
  for (const x of [-2, -1, 0, 1]) assert(!at(x, 9, 8))
  assert.equal(at(2, 11, 8), "hinge")
  for (const y of [2, 8]) assert.equal(at(15, y, -4), "beam")
})

test("扩跨、增间后保留脊线、车道净空和可攀登的夹层，不出现浮空配件", () => {
  for (const params of [
    {},
    large,
    { span: 22, bays: 1, silo: 3 },
    { span: 12, bays: 1, silo: 0, shed: 0, vents: 0 },
    { span: 24, bays: 6, vents: 6, silo: 1 },
  ]) {
    const { plan, blocks, at } = sample(params)
    const { h, b, door } = plan
    for (let z = -b + 1; z <= b + door + 1; z++) {
      for (let x = 1 - door; x < door - 1; x++) {
        assert(at(x, 0, z))
        for (let y = 1; y <= 4; y++) assert(!at(x, y, z), [x, y, z].join())
      }
    }
    for (let y = 1; y <= 8; y++) {
      assert.equal(at(h - 2, y, -b + 2), "ladder")
      assert(at(h - 1, y, -b + 2))
    }
    for (const floor of [0, 7]) {
      assert(at(h - 3, floor, -b + 2))
      for (const y of [floor + 1, floor + 2]) assert(!at(h - 3, y, -b + 2))
    }
    const stack = [key(0, 0, 0)]
    while (stack.length) {
      const p = stack.pop()!
      if (!blocks.delete(p)) continue
      for (const d of [-1, 1, -256, 256, -65536, 65536]) if (blocks.has(p + d)) stack.push(p + d)
    }
    assert.equal(blocks.size, 0)
  }
})
