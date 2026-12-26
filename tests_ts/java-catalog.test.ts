import { test } from "node:test"
import assert from "node:assert/strict"
import { catalog, searchBlocks } from "../src/java/catalog.ts"
import type { JavaPack } from "../src/java/models.ts"

// Synthetic models make search tests independent of an installed resource pack.
const ids = [
  "oak_fence",
  "spruce_fence",
  "iron_bars",
  "oak_slab",
  "stone",
  "test_block",
  "command_block",
  "repeating_command_block",
  "red_stained_glass",
  "magenta_stained_glass",
  "fletching_table",
  "cherry_stairs",
  "mystery_glass",
]
const pack: JavaPack = {
  models: {
    headers: Uint32Array.from(ids.flatMap(() => [1, 0, 6, 0])),
    fast: new Float32Array(),
    refs: new Uint32Array(),
    quads: new Float32Array(),
    atlas: new Uint8Array(),
    surfaces: new Uint8Array(),
    info: { side: 16, layers: 0, atlasWidth: 0, atlasHeight: 0 },
  },
  blocks: ids.map((key, model) => ({
    id: "minecraft:" + key,
    model,
    color: key === "stone" ? "#eeeeee" : "#2d2112",
    defaults: {},
    states: { "": model },
  })),
}
const items = catalog(pack)
const find = (query: string, shape?: string) => searchBlocks(items, { query, shape }).map((b) => b.id.slice(10))
test("建筑方块按中文名称、形状别名、英文 ID 或组合词查找", () => {
  assert.deepEqual(find("橡木半砖"), ["oak_slab"])
  assert.deepEqual(find("木 栏杆"), ["oak_fence", "spruce_fence"])
  assert.deepEqual(find("栅栏"), ["iron_bars", "oak_fence", "spruce_fence"])
  assert.deepEqual(find("护栏", "pane"), ["iron_bars"])
  assert.deepEqual(
    searchBlocks(items, { preferShape: "fence" })
      .slice(0, 3)
      .map((b) => b.id.slice(10)),
    ["iron_bars", "oak_fence", "spruce_fence"],
  )
  assert.equal(find("红色玻璃")[0], "red_stained_glass")
  assert.equal(find("制箭台")[0], "fletching_table")
  assert.equal(find("楼梯")[0], "cherry_stairs")
  assert.equal(find("命令方块")[0], "command_block")
  assert.equal(find("MINECRAFT:IRON_BARS")[0], "iron_bars")
  assert.equal(items.find((item) => item.id.endsWith("mystery_glass"))?.name, "mystery_glass")
})
test("配色时保留特殊用途方块但优先推荐建筑材料", () => {
  const candidates = items.filter((b) => b.id.endsWith(":stone") || b.id.endsWith("_block"))
  const first = searchBlocks(candidates, { color: "#2d2112" })
  assert.equal(first.length, 4)
  assert.equal(first[0].name, "石头")
  assert.equal(searchBlocks(candidates, { query: "测试方块", color: "#eeeeee" })[0].id, "minecraft:test_block")
  const byColor = searchBlocks(items, { shape: "cube", color: "#eeeeee" })
  assert.equal(byColor[0].name, "石头")
  assert.throws(() => searchBlocks(items, { color: "red" }), /#rrggbb/)
})
