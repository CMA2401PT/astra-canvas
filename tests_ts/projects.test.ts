import { test, type TestContext } from "node:test"
import assert from "node:assert/strict"
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { serve } from "../src/server/server.ts"
import { listBuildings, projectList } from "../src/workspace/catalog.ts"
import { coverExists, coverName, covers } from "../src/workspace/covers.ts"
import { buildings, workspace } from "../src/workspace/paths.ts"
import { cli } from "./cli.ts"

async function fixture(t: TestContext) {
  const dir = await mkdtemp(join(tmpdir(), "astra-open-"))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const town = join(dir, "西 岸")
  const bridge = join(town, "小 桥")
  const tree = join(dir, "共享", "青 松")
  await mkdir(bridge, { recursive: true })
  await mkdir(tree, { recursive: true })
  await writeFile(join(town, "astra.json"), JSON.stringify({ library: "../共享" }))
  const leaf = (name: string) => `
    import { defineBuilding } from "astra-canvas"
    export default defineBuilding({ name: "${name}", build: () => [
      { kind: "point", id: "point", center: [0, 0, 0], fill: "gold" }
    ] })
  `
  await writeFile(
    join(town, "scene.ts"),
    `
    import { defineBuilding } from "astra-canvas"
    import bridge from "./小 桥/scene.ts"
    export default defineBuilding({ name: "西岸小镇", build: ({ place }) => [place("gate", bridge)] })
  `,
  )
  await writeFile(join(bridge, "scene.ts"), leaf("小石桥"))
  // Listing a library must not evaluate modules, even if the server can extract their names.
  const marker = Symbol.for(tree)
  t.after(() => {
    Reflect.deleteProperty(globalThis, marker)
  })
  await writeFile(
    join(tree, "scene.ts"),
    `globalThis[Symbol.for(${JSON.stringify(tree)})] = true\n` + leaf("青松"),
  )
  const server = await serve(town)
  t.after(server.close)
  return { dir, town, bridge, tree, marker, root: server.url + "/" }
}

function post(url: string, payload: unknown, origin = new URL(url).origin) {
  return fetch(url, {
    method: "POST",
    headers: { origin, "content-type": "application/json" },
    body: JSON.stringify(payload),
  })
}

async function get(url: string) {
  const response = await fetch(url)
  assert.equal(response.status, 200, url)
  return response.json()
}

async function open(base: string, path: string) {
  const response = await post(base + "open", { path })
  const result = await response.json()
  assert.equal(response.status, 200, result.error)
  assert.match(result.url, /^\/(?:p\/[^/]+\/)?$/)
  return new URL(result.url, base).href
}

test("从建筑目录或入口切换时，各页面分别读取源码、修改层和热更新", async (t) => {
  const { root, town, bridge } = await fixture(t)
  const child = await open(root, "./小 桥")
  assert.notEqual(child, root)
  assert.equal((await fetch(child)).status, 200)
  assert.equal((await get(child + "projects")).current, join(bridge, "scene.ts"))
  assert.equal(await open(root, join(bridge, "scene.ts")), child)
  assert.equal(await open(child, town), root)
  assert.deepEqual(await get(child + "sources"), ["./scene.ts"])
  assert.match((await get(child + "source?name=./scene.ts")).text, /小石桥/)
  assert.match((await get(root + "source?name=./scene.ts")).text, /西岸小镇/)
  assert.equal((await fetch(child + "source?name=../scene.ts")).status, 404)

  const a = await get(root + "snapshot")
  const b = await get(child + "snapshot")
  assert.notEqual(a.code, b.code)
  assert.equal((await fetch(child + b.code + ".js")).status, 200)
  const townEdits = { changes: { gate: { hidden: true } } }
  const bridgeEdits = { changes: { point: { fill: "leaf" } } }
  const saves = await Promise.all([
    post(root + "save", { revision: a.revision, layer: townEdits }),
    post(child + "save", { revision: b.revision, layer: bridgeEdits }),
  ])
  assert.deepEqual(
    saves.map((s) => s.status),
    [200, 200],
  )
  assert.deepEqual(JSON.parse(await readFile(join(town, "edits.json"), "utf8")), townEdits)
  assert.deepEqual(JSON.parse(await readFile(join(bridge, "edits.json"), "utf8")), bridgeEdits)
  assert.equal((await post(child + "save", { revision: b.revision, layer: {} })).status, 409)
  assert.deepEqual((await get(child + "snapshot")).layer, bridgeEdits)
  assert.deepEqual((await get(root + "snapshot")).layer, townEdits)

  const file = join(bridge, "scene.ts")
  await writeFile(file, (await readFile(file, "utf8")).replace("小石桥", "新拱桥"))
  assert.notEqual((await get(child + "snapshot")).code, b.code)
  assert.notEqual((await get(root + "snapshot")).code, a.code)
})

test("列表读取当前建筑及自定义库，打开失败保留原工程，明确打开才执行库代码", async (t) => {
  const { root, town, tree, marker, dir, bridge } = await fixture(t)
  const library = join(dir, "共享")
  const { matches } = await listBuildings(library, library, "青松")
  assert.deepEqual(matches, [{ path: "@/青 松", title: "青松" }])
  assert.equal(Reflect.has(globalThis, marker), false)
  const before = await get(root + "snapshot")
  const list = await get(root + "projects")
  assert.equal(list.current, join(town, "scene.ts"))
  const item = (dir: string) => list.items.find((p: { entry: string }) => p.entry === join(dir, "scene.ts"))
  assert.equal(item(bridge)?.group, "child")
  assert.equal(item(tree)?.group, "library")
  assert.equal(item(tree).title, "青松")
  assert.equal(item(tree).path, "@/青 松")
  const broken = join(dir, "损坏")
  await mkdir(broken)
  await writeFile(join(broken, "scene.ts"), "export default {")
  for (const path of [join(dir, "缺失"), broken, "@/../西 岸"]) {
    const response = await post(root + "open", { path })
    assert.ok(!response.ok)
    assert.ok((await response.json()).error)
  }
  assert.deepEqual(await get(root + "snapshot"), before)
  assert.equal(Reflect.has(globalThis, marker), false)
  const treeUrl = await open(root, item(tree).path)
  assert.equal(Reflect.has(globalThis, marker), true)
  assert.equal((await get(treeUrl + "projects")).current, join(tree, "scene.ts"))
  assert.deepEqual(await get(root + "snapshot"), before)
})

test("检索结果可以直接打开，同名建筑按完整路径区分，工作台和 CLI 分组一致", async () => {
  const { items } = await projectList(workspace(join(buildings, "projects", "showcase", "landscape-town")), [], [])
  const groups = new Map(items.map(({ path, group }) => [path, group]))
  assert.equal(groups.get("@/projects/worlds/atlas"), "project")
  assert.equal(groups.get("@/projects/worlds/atlas/islands/wheel"), "child")
  assert.equal(groups.get("@/shared/architecture/modern/helix-tower"), "library")
  const paths = JSON.parse(cli(["list", "@/shared"])).buildings as string[]
  assert(paths.includes("@/shared/nature/trees/cherry-tree") && paths.includes("@/shared/nature/trees/street-tree"))
  assert(
    paths.every((path) => {
      const g = groups.get(path)
      return (g === "library" || g === "child") && !path.includes("\\")
    }),
  )
  const { matches } = JSON.parse(cli(["list", "--search", "摩天轮"]))
  const names = matches.map((item: { path: string }) => item.path)
  assert(names.includes("@/projects/worlds/atlas/islands/wheel"))
  assert(names.includes("@/shared/landmarks/monument/star-wheel"))
  assert.equal(new Set(names).size, names.length)
  const helix = JSON.parse(cli(["list", "@/shared", "--search", "HELIX"]))
  assert.deepEqual(helix.matches, [{ path: "@/shared/architecture/modern/helix-tower", title: "白帆旋塔" }])
  const tower = JSON.parse(cli(["files", helix.matches[0].path]))
  assert(tower.files.includes("./scene.ts"))
  assert(tower.files.includes("@/shared/lib/harbor-style.ts"))
})

test("独立打开外部库建筑后，嵌套的 @/ 引用仍沿用原工程的库并响应源码热更新", async (t) => {
  const { root, town, dir, tree } = await fixture(t)
  const grove = join(dir, "共享", "松林")
  await mkdir(grove)
  const composite = (name: string, child: string) => `
    import { defineBuilding } from "astra-canvas"
    import child from "@/${child}"
    export default defineBuilding({ name: "${name}", build: ({ place }) => [place("first", child)] })
  `
  await writeFile(join(grove, "scene.ts"), composite("松林", "青 松"))
  await writeFile(join(town, "scene.ts"), composite("林边小镇", "松林"))
  const townBefore = await get(root + "snapshot")
  const standalone = await open(root, "@/松林/scene.ts")
  const groveBefore = await get(standalone + "snapshot")
  assert.deepEqual(await get(standalone + "sources"), ["./scene.ts", "@/青 松/scene.ts"])
  const file = join(tree, "scene.ts")
  await writeFile(file, (await readFile(file, "utf8")).replace("青松", "高山雪松"))
  assert.notEqual((await get(standalone + "snapshot")).code, groveBefore.code)
  assert.notEqual((await get(root + "snapshot")).code, townBefore.code)
  const leaf = await open(standalone, "@/青 松")
  assert.equal((await get(leaf + "projects")).current, file)
})

test("只读工作台、未知入口、GET 和跨源请求均不能触发打开建筑", async (t) => {
  const { root, town, tree, marker } = await fixture(t)
  const readonly = await serve(town, 0, true)
  t.after(readonly.close)
  const payload = { path: tree }
  const responses = await Promise.all([
    post(readonly.url + "/open", payload),
    post(root + "open", payload, "https://example.org"),
    fetch(root + "open?" + new URLSearchParams(payload)),
    post(root + "p/unknown/open", payload),
    fetch(root + "p/unknown/snapshot"),
  ])
  for (const response of responses) assert.ok(response.status >= 400 && response.status < 500, response.url)
  assert.equal(Reflect.has(globalThis, marker), false)
})

test("POST /cover 保存合法 JPEG 封面并拒绝非法数据与只读模式", async (t) => {
  const { root, town } = await fixture(t)
  const entry = join(town, "scene.ts")
  const coverFile = join(covers, coverName(entry))
  t.after(() => rm(coverFile, { force: true }))

  const jpeg = "data:image/jpeg;base64," + Buffer.from([0xff, 0xd8, 0xff, 0xd9]).toString("base64")
  const bad = await post(root + "cover", { dataUrl: "data:image/png;base64,AAAA" })
  assert.equal(bad.status, 400)

  const readonly = await serve(town, 0, true)
  t.after(readonly.close)
  assert.equal((await post(readonly.url + "/cover", { dataUrl: jpeg })).status, 403)

  const ok = await post(root + "cover", { dataUrl: jpeg })
  assert.equal(ok.status, 200)
  const data = await ok.json()
  assert.equal(data.preview, "covers/" + coverName(entry))
  assert.equal(await coverExists(coverName(entry)), true)
  assert.equal((await fetch(root + data.preview)).status, 200)
})

test("POST /covers/fill 按流式进度补全缺失封面并写出有效 JPEG", async (t) => {
  const { root, bridge } = await fixture(t)
  const entry = join(bridge, "scene.ts")
  const coverFile = join(covers, coverName(entry))
  await rm(coverFile, { force: true })
  t.after(() => rm(coverFile, { force: true }))

  const res = await post(root + "covers/fill", { entries: [entry] })
  assert.equal(res.status, 200)
  const lines = (await res.text())
    .trim()
    .split("\n")
    .map((line) => JSON.parse(line))
  assert.equal(lines[0].type, "start")
  assert.equal(lines[0].total, 1)
  const item = lines.find((ev) => ev.type === "item")
  assert.equal(item?.preview, "covers/" + coverName(entry))
  assert.equal(lines.at(-1)?.type, "done")
  assert.equal(lines.at(-1)?.rendered, 1)
  assert.equal(await coverExists(coverName(entry)), true)
})
