import assert from "node:assert/strict"
import test from "node:test"
import { measure, rasterize } from "astra-canvas"
import lintel, { lintelPlan } from "../buildings/shared/parts/stone-arch/relic-lintel/scene.ts"

test("柱轴落在门楣承托面，换冠后外灯垂距不变，内灯缩短", () => {
  for (const p of [
    { span: 29, drop: 3, crown: 0 },
    { span: 57, drop: 13, crown: 1 },
    { span: 71, drop: 16, crown: 1 },
  ]) {
    const { width, height, depth, r, post, drop, crown } = lintelPlan(p)
    assert.deepEqual(measure(lintel, { params: p }).size, [width, height, depth])
    const { cells, warnings } = rasterize({ ...lintel, params: { ...lintel.params, ...p } })
    assert.deepEqual(warnings, [])
    const bottom = new Map<number, number>()
    for (let i = 0; i < cells.length; i += 5) {
      if (cells[i + 2] === 0) bottom.set(cells[i], Math.min(cells[i + 1], bottom.get(cells[i]) ?? Infinity))
    }
    assert.equal(bottom.get(0), -2)
    for (const side of [-1, 1]) {
      assert.equal(bottom.get(side * post), 0)
      assert.equal(bottom.get(side * (r + 3)), crown ? -Math.ceil(drop / 2) : -drop)
      assert.equal(bottom.get(side * (r + 11)), -drop)
    }
  }
})
