import assert from "node:assert/strict"
import { test } from "node:test"
import { defineBuilding, measure, rasterize, ROOT, type Building } from "astra-canvas"
import stair, { stairPlan } from "../buildings/shared/parts/chinese/kasumi-stair/scene.ts"

function cellsOf(model: Building, controls = {}, seed = 23) {
  const { cells, materials, warnings } = rasterize(model, { changes: { [ROOT]: { controls, seed } } })
  assert.deepEqual(warnings, [])
  const map = new Map<string, string>()
  for (let i = 0; i < cells.length; i += 5) {
    const [x, y, z, material] = cells.subarray(i, i + 4)
    map.set([x, y, z].join(), materials[material].split("::").at(-1)!)
  }
  return map
}

test("宽度含旗幅，两端各留一对石灯，整段步道逐格只升半砖", () => {
  for (const params of [
    { rise: 5, width: 15, spacing: 18, tone: 0 },
    { rise: 25, width: 15, spacing: 18, tone: 1 }, // 只有一对幡时，顶端石灯可能高过幡帽。
    { rise: 14, width: 19, spacing: 8, tone: 1 },
    { rise: 41, width: 35, spacing: 11, tone: 0 },
    { rise: 64, width: 49, spacing: 18, tone: 0 },
  ]) {
    const { rise, width, height, depth, rail, run, poles, mast } = stairPlan(params)
    const bounds = measure(stair, { params })
    assert.deepEqual(bounds.size, [width, height, depth])
    assert.deepEqual(bounds.min, [-rail - 1, 0, -run])
    const cells = cellsOf(stair, params)
    const at = (x: number, y: number, z: number) => cells.get([x, y, z].join())
    for (let d = 0; d <= run; d++) {
      const y = Math.ceil(d / 2)
      for (let x = 2 - rail; x <= rail - 2; x++) {
        const block = at(x, y, -d)
        assert(block)
        assert.equal(["pearlStep", "smoothStep", "darkStep", "cap"].includes(block), !!(d % 2))
        for (let j = 1; j <= 3; j++) assert(!at(x, y + j, -d))
      }
    }
    for (const x of [-rail, rail]) {
      assert.equal(at(x, 4, -1), "glow")
      assert.equal(at(x, rise + 3, 1 - run), "glow")
      for (const d of poles) {
        const y = Math.floor(d / 2)
        assert.equal(at(x, y + mast, -d), "hat")
        assert.equal(at(x, y + 4, -d), "glow")
        for (let j = 0; j <= mast; j++) assert(at(x, y + j, -d))
      }
    }
  }
})

test("默认复现 B2 栏距、幡距和八步菱花，种子控制布褶，换色不改形", () => {
  const { rail, poles } = stairPlan()
  assert.equal(rail * 2, 32)
  assert.deepEqual(
    poles.map((d) => 106 - d),
    [89, 78, 67, 56, 45, 34],
  )
  const red = cellsOf(stair)
  for (let d = 4; d <= 82; d += 8) assert.equal(red.get([0, d / 2, -d].join()), "pearl")
  const blue = cellsOf(stair, { tone: 1 })
  assert([...red.values()].includes("vermilion"))
  assert([...blue.values()].includes("indigo"))
  assert.deepEqual([...red.keys()], [...blue.keys()])
  assert.deepEqual(red, cellsOf(stair))
  assert.notDeepEqual(red, cellsOf(stair, {}, 72))
  for (const params of [{ width: 16 }, { rise: 0 }, { spacing: 6 }, { tone: 2 }]) {
    assert.throws(() => stairPlan(params))
  }
})

test("旋转后踏步仍与上下两块平台齐平", () => {
  const model = defineBuilding({
    name: "转向接阶",
    build: ({ place }) => [
      place("stair", stair, { params: { rise: 10 }, transform: { rotate: 90, translate: [0, 2, 1] } }),
      { id: "low", kind: "box", fill: "slate", center: [1.5, 2.5, 0.5], size: [1, 1, 5] },
      { id: "high", kind: "box", fill: "slate", center: [-20.5, 12.5, 0.5], size: [1, 1, 5] },
    ],
  })
  const cells = cellsOf(model)
  for (let z = -2; z <= 2; z++) {
    for (const [x, y] of [
      [1, 2],
      [0, 2],
      [-20, 12],
      [-21, 12],
    ]) {
      assert(cells.has([x, y, z].join()))
      assert(!cells.has([x, y + 1, z].join()))
    }
  }
})
