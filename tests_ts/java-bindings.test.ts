import { test, type TestContext } from "node:test"
import assert from "node:assert/strict"
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { ChunkRaster } from "../src/voxel/chunks.ts"
import { connectedModel, projectMaterials, resolveBlock, tileRowAt } from "../src/java/bindings.ts"
import { catalog } from "../src/java/catalog.ts"
import { readBindings } from "../src/java/files.ts"
import type { JavaBundle } from "../src/java/models.ts"
import { javaResources } from "../src/java/resources.ts"
import { JavaView } from "../src/studio/java/view.ts"
import { compilePaletteTextureSet } from "../src/studio/viewport/r2-palette.ts"
import { SECTION_MASK, SECTION_SHIFT, sectionCell } from "../src/voxel/section.ts"
import { pack } from "../src/workspace/package.ts"
import { loadDocument } from "../src/workspace/load.ts"
import { serve } from "../src/server/server.ts"
import { cli } from "./cli.ts"

const westFile = "./西门/scene.ts"
const eastFile = "@/东门/scene.ts"
const westBlocks = { gold: "minecraft:oak_fence", ruby: "minecraft:red_concrete", wood: "minecraft:oak_log" }
const eastBlocks = { gold: "minecraft:birch_fence" }

async function fixture(t: TestContext) {
  const dir = await mkdtemp(join(tmpdir(), "astra-java-"))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const town = join(dir, "镇")
  const west = join(town, "西门")
  const east = join(dir, "共享库", "东门")
  await mkdir(west, { recursive: true })
  await mkdir(east, { recursive: true })
  await writeFile(join(town, "astra.json"), JSON.stringify({ library: "../共享库" }))
  await writeFile(
    join(town, "scene.ts"),
    `
    import {defineBuilding} from "astra-canvas"
    import west from "./西门"
    import east from "@/东门"
    export default defineBuilding({name:"镇", build:({place})=>[
      place("west",west,{transform:{translate:[31,0,0]}}),
      place("east",east,{transform:{translate:[32,0,0]}}),
    ]})
  `,
  )
  await writeFile(
    join(west, "scene.ts"),
    `
    import {defineBuilding} from "astra-canvas"
    export default defineBuilding({
      name:"西门", namespace:"west",
      palette:{ruby:{name:"绯红",color:"#ee1932"}},
      fills:{accent:{name:"镶嵌",preview:"ruby",apply:()=>"ruby"}},
      build:()=>[
        {kind:"point",id:"rail",center:[0,0,0],fill:"gold"},
        {kind:"point",id:"inlay",center:[0,1,0],fill:"accent"},
        {kind:"box",id:"trunk",center:[.5,2.5,.5],size:[1,1,1],fill:"tree"},
        {kind:"point",id:"unbound",center:[0,3,0],fill:"silver"},
      ]
    })
  `,
  )
  await writeFile(
    join(east, "scene.ts"),
    `
    import {defineBuilding} from "astra-canvas"
    export default defineBuilding({ name:"东门", build:()=>[
      {kind:"point",id:"rail",center:[0,0,0],fill:"gold"}
    ]})
  `,
  )
  await writeFile(join(west, "java.json"), JSON.stringify(westBlocks))
  await writeFile(join(east, "java.json"), JSON.stringify(eastBlocks))
  return { dir, town, west, east }
}

async function rows(dir: string) {
  const doc = await loadDocument(dir)
  const patch = new ChunkRaster().update(doc.project)
  const bindings = await readBindings(doc)
  return projectMaterials(doc, doc.units, doc.snapshot.layer, bindings, patch.materials, patch.changed)
    .map(({ building, key, block, count }) => ({ building, key, block, count }))
    .sort((a, b) => (a.building + a.key).localeCompare(b.building + b.key))
}

test("两个叶子各自解释 gold，内置填充与私有材质在独立打开、组合和打包后保持一致", async (t) => {
  const { dir, town, west, east } = await fixture(t)
  const all = await rows(town)
  assert.deepEqual(
    all.filter((r) => r.building === "西门"),
    await rows(west),
  )
  assert.deepEqual(
    all.filter((r) => r.building === "东门"),
    await rows(east),
  )
  assert.equal(all.length, 5)
  assert.deepEqual(Object.fromEntries(all.filter((r) => r.building === "西门").map((r) => [r.key, r.block])), {
    ...westBlocks,
    silver: undefined,
  })
  assert.equal(all.find((r) => r.building === "东门")?.block, eastBlocks.gold)
  const out = await pack(await loadDocument(town), join(dir, "旅行包"))
  await rm(join(dir, "共享库"), { recursive: true })
  await rm(town, { recursive: true })
  assert.deepEqual(await rows(out), all)
})

test("默认绑定跟随打包后的真实定义，副本解除绑定不会改动原作", async (t) => {
  const { dir, east } = await fixture(t)
  const original = await loadDocument(east, {}, join(dir, "共享库"))
  const copy = await pack(original, join(dir, "东门副本"))
  const result = JSON.parse(cli(["bindings", copy, "--unbind", "gold"]))
  assert.equal(result.file, "@/东门/scene.ts")
  assert.equal((await rows(copy))[0].block, undefined)
  assert.equal((await rows(east))[0].block, eastBlocks.gold)
  await assert.rejects(readFile(join(copy, "java.json")), { code: "ENOENT" })
})

test("Java 留空不改变体素，跨建筑和分块的栅栏根据邻居连接，显式属性优先", async (t) => {
  const { town } = await fixture(t)
  const doc = await loadDocument(town)
  const bindings = await readBindings(doc)
  const raster = new ChunkRaster()
  const patch = raster.update(doc.project)
  assert.equal(patch.count, 5)
  // No material archive is needed to test projection and state selection.
  const pack: JavaBundle = {
    models: {
      headers: Uint32Array.of(0, 0, 0, 0, 2, 0, 6, 0, 2, 0, 16, 0, 2, 0, 16, 0),
      fast: new Float32Array(),
      refs: new Uint32Array(),
      quads: new Float32Array(),
      atlas: new Uint8Array(4),
      surfaces: new Uint8Array(4),
      info: { side: 1, layers: 1, atlasWidth: 1, atlasHeight: 1 },
    },
    blocks: [westBlocks.gold, eastBlocks.gold].map((id) => ({
      id,
      model: 1,
      color: "#996633",
      defaults: { east: "false", north: "false", south: "false", west: "false" },
      states: {
        "east=false,north=false,south=false,west=false": 1,
        "east=true,north=false,south=false,west=false": 2,
        "east=false,north=false,south=false,west=true": 3,
      },
      hashes: {
        "east=false,north=false,south=false,west=false": 11,
        "east=true,north=false,south=false,west=false": 12,
        "east=false,north=false,south=false,west=true": 13,
      },
    })),
    assets: {},
  }
  const items = catalog(pack)
  const textureSet = compilePaletteTextureSet({}, []).textureSet
  const view = new JavaView({ pack, items, textureSet })
  t.after(() => view.dispose())
  const project = () =>
    view.use(doc, doc.units, doc.snapshot.layer, bindings).project(patch.changed, raster.update(doc.project))
  bindings[westFile] = { gold: westBlocks.gold }
  const request = view.use(doc, doc.units, doc.snapshot.layer, bindings)
  // A new request may arrive while the worker is still generating this patch.
  const later = view.use(doc, doc.units, doc.snapshot.layer, {})
  assert.equal(request.cache, later.cache)
  const first = request.project(patch.changed, patch)
  assert.equal(first.count, 2)
  assert.deepEqual(first.warnings, [])
  const tileAt = (x: number) => first.scene.tiles.get((x >> SECTION_SHIFT) + ",0,0")
  assert.equal(first.scene.materialAt(tileAt(31)!, 31, 0, 0, 0), westBlocks.gold)
  assert.equal(first.scene.materialAt(tileAt(32)!, 32, 0, 0, 0), eastBlocks.gold)
  const westEncoded = new Uint32Array(4096)
  assert.equal(first.scene.encodeTile(tileAt(31)!, westEncoded), true)
  const eastEncoded = new Uint32Array(4096)
  assert.equal(first.scene.encodeTile(tileAt(32)!, eastEncoded), true)
  assert.equal(westEncoded[sectionCell(31 & SECTION_MASK, 0, 0)], 12)
  assert.equal(eastEncoded[sectionCell(32 & SECTION_MASK, 0, 0)], 13)
  const westSlot = resolveBlock(items, westBlocks.gold)
  const eastSlot = resolveBlock(items, eastBlocks.gold)
  assert.equal(
    connectedModel(westSlot, (dx) => (dx === 1 ? eastSlot : undefined), pack.models.headers),
    2,
  )
  assert.equal(
    connectedModel(eastSlot, (dx) => (dx === -1 ? westSlot : undefined), pack.models.headers),
    3,
  )
  const forced = resolveBlock(items, "oak_fence[east=false]")
  assert.equal(
    connectedModel(forced, (dx) => (dx === 1 ? eastSlot : undefined), pack.models.headers),
    1,
  )
  assert.throws(() => resolveBlock(items, "oak_fence[up=true]"), /无效/)
  bindings[eastFile] = {}
  const next = project()
  assert.equal(next.count, 1)
  assert.equal(next.stats.chunks, 1)
  assert.equal(next.stats.recomputed, 0)
  bindings[westFile] = {}
  assert.equal(project().count, 0)
  assert.equal(raster.update(doc.project).count, 5)
})

function post(base: string, payload: unknown, origin = base) {
  return fetch(base + "/java/bind", {
    method: "POST",
    headers: { origin, "content-type": "application/json" },
    body: JSON.stringify(payload),
  })
}

test("工作台拒绝无关路径、只读或过期请求，两个窗口同时解绑只有一方成功", async (t) => {
  const { town, west, east } = await fixture(t)
  const server = await serve(town)
  t.after(server.close)
  const readonly = await serve(town, 0, true)
  t.after(readonly.close)
  const { url, doc } = server
  const snapshot = await (await fetch(url + "/snapshot")).json()
  const change = { code: doc.snapshot.code, file: westFile, key: "gold", previous: westBlocks.gold }
  assert.equal((await post(readonly.url, change)).status, 403)
  assert.equal((await post(url, change, "https://example.org")).status, 403)
  assert.equal((await post(url, { ...change, code: "stale" })).status, 409)
  assert.equal(
    (await post(url, { ...change, file: "../共享库/东门/scene.ts", previous: eastBlocks.gold })).status,
    400,
  )
  assert.equal((await post(url, { ...change, file: eastFile, key: "ruby", previous: undefined })).status, 400)
  assert.deepEqual(await readBindings(doc), { [westFile]: westBlocks, [eastFile]: eastBlocks, "./scene.ts": {} })
  const replies = await Promise.all([post(url, change), post(url, change)])
  assert.equal(replies.filter((r) => r.ok).length, 1)
  assert.match((await replies.find((r) => !r.ok)!.json()).error, /已被修改/)
  const after = await (await fetch(url + "/java/bindings")).json()
  assert.deepEqual(after[westFile], { ruby: westBlocks.ruby, wood: westBlocks.wood })
  assert.deepEqual(after[eastFile], eastBlocks)
  assert.deepEqual((await readdir(west)).sort(), ["java.json", "scene.ts"])
  assert.deepEqual(JSON.parse(await readFile(join(east, "java.json"), "utf8")), eastBlocks)
  assert.deepEqual(await (await fetch(url + "/snapshot")).json(), snapshot)
})

test("从父工程给两座建筑写入不同方块，独立进入后仍读到各自的文件", async (t) => {
  const resources = await javaResources().catch((e) => {
    if (!e.message.includes("未找到 Java 资源")) throw e
    t.skip("未安装可选 Java 资源")
  })
  if (!resources) return
  const { town, west, east } = await fixture(t)
  const server = await serve(town)
  t.after(server.close)
  const { url, doc } = server
  const change = { code: doc.snapshot.code, key: "gold" }
  for (const [file, previous, block] of [
    [westFile, westBlocks.gold, "gold_block"],
    [eastFile, eastBlocks.gold, "iron_bars"],
  ]) {
    const res = await post(url, { ...change, file, previous, block })
    assert.equal(res.status, 200)
    assert.equal((await res.json())[file].gold, "minecraft:" + block)
  }
  assert.equal((await rows(west)).find((r) => r.key === "gold")?.block, "minecraft:gold_block")
  assert.equal((await rows(east)).find((r) => r.key === "gold")?.block, "minecraft:iron_bars")
  assert.deepEqual((await loadDocument(town)).snapshot.layer, {})
})
