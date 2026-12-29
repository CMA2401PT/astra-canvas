import assert from "node:assert/strict"
import { test } from "node:test"
import { measure, type Building } from "astra-canvas"
import porch, { porticoPlan } from "../buildings/shared/parts/stone-arch/forum-portico/scene.ts"
import hall, { rotundaPlan } from "../buildings/shared/architecture/classical/forum-rotunda/scene.ts"
import dormer, { dormerPlan } from "../buildings/shared/parts/stone-arch/forum-dormer/scene.ts"

import { connectedVolume } from "./connected-volume.ts"

function inspect(piece: Building, params: Record<string, number>, size: number[]) {
  assert.deepEqual(measure(piece, { params }).size, size)
  let w = 0,
    h = 0,
    d = 0
  const at = connectedVolume({ ...piece, params: { ...piece.params, ...params } }, (name, x, y, z) => {
    assert(piece.palette?.[name].java, name)
    w = Math.max(w, 2 * Math.abs(x) + 1)
    h = Math.max(h, y + 1)
    d = Math.max(d, 2 * Math.abs(z) + 1)
  })
  assert.deepEqual([w, h, d], size)
  return at
}

test("山花柱廊按跨度布柱，五格中门贯通，红瓦坡面按半格上升", () => {
  for (const options of [
    {},
    { bays: 4, rows: 2, height: 8, cell: 0, tone: 1 },
    { bays: 10, rows: 12, height: 22 },
  ] as Record<string, number>[]) {
    const p = porticoPlan(options)
    const at = inspect(porch, options, [p.width, p.height, p.depth])
    for (let x = -2; x <= 2; x++)
      for (let z = -p.b - 4; z <= p.b + 4; z++) {
        assert(at(x, 0, z))
        for (let y = 1; y <= 5; y++) assert(!at(x, y, z))
      }
    for (let x = 1; x <= p.a + 1; x++) {
      const run = p.a + 3 - x,
        y = p.h + 5 + Math.floor(run / 2)
      const mat = at(x, y, 0)
      assert.equal(mat, (p.tone ? "verdigris" : "brick") + (run % 2 ? "" : "Half"))
      assert(!at(x, y + 1, 0))
    }
  }
  const at = inspect(porch, {}, [35, 29, 41])
  for (const side of [-1, 1]) for (const z of [0, side]) assert.equal(at(side * 13, 8, z), "wall")
  for (const x of [3, 8, 13])
    for (const z of [16, 17]) {
      assert.equal(at(x, 8, z), "wall")
      assert.equal(at(x, 9, z), "band")
      assert.equal(at(x, 10, z), "ocean")
      assert.equal(at(x, 11, z), "ocean")
      assert.equal(at(x, 12, z), "iris")
    }
})

test("圆厅七格门洞和大厅净空，方形天窗开闭不留额外孔洞", () => {
  for (const options of [
    {},
    { radius: 11, height: 12 },
    { radius: 23, height: 21, glass: 1, tone: 1 },
    { radius: 31, height: 30, glass: 1 },
  ] as Record<string, number>[]) {
    const p = rotundaPlan(options)
    const at = inspect(hall, options, [p.width, p.height, p.depth])
    for (let x = -3; x <= 3; x++)
      for (let z = 0; z <= p.r; z++) {
        assert(at(x, 0, z))
        for (let y = 1; y <= 9; y++) assert(!at(x, y, z))
      }
    for (let x = -p.r; x <= p.r; x++)
      for (let z = -p.r; z <= p.r; z++) {
        if (Math.hypot(x, z) <= p.r - 4) for (let y = 1; y < p.h; y++) assert(!at(x, y, z))
        if (Math.hypot(x, z) > p.r) continue
        const top = []
        for (let y = p.h; y < p.height; y++) if (at(x, y, z)) top.push(y)
        if (Math.max(Math.abs(x), Math.abs(z)) < p.eye) {
          assert.deepEqual(top, p.glass ? [p.oculus] : [])
          if (p.glass) assert.equal(at(x, p.oculus, z), "glass")
        } else assert(top.length > 0, `穹顶漏空 ${x},${z}`)
      }
  }
})

test("卷草老虎窗保留后方接缝、退入两格的窗花和窗外花槽", () => {
  for (const options of [
    {},
    { radius: 4, run: 2, knee: 5 },
    { radius: 8, run: 5, knee: 8, tone: 1 },
    { radius: 10, run: 7, knee: 10 },
  ] as Record<string, number>[]) {
    const p = dormerPlan(options)
    const at = inspect(dormer, options, [p.width, p.height, p.depth])
    assert.equal(at(0, p.h, p.d - 2), "light")
    assert.equal(at(1, 3, p.d - 2), p.tone ? "blue" : "amber")
    assert.equal(at(0, 2, p.d - 1), "blossom")
    for (let x = 3; x < p.r; x++) {
      const y = p.h + p.r - x
      assert.equal(at(x, y, p.d), "right")
      assert.equal(at(-x, y, p.d), "left")
    }
    for (let x = 3 - p.r; x <= p.r - 3; x++)
      for (let z = -p.d; z < p.d - 2; z++) for (let y = 1; y < p.h; y++) assert(!at(x, y, z))
  }
})
