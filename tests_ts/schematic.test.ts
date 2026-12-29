import test from "node:test"
import assert from "node:assert/strict"
import { gunzipSync } from "node:zlib"
import { cli } from "./cli.ts"
import { mkdtemp, readFile, writeFile, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { encodeSchematic, volumeOf } from "../src/java/sponge.ts"
import { exportSchematic } from "../src/java/schematic.ts"
import { loadDocument } from "../src/workspace/load.ts"
import { serve } from "../src/server/server.ts"
import { javaResources } from "../src/java/resources.ts"

// Independent big-endian reader for the NBT subset emitted by the exporter.
function readSchematic(file: Buffer) {
  const raw = gunzipSync(file)
  let p = 0
  function short() {
    p += 2
    return raw.readUInt16BE(p - 2)
  }
  function int() {
    p += 4
    return raw.readInt32BE(p - 4)
  }
  function bytes(n: number) {
    p += n
    return raw.subarray(p - n, p)
  }
  function compound() {
    const object: Record<string, unknown> = {}
    while (true) {
      const type = raw[p++]
      if (type === 0) return object
      const name = bytes(short()).toString()
      assert(!Object.hasOwn(object, name))
      switch (type) {
        case 2:
          object[name] = short()
          break
        case 3:
          object[name] = int()
          break
        case 7:
          object[name] = bytes(int())
          break
        case 10:
          object[name] = compound()
          break
        case 11:
          object[name] = Array.from({ length: int() }, int)
          break
        default:
          throw Error("Unexpected NBT type " + type)
      }
    }
  }
  assert.equal(raw[p++], 10)
  assert.equal(short(), 0)
  const root = compound()
  assert.equal(p, raw.length)
  assert.deepEqual(Object.keys(root), ["Schematic"])
  const result = root.Schematic as {
    Version: number
    DataVersion: number
    Offset: number[]
    Width: number
    Height: number
    Length: number
    Metadata: { AstraCanvas: { Min: number[] } }
    Blocks: { Data: Buffer; Palette: Record<string, number> }
  }
  assert.equal(result.Version, 3)
  assert.equal(result.DataVersion, 5023)
  assert.deepEqual(result.Offset, [0, 0, 0])
  return result
}

test("Sponge v3 在 256 KiB 边界拆开 VarInt，保留大段空气和 XYZ 尺寸", async () => {
  const palette = new Map([["minecraft:air", 0]])
  for (let i = 1; i <= 16384; i++) palette.set("test:b" + i, i)
  const page = 256 * 1024
  const file = await encodeSchematic({
    size: [512, 3, 512],
    min: [-100, 0, -200],
    palette,
    positions: Uint32Array.of(0, page - 1, 2 * page + 3),
    ids: Uint32Array.of(127, 128, 16384),
  })
  const { Width, Height, Length, Blocks, Metadata } = readSchematic(file)
  assert.deepEqual([Width, Height, Length], [512, 3, 512])
  assert.deepEqual(Metadata.AstraCanvas.Min, [-100, 0, -200])
  assert.equal(Blocks.Palette["test:b16384"], 16384)
  const expected = Buffer.alloc(3 * page + 3)
  expected[0] = 127
  expected.set([128, 1], page - 1)
  expected.set([128, 128, 1], 2 * page + 4)
  assert(Blocks.Data.equals(expected))
  assert.equal(volumeOf([65535, 1, 1]), 65535)
  assert.throws(() => volumeOf([65536, 1, 1]), /单边/)
  assert.throws(() => volumeOf([50000, 1, 50000]), /上限/)
})

test("导出使用最终格子，保留负坐标、朝向、跨分块连接，未绑定不改变边界", async (t) => {
  const resources = await javaResources().catch((e) => {
    if (!e.message.includes("未找到 Java 资源")) throw e
    t.skip("未安装可选 Java 资源")
  })
  if (!resources) return
  const dir = await mkdtemp(join(tmpdir(), "astra-schem-"))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const scene = join(dir, "scene.ts")
  const binding = join(dir, "java.json")
  await writeFile(
    scene,
    `import {defineBuilding} from "astra-canvas"
 export default defineBuilding({name:"测试建筑",build:()=>[
 {kind:"point",id:"left",center:[-1,-2,8],fill:"rail"},
 {kind:"point",id:"right",center:[0,-2,8],fill:"rail"},
 {kind:"point",id:"steps",center:[0,-1,9],fill:"step"},
 {kind:"point",id:"tree",center:[-1,-1,8],fill:"leaf"},
 {kind:"point",id:"other",center:[-1,-1,9],fill:"pine"},
 {kind:"point",id:"hidden",center:[20,0,0],fill:"rail",hidden:true},
 {kind:"point",id:"edge",center:[1,-2,9],fill:"silver"}
 ]})`,
  )
  const doc = await loadDocument(dir)
  await assert.rejects(exportSchematic(doc), /没有已绑定/)
  await writeFile(binding, JSON.stringify({ rail: "minecraft:bad_id" }))
  await assert.rejects(exportSchematic(doc), /scene.ts · rail · .*bad_id/)
  await writeFile(
    binding,
    JSON.stringify({
      rail: "iron_bars",
      step: "oak_stairs[facing=west,half=top]",
      leaf: "oak_leaves",
      pine: "oak_leaves[persistent=false]",
    }),
  )
  const out = join(dir, "test.schem")
  const cmd = ["export", dir, "--out", out]
  const summary = JSON.parse(cli(cmd))
  assert.equal(summary.blocks, 5)
  assert.equal(summary.unbound, 1)
  assert.deepEqual(summary.min, [-1, -2, 8])
  assert.deepEqual(summary.size, [3, 2, 2])
  const file = await readFile(out)
  const { Blocks } = readSchematic(file)
  const names = Object.fromEntries(Object.entries(Blocks.Palette).map(([name, id]) => [id, name]))
  const air = "minecraft:air"
  assert.deepEqual(
    Array.from(Blocks.Data, (id) => names[id]),
    [
      "minecraft:iron_bars[east=true,north=false,south=false,waterlogged=false,west=false]",
      "minecraft:iron_bars[east=false,north=false,south=false,waterlogged=false,west=true]",
      air,
      air,
      air,
      air,
      "minecraft:oak_leaves[distance=7,persistent=true,waterlogged=false]",
      air,
      air,
      "minecraft:oak_leaves[distance=7,persistent=false,waterlogged=false]",
      "minecraft:oak_stairs[facing=west,half=top,shape=straight,waterlogged=false]",
      air,
    ],
  )
  assert.throws(() => cli(cmd), /--force/)
  assert((await readFile(out)).equals(file))
  const solo = await exportSchematic(await loadDocument(dir, { solo: "left" }))
  assert.equal(solo.blocks, 1)
  assert(!gunzipSync(solo.bytes).includes("east=true"))
})

test("工作台导出拒绝跨站或过期快照", async (t) => {
  const service = await serve("buildings/projects/towns/solstice", 0, false, { defaults: true })
  t.after(service.close)
  const post = (origin: string) =>
    fetch(service.url + "/java/schem", {
      method: "POST",
      headers: { origin, "content-type": "application/json" },
      body: JSON.stringify({ code: "old", layer: {} }),
    })
  assert.equal((await post("https://example.com")).status, 403)
  assert.equal((await post(service.url)).status, 409)
})
