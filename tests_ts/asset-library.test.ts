import { test, type TestContext } from "node:test"
import assert from "node:assert/strict"
import { mkdtemp, readFile, rm, writeFile, mkdir } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { composeProject, defineBuilding, rasterize, ROOT, type Layer } from "astra-canvas"
import { findAssets, projectList } from "../src/workspace/catalog.ts"
import { browseCatalog, isGenerator, isShared } from "../src/workspace/asset-info.ts"
import { loadDocument } from "../src/workspace/load.ts"
import { buildings, workspace } from "../src/workspace/paths.ts"
import { fitAsset } from "../src/cli/fit.ts"
import { pack } from "../src/workspace/package.ts"
import { cli } from "./cli.ts"

async function temporary(t: TestContext) {
  const root = await mkdtemp(join(tmpdir(), "astra-library-"))
  t.after(() => rm(root, { recursive: true, force: true }))
  return root
}

test("共享素材按引用出现一次，作品内保留归属，支持同时查类别、用途、来源和参数", async () => {
  const items = (await projectList(workspace("@/projects/worlds/atlas"), [], [])).items
  const wheels = await findAssets(buildings, "游乐园 cabins")
  assert.deepEqual(wheels.matches.map((m) => m.path).sort(), [
    "@/projects/worlds/atlas/islands/wheel",
    "@/shared/landmarks/monument/star-wheel",
  ])
  for (const { path, sample, owner } of wheels.matches) {
    const found = items.filter((i) => i.path === path)
    assert.equal(found.length, 1)
    assert(isShared(found[0]))
    assert.equal(found[0].owner, owner)
    assert.deepEqual(sample, found[0].info?.sample)
    assert(sample && sample.controls.includes("radius"))
    assert.equal(sample.size.length, 3)
  }
  assert(
    (await findAssets(buildings, "初春号 植被")).matches.some(
      (m) => m.path === "@/projects/worlds/first-spring/wilds/conifer",
    ),
  )
  assert(!(await findAssets(buildings, "林线")).matches.some((m) => m.path === "@/projects/worlds/first-spring/wilds"))
  assert(
    (await findAssets(buildings, "林线", true)).matches.some(
      (m) => m.path === "@/projects/worlds/first-spring/wilds" && m.category === "案例",
    ),
  )
  const empty = await findAssets(buildings, "没有这种构件-0ff3", true)
  assert.equal(empty.total, 0)
  assert.match(empty.next, /不能说明/)
  const forest = JSON.parse(cli(["find", "初春号", "林线", "--all"]))
  assert.equal(forest.matches[0].path, "@/projects/worlds/first-spring/wilds")
  assert.match(forest.matches[0].ownerTitle, /初春号/)
  const split = await findAssets(buildings, "天使像 廊桥")
  assert.equal(split.total, 0)
  assert.equal(split.related?.[0].candidates[0].path, "@/shared/landmarks/fantasy/seraph-vigil")
  assert(split.related?.[1].candidates.some((m) => m.path === "@/shared/parts/chinese/jade-bridge"))
})

test("检索不执行自定义库的模块，损坏的说明不会阻塞其他条目", async (t) => {
  const root = await temporary(t)
  const marker = Symbol.for(root)
  t.after(() => {
    Reflect.deleteProperty(globalThis, marker)
  })
  for (const key of ["屋顶", "廊桥"]) {
    const dir = join(root, key)
    await mkdir(dir)
    await writeFile(
      join(dir, "scene.ts"),
      `globalThis[Symbol.for(${JSON.stringify(root)})]=true;throw Error("未授权")`,
    )
    await writeFile(
      join(dir, "asset.json"),
      key === "屋顶" ? "{" : JSON.stringify({ category: "构件", tags: ["跨水"], use: "两端接岸" }),
    )
  }
  assert.equal((await findAssets(root, "屋顶")).matches[0].category, undefined)
  assert.equal((await findAssets(root, "跨水 接岸")).matches[0].path, "@/廊桥")
  assert(!Reflect.has(globalThis, marker))
})

test("试放比较实际体素占地，指出参数缺口与修正，不写入场景", async (t) => {
  const path = "@/projects/worlds/atlas/islands/wheel"
  const result = JSON.parse(
    cli([
      "fit",
      path,
      "@/shared/landmarks/monument/star-wheel",
      "--size",
      "46,50,12",
      "--param",
      "radius=20",
      "--param",
      "cabins=20",
    ]),
  )
  assert.deepEqual(result.ready, [path])
  assert.deepEqual(result.results[0].occupied.size, [44, 45, 12])
  assert.equal(result.results[1].occupied.size[2], 15)
  assert.match(result.results[1].unmet[0], /进深少 3 格/)
  const adjusted = await fitAsset(path, { params: { cabins: 24, seats: 4 } })
  assert.equal(adjusted.decision, "需调整")
  assert.equal(adjusted.params.cabins, 20)
  assert.match(adjusted.unmet.join(" "), /未声明参数 seats/)
  assert.match(adjusted.unmet.join(" "), /实际 20/)
  assert(!adjusted.example.place.includes("seats"))
  await assert.rejects(fitAsset(path, {}, "1,-1,2"), /正整数/)
  const dir = await temporary(t)
  cli(["new", dir])
  const card = join(dir, "asset.json")
  await writeFile(card, JSON.stringify({ category: "组合", extra: "保留" }))
  const before = await readFile(card, "utf8")
  await fitAsset(dir, {})
  assert.equal(await readFile(card, "utf8"), before)
  const report = JSON.parse(cli(["fit", dir, "--record"]))
  const recorded = JSON.parse(await readFile(card, "utf8"))
  assert.equal(recorded.extra, "保留")
  assert.deepEqual(recorded.sample.size, report.occupied.size)
  assert.throws(() => cli(["fit", dir, "--record", "--seed", "42"]), /默认造型/)
})

test("资产目录按层级逐级浏览，不平铺摊开，并识别可编程生成标记", async () => {
  const { items, folders } = await projectList(workspace("@/projects/worlds/atlas"), [], [])
  assert(folders["@/shared/architecture"]?.title === "建筑与建筑群")
  assert(folders["@/shared/architecture/chinese"]?.title === "中式建筑")

  // 共享素材根级只显示类别子目录和作品内共享虚拟目录，不直接摊开全部 80+ 资产
  const sharedRoot = browseCatalog(items, folders, "library")
  assert.equal(sharedRoot.items.length, 0)
  assert.deepEqual(
    sharedRoot.folders.map((f) => f.path),
    [
      "@/shared/architecture",
      "@/shared/landmarks",
      "@/shared/nature",
      "@/shared/parts",
      "@/shared/props",
      "@/projects",
    ],
  )
  const archFolder = sharedRoot.folders[0]
  assert.equal(archFolder.title, "建筑与建筑群")
  assert(archFolder.generatorCount >= 10)

  // 进入建筑与建筑群 -> 看到四个风格主题，再进入中式建筑 -> 看到建筑和新天堂原件子目录
  const archLevel = browseCatalog(items, folders, "library", "@/shared/architecture")
  assert.equal(archLevel.items.length, 0)
  assert.deepEqual(
    archLevel.folders.map((f) => f.name),
    ["chinese", "classical", "folk", "modern"],
  )
  const cnLevel = browseCatalog(items, folders, "library", "@/shared/architecture/chinese")
  assert(cnLevel.folders.some((f) => f.path === "@/shared/architecture/chinese/paradise"))
  assert(cnLevel.items.some((i) => i.path === "@/shared/architecture/chinese/jin-house" && isGenerator(i)))

  // 开启仅看可编程生成筛选：静态新天堂原件子目录被过滤掉，仅保留生成器
  const cnGenOnly = browseCatalog(items, folders, "library", "@/shared/architecture/chinese", true)
  assert.equal(cnGenOnly.folders.length, 0)
  assert(cnGenOnly.items.length > 0 && cnGenOnly.items.every(isGenerator))

  // 作品根级按体量分三层目录（大型世界 / 城镇与建筑群 / 特性示例）；逐级展开 worlds -> atlas -> islands -> wheel
  const projRoot = browseCatalog(items, folders, "project")
  assert.deepEqual(
    projRoot.folders.map((f) => f.path),
    ["@/projects/worlds", "@/projects/towns", "@/projects/showcase"],
  )
  const worldsLevel = browseCatalog(items, folders, "project", "@/projects/worlds")
  assert(worldsLevel.folders.some((f) => f.path === "@/projects/worlds/atlas"))
  assert(!worldsLevel.items.some((i) => i.path === "@/projects/worlds/atlas/islands/wheel"))
  const atlasLevel = browseCatalog(items, folders, "project", "@/projects/worlds/atlas")
  assert(atlasLevel.folders.some((f) => f.path === "@/projects/worlds/atlas/islands"))
  assert(!atlasLevel.items.some((i) => i.path === "@/projects/worlds/atlas/islands/wheel"))
  const islandsLevel = browseCatalog(items, folders, "project", "@/projects/worlds/atlas/islands")
  assert(islandsLevel.items.some((i) => i.path === "@/projects/worlds/atlas/islands/wheel" && isGenerator(i)))

  // find 也能返回 generator 标记，并支持用中文文件夹主题词搜索
  const foundGen = await findAssets(buildings, "可编程 中式")
  assert(foundGen.matches.length > 0 && foundGen.matches.every((m) => m.generator === true))
})

test("天使像能调前掠和展幅，未执剑时不把剑长算作通过", async () => {
  const result = await fitAsset("@/shared/landmarks/fantasy/seraph-vigil", {
    params: { pose: 2, reach: 32, sweep: -40, length: 63 },
  })
  assert.equal(result.decision, "需调整")
  assert.equal(result.params.reach, 54)
  assert.equal(result.params.sweep, -22)
  assert(result.check.some((c) => c.includes("length")))
})

test("普通定义只显示能验证的参数，单独试放忽略已有笔触", async (t) => {
  const dir = await temporary(t)
  await writeFile(
    join(dir, "scene.ts"),
    `import {defineBuilding} from "astra-canvas"
  export default defineBuilding({name:"格子",params:{w:2},build:({params})=>[
    {id:"mark",kind:"box",center:[1,1,1],size:[Math.min(4,params.w),2,2],fill:"gold"}
  ]})`,
  )
  await writeFile(join(dir, "edits.json"), JSON.stringify({ changes: { mark: { hidden: true } } }))
  const result = await fitAsset(dir, { params: { w: 8 } })
  assert.equal(result.decision, "待核验")
  assert.deepEqual(result.occupied?.size, [4, 2, 2])
  assert.match(result.check.join(""), /w 未提供/)
})

test("按需加入目录不更改 TS，默认版不读取引入项，打包带上入选资产和说明", async (t) => {
  const root = await temporary(t)
  const dir = join(root, "town")
  cli(["new", dir])
  const scene = await readFile(join(dir, "scene.ts"), "utf8")
  const design = "@/projects/worlds/atlas/islands/maze"
  const layer: Layer = { imports: [design], placements: [{ id: "a", design, params: { cols: 6, rows: 8 } }] }
  await writeFile(join(dir, "edits.json"), JSON.stringify(layer))
  const doc = await loadDocument(dir)
  assert.equal(doc.instances.get("a")?.params.cols, 6)
  assert.deepEqual(doc.warnings, [])
  assert(doc.sources.some((p) => p.endsWith("shapes.ts")))
  assert(!doc.sources.some((p) => p.endsWith("roads.ts") || p.includes("topography")))
  assert.equal(await readFile(join(dir, "scene.ts"), "utf8"), scene)
  const clean = await loadDocument(dir, { defaults: true })
  assert(!clean.instances.has("a"))
  assert(!clean.sources.some((p) => p.endsWith("shapes.ts")))
  const pkg = await pack(doc, join(root, "independent"))
  const reopened = await loadDocument(pkg)
  assert.deepEqual(rasterize(reopened.project).cells, rasterize(doc.project).cells)
  assert.equal(
    JSON.parse(await readFile(join(pkg, "buildings/projects/worlds/atlas/islands/maze/asset.json"), "utf8")).share,
    true,
  )
  for (const bad of [
    "@/projects/worlds/atlas/precinct",
    "@/projects/worlds/atlas/../shared/helix-tower",
    "@/../escape",
    "file.ts",
    "@/shared//sampan",
  ]) {
    await assert.rejects(loadDocument(dir, { layer: { imports: [bad] } }), /共享素材/)
  }
  await assert.rejects(loadDocument(design, { layer: { imports: [design] } }), /共享素材/)
})

test("参数校验先于建造，不能新造键或传入非有限值", () => {
  for (const normalize of [() => ({ n: Infinity }), () => ({ unknown: 0 })]) {
    const a = defineBuilding({ name: "校验", params: { n: 1 }, normalize, build: () => [] })
    assert.throws(() => composeProject(a), /未声明|有限数/)
  }
  const b = defineBuilding({
    name: "校验",
    params: { n: 2 },
    normalize: () => ({ n: 4 }),
    build: ({ params }) => [{ id: "p", kind: "point", center: [params.n, 0, 0], fill: "gold" }],
  })
  assert.equal(composeProject(b).instances.get(ROOT)?.params.n, 4)
})
