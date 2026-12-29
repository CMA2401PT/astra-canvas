import assert from "node:assert/strict"
import { test } from "node:test"
import { measure, rasterize, ROOT } from "astra-canvas"
import roof from "../buildings/shared/parts/chinese/jade-roof/scene.ts"

function volume(controls: Record<string, number>) {
  const result = rasterize(roof, { changes: { [ROOT]: { controls } } })
  assert.deepEqual(result.warnings, [])
  const cells = new Map<string, string>()
  for (let i = 0; i < result.cells.length; i += 5) {
    const key = result.cells.subarray(i, i + 3).join(",")
    cells.set(key, result.materials[result.cells[i + 3]].split("::")[1])
  }
  return cells
}

test("同一瓦顶适配方亭、长廊和殿堂，居中对称，起翘不改变柱顶接触面", () => {
  for (const [width, depth, rise] of [
    [13, 13, 6],
    [85, 13, 6],
    [31, 23, 10],
    [23, 43, 12],
    [43, 43, 19],
  ]) {
    const params = { width, depth, rise }
    const a = (width - 1) / 2,
      b = (depth - 1) / 2
    const bounds = measure(roof, { params })
    assert.deepEqual(bounds.min, [-a, 0, -b])
    assert.deepEqual(bounds.max, [a + 1, rise + 5, b + 1])
    const cells = volume(params)
    assert.equal(cells.get("0," + rise + ",0"), "jade")
    assert.equal(cells.get("0," + (rise + 4) + ",0"), "pin")
    for (const [key, material] of cells) {
      const [x, y, z] = key.split(",").map(Number)
      assert.equal(cells.get([-x, y, z].join(",")), material)
      assert.equal(cells.get([x, y, -z].join(",")), material)
    }
    for (let x = 2 - a; x <= a - 2; x++)
      for (let z = 2 - b; z <= b - 2; z++) assert(cells.has([x, 0, z].join(",")))
  }
})

test("翼角随 flare 抬升，脊高及檐中不动，正脊可去掉宝顶", () => {
  const low = volume({ flare: 0, finial: 0 }),
    high = volume({ flare: 4, finial: 0 })
  function top(cells: Map<string, string>, x: number, z: number) {
    for (let y = 20; y >= 0; y--) if (cells.has([x, y, z].join(","))) return y
    throw Error("瓦面缺格")
  }
  assert.equal(top(low, 0, 0), 10)
  assert.equal(top(high, 0, 0), 10)
  assert.equal(top(low, 0, 11), top(high, 0, 11))
  assert.equal(top(high, 15, 11) - top(low, 15, 11), 4)
})

test("楼阁开口只移除木顶上方且在柱网内部的瓦面与脊饰", () => {
  const params = { width: 39, depth: 33, rise: 14 }
  const all = volume(params)
  const cut = volume({ ...params, cutWidth: 17, cutDepth: 13 })
  for (const key of all.keys()) {
    const [x, y, z] = key.split(",").map(Number)
    if (y > 0 && Math.abs(x) <= 8 && Math.abs(z) <= 6) all.delete(key)
  }
  assert.deepEqual(cut, all)
})
