import assert from "node:assert/strict"
import { test } from "node:test"
import { signs } from "../buildings/shared/props/decor/marquee/letters.ts"
import marquee from "../buildings/shared/props/decor/marquee/scene.ts"
import { composeProject, defineBuilding, measure, rasterize } from "../src/index.ts"

test("灯牌在两种布局和留边下都能放下完整店名", () => {
  const names = new Set<string>()
  for (const [kind, group] of signs.entries()) {
    for (const [index, layouts] of group.entries()) {
      for (const [vertical, text] of layouts.entries()) {
        names.add(text.name)
        assert(text.rows.every((row) => row.length === text.width))
        for (const compact of [0, 1]) {
          const params = { kind, index, vertical, compact }
          const { min, size: [w, h, d] } = measure(marquee, { params })
          assert.equal(min[1], 0)
          assert.equal(min[2], 0)
          assert(w >= text.width + 2 && h >= text.height + 2)
          assert(vertical ? w >= 7 && w <= 9 && h >= 15 && h <= 25 : w >= 13 && w <= 19 && h >= 7 && h <= 9)
          assert(d === 2 || (!compact && d === 3))
        }
      }
    }
  }
  assert.equal(names.size, 50)
})

test("换布局、色调和留边不改变同一业态的随机店名", () => {
  for (let kind = 0; kind < 5; kind++) {
    const names = new Set<string>()
    for (let seed = 1; seed <= 12; seed++) {
      const label = (vertical: number, tone: number) =>
        composeProject({ ...marquee, seed, params: { ...marquee.params, kind, vertical, tone, compact: vertical } })
          .index.get("panel")!.part.name!
      const name = label(0, -1)
      assert.equal(label(1, 3), name)
      assert(signs[kind].some(([text]) => text.name === name))
      names.add(name)
    }
    assert(names.size > 1)
  }
})

test("整数与半格墙上的灯牌转向四面时，逐格笔画、边灯和背板保持一致", () => {
  function draw(turn: number, shift: number) {
    const scene = defineBuilding({
      name: "试挂",
      build: ({ place }) => [place("sign", marquee, {
        seed: 1, params: { kind: 1, index: 6 }, transform: { rotate: turn * 90, translate: [shift, shift, shift] },
      })],
    })
    const { cells, materials, warnings } = rasterize(scene)
    assert.deepEqual(warnings, [])
    const local = []
    for (let i = 0; i < cells.length; i += 5) {
      let x = cells[i], z = cells[i + 2]
      for (let j = 0; j < turn; j++) [x, z] = [-z, x]
      local.push({ x, y: cells[i + 1], z, material: materials[cells[i + 3]] })
    }
    const left = Math.min(...local.map((v) => v.x))
    const back = Math.min(...local.map((v) => v.z))
    return local.map(({ x, y, z, material }) => [x - left, y, z - back, material].join()).sort()
  }
  const expected = draw(0, 0)
  for (let turn = 0; turn < 4; turn++) {
    for (const shift of [0, 0.5]) assert.deepEqual(draw(turn, shift), expected)
  }
})
