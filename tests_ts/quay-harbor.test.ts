import assert from "node:assert/strict"
import { test } from "node:test"
import { readFileSync } from "node:fs"
import { defineBuilding, measure, type Building } from "astra-canvas"
import house, { housePlan } from "../buildings/shared/architecture/folk/quay-house/scene.ts"
import pergola, { pergolaPlan } from "../buildings/shared/parts/special/quay-pergola/scene.ts"

import { connectedVolume } from "./connected-volume.ts"

function volume(building: Building, params = {}, size?: number[]) {
  if (size) assert.deepEqual(measure(building, { params }).size, size)
  const bindings =
    building === house
      ? "architecture/folk/quay-house"
      : building === pergola
        ? "parts/special/quay-pergola"
        : undefined
  const java =
    bindings &&
    JSON.parse(
      readFileSync(new URL("../buildings/shared/" + bindings + "/java.json", import.meta.url), "utf8"),
    )
  return connectedVolume({ ...building, params: { ...building.params, ...params } }, (name) => {
    if (java) assert(java[name], name)
  })
}

test("盗贼贸易岛 B6 的收分、陡坡和连层梯井随尺寸变化", () => {
  for (const p of [
    {},
    { width: 15, depth: 19, floors: 4, tone: 1, stilts: 5 },
    { width: 23, depth: 11, floors: 2, stilts: 1, tone: 2 },
  ]) {
    const { width, height, depth, a, b, attic, stilts, eave } = housePlan(p)
    const at = volume(house, p, [width, height, depth])
    assert.equal(at(a - 1, stilts + 1, b - 1), "post")
    assert.equal(at(a, stilts + 7, b), "post")
    for (let y = stilts + 1; y <= attic; y++) {
      assert.equal(at(-2, y, -1), "ladder")
      assert.equal(at(-2, y, -2), "post")
    }
    for (let x = 1; x <= eave; x++) {
      const y = attic + 2 * (eave - x)
      assert(at(x, y, 0))
      assert(!at(x, y + 1, 0))
    }
  }
})

test("The Haven Island 的两格顶网和七格遮伞能独立延展、收起", () => {
  for (const p of [
    {},
    { bays: 3, height: 8, tone: 1, stilts: 7 },
    { bays: 2, height: 11, tone: 2, shade: 0, stilts: 1 },
    { bays: 4 },
  ]) {
    const { a, bays, width, height, depth, stilts, canopy } = pergolaPlan(p)
    const at = volume(pergola, p, [width, height, depth])
    for (let x = 1 - a; x < a; x++)
      for (let z = -3; z <= 3; z++) {
        assert.equal(!!at(x, stilts + canopy, z), z % 2 !== 0 || (x + a - 1) % 2 === 0)
      }
    assert.equal(width, 10 * bays + 3)
    assert.equal(!!at(a - 3, stilts + 1, 8), p.shade !== 0)
    if (p.shade !== 0) for (let z = 5; z <= 11; z++) assert(at(a - 3, stilts + 5, z))
  }
})

test("门廊和格棚对齐后，栈道全长三格宽、三格高且无台阶", () => {
  for (const { depth, stilts, bays, shade } of [
    { depth: 11, stilts: 7, bays: 1, shade: 1 },
    { depth: 19, stilts: 3, bays: 2, shade: 1 },
    { depth: 15, stilts: 11, bays: 3, shade: 0 },
  ]) {
    const { front } = housePlan({ depth, stilts }),
      landing = pergolaPlan({ bays, shade, stilts })
    const start = front + 5
    const dock = defineBuilding({
      name: "靠岸",
      build: ({ place }) => [
        place("house", house, { params: { depth, stilts } }),
        place("pier", pergola, { params: { bays, shade, stilts }, transform: { translate: [0, 0, start] } }),
      ],
    })
    const at = volume(dock)
    for (let z = 0; z <= start + landing.front; z++)
      for (let x = -1; x <= 1; x++) {
        assert(at(x, stilts, z), [x, stilts, z].join())
        for (let h = 1; h <= 3; h++) assert(!at(x, stilts + h, z), [x, stilts + h, z].join())
      }
  }
})
