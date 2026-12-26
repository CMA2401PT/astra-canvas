import { test } from "node:test"
import assert from "node:assert/strict"
import { strToU8, zipSync } from "fflate"
import { javaResources } from "../src/java/resources.ts"
import { decodePack } from "../src/java/models.ts"

test("压缩模型包缺文件或记录截断时明确报错", () => {
  const files = {
    "assets/textures-info.json": strToU8(JSON.stringify({ side: 1, layers: 1, atlasWidth: 1, atlasHeight: 1 })),
    "assets/atlas-color.bin": new Uint8Array(4),
    "assets/surface-layers.bin": new Uint8Array(4),
  }
  assert.throws(() => decodePack(zipSync(files)), /缺少 headers.bin/)
  assert.throws(() => decodePack(zipSync({ ...files, "assets/headers.bin": new Uint8Array(15) })), /记录长度无效/)
})

test("Java 名称索引收拢状态，真实图集、连接模型、颜色可交付浏览器", async (t) => {
  const data = await javaResources().catch((e) => {
    if (!e.message.includes("未找到 Java 资源")) throw e
    t.skip("未安装可选 Java 资源")
  })
  if (!data) return
  assert.equal(data, await javaResources())
  const { blocks, models } = decodePack(data.bytes)
  assert.deepEqual(blocks, data.pack.blocks)
  assert.deepEqual(models, data.pack.models)
  const byId = new Map(blocks.map((b) => [b.id, b]))
  assert.equal(byId.size, blocks.length)
  for (const block of blocks) {
    assert.match(block.color, /^#[0-9a-f]{6}$/)
    const key = Object.entries(block.defaults)
      .sort()
      .map((pair) => pair.join("="))
      .join(",")
    assert.equal(block.states[key], block.model, block.id)
    assert.ok(models.headers[block.model * 4 + 2] > 0, block.id)
  }
  const stone = byId.get("minecraft:stone")!
  assert.equal(stone.states[""], stone.model)
  assert.equal(models.headers[stone.model * 4], 1)
  const water = byId.get("minecraft:water")!
  assert.equal(water.model, water.states["level=0"])
  const fence = byId.get("minecraft:oak_fence")!
  const connected = fence.states["east=true,north=false,south=false,west=true"]
  assert.ok(models.headers[connected * 4 + 2] > models.headers[fence.model * 4 + 2])
  assert.equal(models.headers[fence.model * 4], 2)
  assert.equal(models.headers[byId.get("minecraft:poppy")!.model * 4], 2)
  const tint = (id: string) => {
    const b = byId.get("minecraft:" + id)!
    const p = models.headers[b.model * 4 + 1] * 4
    return Array.from(models.fast.slice(p + 8, p + 11))
  }
  assert.deepEqual(tint("cherry_leaves"), [1, 1, 1])
  const [r, g, b] = tint("oak_leaves")
  assert.ok(g > r && g > b)
})
