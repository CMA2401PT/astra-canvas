import assert from "node:assert/strict"
import test from "node:test"
import { measure, rasterize } from "astra-canvas"
import iris, { irisPlan } from "../buildings/shared/parts/special/flux-iris/scene.ts"
import hangar, { hangarPlan } from "../buildings/shared/architecture/modern/flux-hangar/scene.ts"

function materialAt(v: ReturnType<typeof rasterize>) {
  assert.deepEqual(v.warnings, [])
  const map = new Map<string, string>()
  const { cells, materials } = v
  for (let i = 0; i < cells.length; i += 5)
    map.set([cells[i], cells[i + 1], cells[i + 2]].join(), materials[cells[i + 3]].split("::").at(-1)!)
  return (x: number, y: number, z: number) => map.get([x, y, z].join())
}

test("灯盘与玻璃逐格重合，撤去扇叶后中心透空", () => {
  const at = materialAt(rasterize(iris))
  let lamps = 0
  for (let x = -9; x <= 9; x++)
    for (let y = -9; y <= 9; y++) {
      const lamp = at(x, y, 0) === "lamp"
      assert.equal(lamp, at(x, y, 1) === "sun")
      if (lamp) lamps++
    }
  assert.equal(lamps, 89)
  const params = { diameter: 35, depth: 12, blades: 0, tone: 1 },
    { r, depth } = irisPlan(params)
  assert.deepEqual(measure(iris, { params }).min, [-r, -r, 0])
  const pane = materialAt(rasterize({ ...iris, params }))
  assert.equal(pane(0, 0, 1), "sky")
  for (let z = 2; z < depth; z++) assert.equal(pane(0, 0, z), undefined)
})

test("机库按跨距改变开间，前门开关保持跑道净空，风机不越出甲板", () => {
  for (const p of [
    { span: 33, bays: 1, vents: 4, open: 1 },
    { span: 49, bays: 5, vents: 0, open: 1 },
    { span: 65, bays: 6, vents: 2, open: 0 },
  ]) {
    const { width, height, length, half, clear, core, deck, diameter, slots } = hangarPlan(p)
    const at = materialAt(rasterize({ ...hangar, params: { ...hangar.params, ...p } }))
    assert.deepEqual(measure(hangar, { params: p }).size, [width, height, length])
    for (let z = -half + 2; z <= half - 2; z++) {
      assert(at(0, 0, z))
      for (let y = 1; y <= clear; y++)
        assert.equal(!!at(0, y, z), z === 2 - half || (!p.open && z === half - 2))
    }
    if (p.span === 65) assert.equal(slots.length, 2)
    for (const z of slots) {
      assert(Math.abs(z) + diameter / 2 < core)
      assert.equal(at(0, deck + 1, z), "lamp")
    }
  }
})
