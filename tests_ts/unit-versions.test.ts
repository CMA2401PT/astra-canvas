import { test, type TestContext } from "node:test"
import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { ChunkRaster } from "../src/voxel/chunks.ts"
import { tileMaterialAt } from "../src/voxel/section.ts"
import { threeModule } from "../src/workspace/bundle.ts"
import { loadDocument, stamps, type LoadedDocument } from "../src/workspace/load.ts"

async function fixture(t: TestContext) {
  const dir = await mkdtemp(join(tmpdir(), "astra-version-"))
  t.after(() => rm(dir, { recursive: true, force: true }))
  async function write(file: string, text: string) {
    const path = join(dir, file)
    await mkdir(dirname(path), { recursive: true })
    await writeFile(path, text)
  }
  return { dir, write, load: () => loadDocument(dir) }
}

function leaf(name: string, imports = "", color = '"marble"') {
  return `
    import { defineBuilding } from "astra-canvas"
    ${imports}
    export default defineBuilding({
      name: ${JSON.stringify(name)},
      fills: { tone: { name:"纹", preview:"marble", apply() { return ${color} } } },
      build: () => [{ id:"wall", kind:"point", center:[0,0,0], fill:"tone" }]
    })
  `
}

function version(doc: LoadedDocument, id = "$root") {
  const def = doc.instances.get(id)!.definition
  const key = doc.unitVersion?.(def, "tone")
  assert(key, "缺少 " + id + " 的静态填充版本")
  return key
}

test("只改上层或单个等长依赖时局部失效，重导出保留原定义，共用依赖影响每个使用者", async (t) => {
  const { dir, write, load } = await fixture(t)
  await write("astra.json", '{"library":"library"}')
  await write("library/style.ts", "export const light = true")
  await write("library/east/scene.ts", leaf("东", 'import {light} from "@/style.ts"', 'light ? "glass" : "marble"'))
  await write("west/scene.ts", 'export { default } from "./house"')
  await write("west/house/color.ts", 'export const color = "marble"')
  await write("west/house/paint.ts", 'export {color} from "./color.ts"')
  await write(
    "west/house/scene.ts",
    leaf(
      "西",
      `
    import {light} from "@/style.ts"
    import {color} from "./paint.ts"
  `,
      'light ? color : "glass"',
    ),
  )
  const root = `
    import west from "./west"
    import east from "@/east"
    export default {
      name:"镇",
      fills:{tone:{name:"色",preview:"glass",apply(){return "glass"}}},
      build:({place})=>[place("w",west),place("e",east,{transform:{translate:[64,0,0]}})]
    }
  `
  await write("scene.ts", root)
  const a = await load()
  const raster = new ChunkRaster()
  const draw = (doc: LoadedDocument) => raster.update(doc.project, doc.unitVersion)
  assert.equal(draw(a).stats.recomputed, 2)
  assert.equal(a.units.get(a.instances.get("w")!.definition), "./west/house/scene.ts")
  assert.equal(a.units.get(a.instances.get("e")!.definition), "@/east/scene.ts")
  await write("scene.ts", root.replace("镇", "城"))
  const b = await load()
  assert.equal(draw(b).stats.recomputed, 0)
  assert.notEqual(version(b), version(a))
  for (const id of ["w", "e"]) assert.equal(version(b, id), version(a, id))

  await write("west/house/color.ts", 'export const color = "copper"')
  const c = await load()
  const patch = draw(c)
  assert.equal(patch.stats.recomputed, 1)
  assert.equal(patch.changed.length, 1)
  assert.equal(patch.materials[tileMaterialAt(patch.changed[0], 0, 0, 0)], "copper")
  assert.notEqual(version(c), version(b))
  assert.notEqual(version(c, "w"), version(b, "w"))
  assert.equal(version(c, "e"), version(b, "e"))

  await write("library/style.ts", "export const light = false")
  const d = await load()
  assert.equal(draw(d).stats.recomputed, 2)
  for (const id of ["$root", "w", "e"]) assert.notEqual(version(d, id), version(c, id))

  await write("library/next.ts", "export const light = false")
  await write("library/style.ts", 'export {light} from "./next.ts"')
  const e = await load()
  assert.notEqual(version(e, "e"), version(d, "e"))
  await rm(join(dir, "library/next.ts"))
  await assert.rejects(load, /next.ts/)
  await write("library/style.ts", "export const light = false")
  assert.equal((await load()).snapshot.code, d.snapshot.code)
})

test("静态图覆盖文本模型、环状依赖和项目文件列表之外的包", async (t) => {
  const { write, load } = await fixture(t)
  await write(
    "scene.ts",
    leaf(
      "馆",
      `
    import model from "./mesh.obj"
    import paint from "./mesh.mtl"
    import {color} from "./a.ts"
    import {lit} from "lamp"
  `,
      'lit && model && paint ? color() : "glass"',
    ),
  )
  await write("a.ts", 'import {tone} from "./b.ts"; export const color=()=>tone(); export const dark="copper"')
  await write("b.ts", 'import {dark} from "./a.ts"; export const tone=()=>dark')
  await write("mesh.obj", "v 1 2 3")
  await write("mesh.mtl", "Kd 1 0 0")
  await write("node_modules/lamp/index.js", "export const lit=true")
  let previous = await load()
  assert(!previous.sources.some((name) => name.includes("node_modules")))
  for (const [path, source] of [
    ["mesh.obj", "v 3 2 1"],
    ["mesh.mtl", "Kd 0 1 0"],
    ["b.ts", 'import {dark} from "./a.ts"; export const tone=()=>dark+"x"'],
    ["node_modules/lamp/index.js", "export const lit=false"],
  ]) {
    await write(path, source)
    const next = await load()
    assert.notEqual(version(previous), version(next), path)
    previous = next
  }
})

test("SDK 和共享 Three 的浏览器与 Node 指纹一致，重新启动进程沿用相同代码标识", async (t) => {
  const { dir, write, load } = await fixture(t)
  await write("scene.ts", leaf("楼", 'import {Vector3} from "three"', 'new Vector3().x ? "glass" : "marble"'))
  const doc = await load()
  const browser = doc.js.replaceAll('from "/three.js"', "from " + JSON.stringify(threeModule))
  const mod = await import("data:text/javascript;base64," + Buffer.from(browser).toString("base64"))
  assert.equal(mod.__astraVersion(mod.default, "tone"), version(doc))
  const loader = new URL("../src/workspace/load.ts", import.meta.url).href
  const run = `import { loadDocument } from ${JSON.stringify(loader)}
    const doc = await loadDocument(${JSON.stringify(dir)})
    console.log(doc.snapshot.code, doc.unitVersion(doc.base, "tone"))`
  const result = execFileSync(process.execPath, ["--input-type=module", "-e", run], { encoding: "utf8" })
  assert.equal(result.trim(), doc.snapshot.code + " " + version(doc))
})

test("只认注册时的填充，父级替换对象或方法、临时建筑和存取器均不能借用版本", async (t) => {
  const { write, load } = await fixture(t)
  for (const id of ["first", "second", "third", "fourth", "intact"]) await write(id + "/scene.ts", leaf(id))
  await write(
    "scene.ts",
    `
    import a from "./first"
    import b from "./second"
    import c from "./third"
    import d from "./fourth"
    import e from "./intact"
    a.fills.tone = { ...a.fills.tone }
    b.fills.tone.apply = () => "glass"
    c.fills = { ...c.fills }
    const rule = d.fills.tone
    Object.defineProperty(d.fills,"tone",{get(){return rule}})
    export default {name:"根",build:({place})=>[
      place("a",a),place("b",b),place("c",c),place("d",d),place("e",e),place("f",{...e,name:"临时"})
    ]}
  `,
  )
  const doc = await load()
  assert(version(doc, "e"))
  for (const id of ["a", "b", "c", "d", "f"]) {
    assert.equal(doc.unitVersion!(doc.instances.get(id)!.definition, "tone"), undefined)
  }
  const intact = doc.instances.get("e")!.definition
  assert.equal(doc.unitVersion!(intact, "missing"), undefined)
  assert.equal(doc.unitVersion!({ ...intact }, "tone"), undefined)
})

test("动态依赖和模块 URL 不提供跨版本保证，不影响可追溯的静态兄弟", async (t) => {
  const { write, load } = await fixture(t)
  await write("normal/scene.ts", leaf("静态"))
  await write("later/scene.ts", leaf("动态"))
  await write(
    "scene.ts",
    `
    import normal from "./normal"
    const later = (await import("./later")).default
    export default {
      name:"根",fills:{tone:{name:"色",preview:"glass",apply(){return "glass"}}},
      build:({place})=>[place("a",normal),place("b",later)]
    }
  `,
  )
  const doc = await load()
  assert(version(doc, "a"))
  for (const id of ["$root", "b"])
    assert.equal(doc.unitVersion!(doc.instances.get(id)!.definition, "tone"), undefined)
  for (const helper of ["export const get = (path) => import(path)", "export const get = () => import.meta.url"]) {
    await write("helper.ts", helper)
    await write("scene.ts", leaf("动态", 'import {get} from "./helper.ts"', 'get ? "glass" : "marble"'))
    const next = await load()
    assert.equal(next.unitVersion!(next.instances.get("$root")!.definition, "tone"), undefined)
  }
})

test("内联模块没有磁盘时间戳，也不会引起工作台反复加载", async (t) => {
  const { write, load } = await fixture(t)
  await write("scene.ts", leaf("内联", 'import color from "data:text/javascript,export default %22gold%22"', "color"))
  const doc = await load()
  assert.equal(doc.stamp, await stamps(doc.files))
})
