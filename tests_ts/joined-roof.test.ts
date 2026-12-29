import assert from "node:assert/strict"
import { test } from "node:test"
import { defineBuilding, rasterize } from "astra-canvas"
import {
  cover,
  eaves,
  joinedTiles,
  roofField,
  roofPalette,
  type Bay,
} from "../buildings/shared/parts/chinese/joined-roof/scene.ts"
import { loadDocument } from "../src/workspace/load.ts"

function tiles(rects: Bay[], holes: Bay[] = [], rise = 11) {
  const roof = defineBuilding({
    name: "试檐",
    palette: roofPalette,
    fills: { joinedTiles },
    build: () => [cover("tile", rects, { holes, rise })],
  })
  const { cells, materials, warnings } = rasterize(roof)
  assert.deepEqual(warnings, [])
  const columns = new Map<string, Map<number, string>>()
  for (let i = 0; i < cells.length; i += 5) {
    const key = cells[i] + "," + cells[i + 2]
    if (!columns.has(key)) columns.set(key, new Map())
    columns.get(key)!.set(cells[i + 1], materials[cells[i + 3]].split("::").at(-1)!)
  }
  return columns
}

test("先合檐口再起坡，分开画、重叠画、颠倒顺序得到同一个屋顶", () => {
  const a: Bay = [-22, -8, 22, 8],
    b: Bay = [-8, 0, 8, 30]
  const tiled = tiles([a, b])
  assert.deepEqual(tiled, tiles([b, a, b]))
  assert.deepEqual(
    tiled,
    tiles([
      [-22, -8, 3, 8],
      [4, -8, 22, 8],
      [-8, 9, 8, 30],
    ]),
  )
  const field = roofField([a, b])
  assert.equal(field.at(9, 9), -1)
  for (let i = 1; i <= 8; i++) {
    const q = 9 - i
    assert.equal(field.at(q, q), i - 1)
    assert([...tiled.get(q + "," + q)!.values()].includes("valley"))
  }
  const cut: Bay = [-3, -2, 3, 2]
  const opened = tiles([a, b], [cut])
  for (const [key, c] of tiled) {
    const [x, z] = key.split(",").map(Number)
    if (Math.abs(x) <= 3 && Math.abs(z) <= 2) assert(!opened.has(key))
    else if (Math.abs(x) > 4 || Math.abs(z) > 3) assert.deepEqual(c, opened.get(key))
  }
  assert.throws(() => cover("bad", [[2, 0, 1, 3]]), /矩形/)
  assert.throws(() => cover("bad", [], {}), /矩形/)
})

test("五种布局每列只有一层连续瓦面，相邻瓦柱均有侧面搭接，天井与凹口保持敞开", () => {
  for (const form of [0, 1, 2, 3, 4])
    for (const options of [
      { width: 43, depth: 17, reach: 11, wing: 17, rise: 6 },
      { width: 77, depth: 29, reach: 41, wing: 19, rise: 17 },
    ]) {
      const plan = eaves({ ...options, form })
      const cols = tiles(plan, [], options.rise)
      const { west, north, width, depth } = roofField(plan)
      for (let x = west; x < west + width; x++)
        for (let z = north; z < north + depth; z++) {
          const col = cols.get([x, z].join())
          assert.equal(
            !!col,
            plan.some(([w, n, e, s]) => w <= x && x <= e && n <= z && z <= s),
          )
          if (!col) continue
          assert.equal(col.size, Math.max(...col.keys()) - Math.min(...col.keys()) + 1)
          for (const id of [
            [x - 1, z],
            [x, z - 1],
          ]) {
            const next = cols.get(id.join())
            if (next)
              assert(
                [...col.keys()].some((y) => next.has(y)),
                String([form, x, z]),
              )
          }
        }
      if (form === 4) assert(!cols.has("0," + Math.round(options.depth / 2 + 3)))
    }
})

test("听云阁台阶、门洞、下层与木梯连续，上层房间内不穿瓦，所有部件相连", async () => {
  for (const [width, rise, tone] of [
    [79, 16, 0],
    [95, 21, 1],
  ]) {
    const doc = await loadDocument("@/projects/tingyun", { params: { width, rise, tone } })
    assert(!doc.sources.some((s) => s.endsWith(".schem")))
    const { cells, materials, sources, warnings } = rasterize(doc.project)
    assert.deepEqual(warnings, [])
    const blocks = new Map<number, string>()
    const key = (x: number, y: number, z: number) => x + 256 * z + 65536 * y
    for (let i = 0; i < cells.length; i += 5) {
      const x = cells[i],
        y = cells[i + 1],
        z = cells[i + 2]
      blocks.set(key(x, y, z), materials[cells[i + 3]])
      if (sources[cells[i + 4]] === "house/roof") assert(Math.abs(x) > 12 || Math.abs(z) > 6)
    }
    const platform = 51
    for (let z = platform + 2 * rise; z >= 0; z--)
      for (let x = -2; x <= 2; x++) {
        const h = rise - Math.max(0, Math.floor((z - platform) / 2))
        for (let i = 0; i <= 3; i++)
          assert.equal(blocks.has(key(x, h + i, z)), i === 0, String([x, h + i, z]))
      }
    for (let y = rise + 1; y <= rise + 14; y++) {
      assert(blocks.get(key(4, y, 0))?.endsWith("::ladder"))
      assert(blocks.has(key(4, y, -1)))
    }
    const todo = [key(0, rise, 0)]
    blocks.delete(todo[0])
    for (const k of todo)
      for (const n of [1, -1, 256, -256, 65536, -65536]) {
        if (blocks.delete(k + n)) todo.push(k + n)
      }
    assert.equal(blocks.size, 0, "存在悬空构件")
  }
})
