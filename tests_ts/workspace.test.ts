import { test, type TestContext } from "node:test"
import assert from "node:assert/strict"
import { join, sep } from "node:path"
import { tmpdir } from "node:os"
import { mkdtemp, mkdir, writeFile, readFile, rm, rename } from "node:fs/promises"
import { composeProject, isolate, makeMark, rasterize, defineBuilding, type Layer } from "astra-canvas"
import { loadDocument } from "../src/workspace/load.ts"
import { serve } from "../src/server/server.ts"
import { importModel, inventory, pack } from "../src/workspace/package.ts"
import { listBuildings } from "../src/workspace/catalog.ts"
import { buildings, inside } from "../src/workspace/paths.ts"
import { cli } from "./cli.ts"
import { encodeSchematic } from "../src/java/sponge.ts"

async function directory(t: TestContext) {
  const dir = await mkdtemp(join(tmpdir(), "astra-units-"))
  t.after(() => rm(dir, { recursive: true, force: true }))
  return dir
}

test("作品打包只携带实际依赖，子目录和共享建筑都可以在副本内解析", async (t) => {
  const dir = await directory(t)
  const original = await loadDocument(join(buildings, "projects", "showcase", "landscape-town"))
  const path = await pack(original, join(dir, "松湾 副本"))
  const copy = await loadDocument(path)
  assert.deepEqual(copy.project.scene, original.project.scene)
  assert(copy.sources.every((source) => inside(path, source)))
  assert(
    copy.sources.some((source) => source.endsWith(join("shared", "nature", "trees", "cherry-tree", "scene.ts"))),
  )
  assert(copy.sources.some((source) => source.endsWith(join("landscape-town", "block", "scene.ts"))))
  assert(!copy.sources.some((source) => source.includes(sep + "atlas" + sep)))
})

test("新作品可以直接输出到多级目录，重复导出默认保留旧文件", async (t) => {
  const dir = await directory(t)
  const work = join(dir, "春 日")
  cli(["new", work])
  const output = join(dir, "out", "分镜", "view.json")
  const args = ["evaluate", work, "--out", output]
  const { voxels } = JSON.parse(cli(args))
  assert.equal(JSON.parse(await readFile(output, "utf8")).cells.length, voxels * 5)
  await writeFile(output, "原稿")
  assert.throws(() => cli(args), /--force/)
  assert.equal(await readFile(output, "utf8"), "原稿")
  assert.equal(JSON.parse(cli([...args, "--force"])).voxels, voxels)
})

test("相对目录、库路径、共享部件与私有材料都由真实的源文件标识", async (t) => {
  const root = await directory(t)
  const town = join(root, "镇"),
    lib = join(root, "收藏")
  await mkdir(join(town, "村"), { recursive: true })
  await mkdir(join(lib, "窗口"), { recursive: true })
  await writeFile(join(root, "astra.json"), JSON.stringify({ library: "收藏" }))
  await writeFile(
    join(town, "scene.ts"),
    `
    import { defineBuilding } from "astra-canvas"
    import house from "./村"
    import window from "@/窗口"
    export default defineBuilding({ name:"镇",build:({place})=>[place("row",house),place("outside",window)] })
  `,
  )
  await writeFile(
    join(town, "村/scene.ts"),
    `
    import { defineBuilding } from "astra-canvas"
    import window from "@/窗口/scene.ts"
    export default defineBuilding({ name:"村", build:({place})=>[
      place("pane",window,{transform:{translate:[8,0,0]}})
    ] })
  `,
  )
  const material = join(lib, "窗口/color.ts")
  await writeFile(material, 'export const tint="#1398ff"')
  await writeFile(
    join(lib, "窗口/scene.ts"),
    `
    import { defineBuilding } from "astra-canvas"
    import { tint } from "./color.ts"
    export default defineBuilding({ name:"窗",palette:{glass:{name:"蓝",color:tint}},
      build:()=>[{kind:"point",id:"cell",center:[0,0,0],fill:"glass"}]
    })
  `,
  )
  await writeFile(join(town, "edits.json"), '{"changes":{"outside":{"hidden":true}}}')
  assert.deepEqual((await listBuildings(town)).buildings, [".", "村"])
  const doc = await loadDocument(town)
  assert.equal(doc.instances.get("outside")?.definition, doc.instances.get("row/pane")?.definition)
  assert.equal(doc.project.palette["窗::glass"].color, "#1398ff")
  const details = inventory(doc)
  assert.deepEqual(details.files, ["./scene.ts", "./村/scene.ts", "@/窗口/color.ts", "@/窗口/scene.ts"])
  assert.equal(details.buildings.find((d) => d.file === "@/窗口/scene.ts")?.instances, 2)
  const service = await serve(town)
  t.after(service.close)
  const src = async (file: string) => fetch(service.url + "/source?" + new URLSearchParams({ name: file }))
  assert.equal((await src("../astra.json")).status, 404)
  assert.match((await (await src("@/窗口/color.ts")).json()).text, /1398ff/)
  await writeFile(material, 'export const tint="#ff7419"')
  assert.notEqual((await (await fetch(service.url + "/snapshot")).json()).code, doc.snapshot.code)
  const exported = await pack(await loadDocument(town), join(root, "旅行包"))
  await assert.rejects(() => pack(doc, exported), /已存在/)
  await rename(lib, join(root, "旧库"))
  const other = await loadDocument(exported)
  assert.equal(other.project.palette["窗::glass"].color, "#ff7419")
  assert.equal(other.index.get("outside")!.hidden, true)
  assert.equal(other.bounds.center[0], 8)
  assert(other.sources.every((f) => f.startsWith(exported + sep)))
})

test("导入 OBJ 的目录自带几何和颜色，移动原文件不影响它，损坏模型不留下半成品", async (t) => {
  const dir = await directory(t)
  const obj = join(dir, "门.obj")
  await writeFile(obj, 'mtllib "其他 色样.mtl" 原色.mtl\nv 0 0 0\nv 2 0 0\nv 0 2 0\nusemtl red\nf 1 2 3\n')
  await writeFile(join(dir, "其他 色样.mtl"), "newmtl grey\nKd 0.5 0.5 0.5")
  await writeFile(join(dir, "原色.mtl"), "newmtl red\nKd 1 0 0")
  const project = await importModel(obj, join(dir, "门"), { scale: 2 })
  await writeFile(obj, "not a model")
  assert.match(await readFile(join(project, "model.obj"), "utf8"), /^mtllib model\.mtl\n/)
  await importModel(join(project, "model.obj"), join(dir, "新门"))
  const doc = await loadDocument(project)
  assert.deepEqual(doc.bounds.size, [4, 4, 0])
  assert(Object.values(doc.project.palette).some((m) => m.color.toLowerCase() === "#ff0000"))
  assert.deepEqual(inventory(doc).files, ["./model.mtl", "./model.obj", "./scene.ts"])
  await assert.rejects(() => importModel(obj, join(dir, "损坏")))
  await assert.rejects(() => readFile(join(dir, "损坏/scene.ts")))
})

test("分件可直接裁剪入库、搜索和独立打包，损坏文件与错误范围不会留下半成品", async (t) => {
  const dir = await directory(t)
  const input = join(dir, "分件.schem")
  const data = await encodeSchematic({
    min: [304, 82, -197], size: [3, 2, 1],
    palette: new Map([["minecraft:air", 0], ["minecraft:bricks", 1]]),
    positions: Uint32Array.of(0, 3, 5), ids: Uint32Array.of(1, 1, 1),
  })
  await writeFile(input, data)
  const dest = join(dir, "hall")
  const cmd = ["import", input, "--out", dest, "--name", "朱楼", "--crop"]
  assert.throws(() => cli([...cmd, "0,2,0,3,4,1"]), /crop/)
  assert.throws(() => cli([...cmd, "0,1,0,3,2,"]), /crop/)
  cli([...cmd, "0,1,0,3,2,1"])
  assert.deepEqual((await listBuildings(dir, undefined, "朱楼")).matches, [{ path: "hall", title: "朱楼" }])
  assert.throws(() => cli([...cmd, "0,1,0,3,2,1"]), /已存在/)
  const copy = await pack(await loadDocument(dest), join(dir, "copy"))
  await rm(dest, { recursive: true })
  await writeFile(input, "损坏")
  assert.throws(() => cli([...cmd, "0,1,0,3,2,1"]), /schem/)
  await assert.rejects(() => readFile(join(dest, "scene.ts")))
  const doc = await loadDocument(copy)
  const original = doc.unitVersion?.(doc.instances.get("$root")!.definition, "structure")
  assert(original, "二进制素材应当与普通填充一样支持局部更新")
  assert.deepEqual(await readFile(join(copy, "model.schem")), data)
  assert.deepEqual(doc.bounds.size, [3, 1, 1])
  assert.equal(JSON.parse(cli(["evaluate", copy])).voxels, 2)
  await writeFile(join(copy, "model.schem"), await encodeSchematic({
    min: [304, 82, -197], size: [3, 2, 1],
    palette: new Map([["minecraft:air", 0], ["minecraft:bricks", 1]]),
    positions: Uint32Array.of(0, 3), ids: Uint32Array.of(1, 1),
  }))
  const updated = await loadDocument(copy)
  const next = updated.unitVersion?.(updated.instances.get("$root")!.definition, "structure")
  assert(next && original !== next)
})

test("只显示保留局部变换、继承、实例参数及附着笔触，排除相邻和世界笔触", () => {
  const leaf = defineBuilding({
    name: "窗",
    params: { height: 1 },
    build({ params: { height } }) {
      return [
        {
          kind: "group",
          id: "frame",
          fill: "glass",
          children: [
            { kind: "box", id: "pane", center: [0.5, height / 2, 0.5], size: [1, height, 1] },
            { kind: "point", id: "extra", center: [7, 0, 0], fill: "amber" },
          ],
        },
      ]
    },
  })
  const root = defineBuilding({
    name: "屋",
    build({ place }) {
      return [
        {
          id: "floor",
          kind: "group",
          transform: { translate: [3, 5, 7] },
          children: [place("west", leaf, { params: { height: 4 } })],
        },
        place("east", leaf),
      ]
    },
  })
  const original = composeProject(root)
  const layer: Layer = {
    changes: { floor: { hidden: true }, east: { hidden: true } },
    marks: [makeMark("gold", [3, 6, 7], original.index.get("west/pane")), makeMark("gold", [100, 1, 0])],
  }
  const source = composeProject(root, layer)
  const view = isolate(source, layer, "west/pane")
  assert.equal(source.index.get("west/pane")!.hidden, true)
  assert.equal(view.index.get("west/pane")!.fill, "glass")
  assert.deepEqual(view.bounds.min, [3, 5, 7])
  assert.deepEqual(view.bounds.size, [1, 4, 1])
  assert.equal(view.index.has("west/extra"), false)
  assert.equal(view.index.has("east"), false)
  assert.deepEqual(view.project.scene.edits, { "3,6,7": "gold" })
  assert.equal(rasterize(view.project).cells.length / 5, 4)
  assert.equal(rasterize(isolate(source, layer, "west").project).cells.length / 5, 5)
  assert.throws(() => isolate(source, layer, "invalid"), /找不到/)
})
