import assert from "node:assert/strict"
import { test } from "node:test"
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { composeProject, makeMark, resolveMark } from "../src/scene/document.ts"
import { loadDocument } from "../src/workspace/load.ts"
import { serve } from "../src/server/server.ts"
import { rasterize } from "../src/index.ts"
import type { Project } from "../src/scene/types.ts"
import grove from "../buildings/shared/nature/trees/grove/scene.ts"
const { base: solstice } = await loadDocument("buildings/projects/towns/solstice", { defaults: true })

const sample: Project = {
  scene: {
    title: "手修",
    seed: 1,
    cameras: [{ id: "top", name: "俯视", eye: [0, 10, 0], target: [0, 0, 0], fov: 45, rect: [0, 0, 1, 1] }],
    parts: [
      {
        kind: "group",
        id: "g",
        fill: "wood",
        transform: { translate: [10, 0, 0] },
        children: [{ kind: "box", id: "a", center: [1, 1, 1], size: [2, 2, 2] }],
      },
    ],
  },
  palette: { wood: { name: "木", color: "#996633" }, leaf: { name: "叶", color: "#55bb22" } },
  fills: {},
}

test("手修随多层旋转、尺寸及位置改变，固定笔触不动", () => {
  const base = composeProject(sample, {})
  const leaf = base.index.get("a")
  const mark = makeMark("leaf", [11, 1, 1], leaf)
  assert.deepEqual(resolveMark(mark, base.index), [11, 1, 1])
  const layer = {
    marks: [mark, makeMark("air", [11, 0, 1])],
    changes: { g: { transform: { rotate: 90 } }, a: { center: [2, 1, 1] as const, size: [4, 2, 2] as const } },
  }
  const doc = composeProject(sample, layer)
  assert.deepEqual(doc.project.scene.edits, { "11,1,-3": "leaf", "11,0,1": "air" })
  const voxels = rasterize(sample, layer)
  assert.equal(voxels.cells.length, 16 * 5)
  assert.equal(voxels.sources.includes(""), true)
  assert.deepEqual(sample.scene.edits, undefined)
  assert.equal(doc.index.get("a")?.fill, "wood")
})

test("隐藏、重叠、部件消失和再现时保留手修信息", () => {
  const mark = makeMark("wood", [10, 1, 1], composeProject(sample, {}).index.get("a"))
  const marks = [mark, { ...mark, material: "leaf" }]
  const hidden = composeProject(sample, { marks, changes: { g: { hidden: true } } })
  assert.deepEqual(hidden.warnings, [])
  assert.equal(hidden.marks.size, 0)
  const absent = composeProject({ ...sample, scene: { ...sample.scene, parts: [] } }, { marks })
  assert.match(absent.warnings.join(), /失去部件 a/)
  const shown = composeProject(sample, { marks })
  assert.match(shown.warnings.join(), /重叠/)
  assert.deepEqual(shown.project.scene.edits, { "10,1,1": "leaf" })
  assert.equal(shown.marks.get("10,1,1"), 1)
})

test("生成组改参数后仍能单独控制子树", () => {
  const { index } = composeProject(grove, {})
  const a = index.get("oak-0-0")!.part
  const changed = composeProject(grove, {
    changes: { $root: { controls: { height: 22, relief: 1 } }, "oak-0-0/crown": { fill: "gold" } },
  })
  const tree = changed.index.get("oak-0-0")!.part
  assert(a.kind === "group" && tree.kind === "group")
  assert.notEqual(a.transform!.translate![1], tree.transform!.translate![1])
  assert.equal(tree.children[0].fill, "gold")
  assert.equal(changed.warnings.length, 0)
  assert.deepEqual(rasterize(grove).warnings, [])
})

test("服务将编辑与脚本分开存储，拒绝过期写入，发现脚本与外部编辑更新", async (t) => {
  const dir = await mkdtemp(join(tmpdir(), "astra-doc-"))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const entry = join(dir, "scene.ts")
  const text = "export default " + JSON.stringify(sample)
  await writeFile(entry, text)
  const service = await serve(dir)
  t.after(service.close)
  const get = async () => await (await fetch(service.url + "/snapshot")).json()
  const save = (revision: string, origin = service.url) =>
    fetch(service.url + "/save", {
      method: "POST",
      headers: { origin, "Content-Type": "application/json" },
      body: JSON.stringify({ revision, layer: { changes: { a: { fill: "leaf" } } } }),
    })
  const initial = await get()
  assert.equal((await save(initial.revision, "http://example.org")).status, 403)
  assert.deepEqual(
    (await Promise.all([save(initial.revision), save(initial.revision)])).map((r) => r.status).sort(),
    [200, 409],
  )
  assert.equal(await readFile(entry, "utf8"), text)
  assert.equal((await loadDocument(dir)).index.get("a")?.fill, "leaf")
  const written = await get()
  await writeFile(entry, text.replace("手修", "外部脚本"))
  const updated = await get()
  assert.notEqual(written.code, updated.code)
  assert.equal((await save(written.revision)).status, 409)
  await writeFile(join(dir, "edits.json"), "{}")
  assert.deepEqual((await get()).layer, {})
})

test("折线的手修跟随中间顶点，面的手修按重心坐标跟随变形", () => {
  const scene: Project["scene"] = {
    ...sample.scene,
    parts: [
      {
        id: "path",
        kind: "line",
        points: [
          [0.5, 0.5, 0.5],
          [5.5, 0.5, 0.5],
          [10.5, 0.5, 0.5],
        ],
        fill: "wood",
      },
      {
        id: "sail",
        kind: "face",
        points: [
          [0, 0, 0],
          [8, 0, 0],
          [0, 0, 8],
        ],
        fill: "wood",
      },
    ],
  }
  const source = { ...sample, scene }
  const doc = composeProject(source, {})
  const marks = [
    makeMark("leaf", [5, 0, 0], doc.index.get("path")),
    makeMark("leaf", [2, 0, 1], doc.index.get("sail")),
  ]
  const moved = composeProject(source, {
    marks,
    changes: {
      path: {
        points: [
          [0.5, 0.5, 0.5],
          [5.5, 4.5, 0.5],
          [10.5, 0.5, 0.5],
        ],
      },
      sail: {
        points: [
          [0, 0, 0],
          [8, 8, 0],
          [0, 0, 8],
        ],
      },
    },
  })
  assert.deepEqual(moved.project.scene.edits, { "5,4,0": "leaf", "2,3,1": "leaf" })
  const changed = composeProject(source, {
    marks,
    changes: {
      path: {
        points: [
          [0, 0, 0],
          [1, 1, 1],
        ],
      },
    },
  })
  assert.match(changed.warnings.join(), /顶点数/)
  assert.deepEqual(rasterize(composeProject(solstice, {}).project).cells, rasterize(solstice).cells)
})
test("在模块求值过程中再次保存源码，下一次刷新仍能读到最后一版", async (t) => {
  const dir = await mkdtemp(join(tmpdir(), "astra-reload-"))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const file = join(dir, "scene.ts")
  const text = "export default " + JSON.stringify(sample)
  const hook = "astraDuringImport"
  Object.defineProperty(globalThis, hook, {
    configurable: true,
    value: async () => writeFile(file, text.replace("手修", "最新版本")),
  })
  t.after(() => {
    Reflect.deleteProperty(globalThis, hook)
  })
  await writeFile(file, "await globalThis." + hook + "()\n" + text)
  const server = await serve(dir)
  t.after(server.close)
  assert.equal(server.doc.project.scene.title, "手修")
  const latest = await (await fetch(server.url + "/snapshot")).json()
  assert.notEqual(latest.code, server.doc.snapshot.code)
  assert.equal((await loadDocument(dir)).snapshot.code, latest.code)
})
