import { test } from "node:test"
import assert from "node:assert/strict"
import { fileURLToPath } from "node:url"
import { importOBJ, defineBuilding, measure, composeProject, rasterize } from "astra-canvas"
import { loadDocument } from "../src/workspace/load.ts"

const cube = `
o Room
v 0 0 0
v 6 0 0
v 6 0 6
v 0 0 6
v 0 6 0
v 6 6 0
v 6 6 6
v 0 6 6
v 0 0 0 # duplicated vertex on a seam
g floor
usemtl brick
f 9 2 3 4
g sides
f 1//1 2//1 6//1 5//1
f 2 3 7 6
f 3 4 8 7
f 4 1 5 8
usemtl glass
g roof
f -5/-1/6 -4/-2/6 -3/-3/6 -2/-4/6
`
const mtl = `
newmtl brick
Kd 1 0.25 0
newmtl glass
Kd 0.5 0.75 1
d 0.34
`

test("OBJ 表面保留物件分组及材质，识别接缝、斜线与相对顶点编号", () => {
  const room = importOBJ(cube, { mtl })
  const doc = composeProject(room)
  const parts = [...doc.index.values()].filter((e) => e.part.kind === "face")
  assert.equal(parts.length, 3)
  assert.deepEqual(
    parts.map((e) => e.fill),
    ["Room::mtl-brick", "Room::mtl-brick", "Room::mtl-glass"],
  )
  const { palette } = doc.project
  assert.equal(palette["Room::mtl-brick"].color, "#ff4000")
  assert.equal(palette["Room::mtl-glass"].color, "#80bfff")
  assert.equal(palette["Room::mtl-glass"].opacity, 0.34)
  assert.deepEqual(measure(room).size, [6, 6, 6])
})

test("OBJ 实心的各面绕序可自动调整，闭壳内部按最近三角形选色", () => {
  const block = importOBJ(cube, { mtl, solid: true })
  const { cells, materials, warnings } = rasterize(block)
  assert.deepEqual(warnings, [])
  assert.equal(cells.length / 5, 6 ** 3)
  const samples = new Map<string, string>()
  for (let i = 0; i < cells.length; i += 5) samples.set(cells.slice(i, i + 3).join(","), materials[cells[i + 3]])
  assert.equal(samples.get("2,4,2"), "Room::mtl-glass")
  assert.equal(samples.get("2,1,2"), "Room::mtl-brick")
  const plain = importOBJ(cube, {
    solid: true,
    fill: "gold",
    transform: { rotate: 90, translate: [1, 0, 0], scale: [2, 1, -1] },
  })
  assert.deepEqual(measure(plain, { params: { scale: 0.5 } }).size, [3, 3, 6])
  assert.equal(rasterize(plain).cells.length / 5, 6 ** 3 * 2)
})

test("OBJ 凹多边形沿竖直面正确剖分，面可加厚，材质可按名覆盖", () => {
  const source = `
v 0 0 0
v 0 0 4
v 0 2 4
v 0 2 2
v 0 4 2
v 0 4 0
usemtl material with spaces
f 1 2 3 4 5 6
`
  const mesh = importOBJ(source, { thickness: 2, materials: { "material with spaces": "brass" } })
  const { cells, materials } = rasterize(mesh)
  assert.equal(cells.length / 5, 24)
  for (let i = 0; i < cells.length; i += 5) assert.equal(materials[cells[i + 3]], "brass")
  assert.throws(() => importOBJ(source, { solid: true }), /开放边/)
})

test("多个 OBJ 可在同一建筑内复用或分别覆盖局部素材，scale 参数只作用于当前实例", () => {
  const room = importOBJ(cube, { solid: true, mtl })
  const cold = importOBJ(cube, {
    namespace: "cold",
    mtl,
    materials: { brick: { name: "青釉", color: "#328687" } },
  })
  const nested = defineBuilding({
    name: "连廊",
    build: ({ place }) => [
      place("a", room),
      place("b", room, { transform: { translate: [10, 0, 0] }, params: { scale: 2 } }),
      place("c", cold, { transform: { translate: [30, 0, 0] } }),
    ],
  })
  const doc = composeProject(nested)
  assert.deepEqual(doc.boxes.get("a")!.size, [6, 6, 6])
  assert.deepEqual(doc.boxes.get("b")!.size, [12, 12, 12])
  assert.equal(doc.project.palette["cold::mtl-brick"].color, "#328687")
  assert.equal(doc.project.palette["Room::mtl-brick"].color, "#ff4000")
})

test("OBJ 无效面和 MTL 色值有行号，非法参数给出诊断", () => {
  assert.throws(() => importOBJ("v 0 0 0\nf 1 2 3"), /OBJ 第 2 行.*索引/)
  assert.throws(() => importOBJ("v 0 0 0\nf 1 0 1"), /索引/)
  assert.throws(() => importOBJ("v x 0 0"), /第 1 行/)
  assert.throws(() => importOBJ("v 0 0 0"), /多边形面/)
  assert.throws(() => importOBJ(cube, { mtl: "newmtl glass\nKd 1 x 0" }), /MTL 第 2 行/)
  assert.throws(() => importOBJ(cube, { solid: true, thickness: 2 }), /厚度/)
  assert.throws(() => importOBJ(cube, { scale: 0 }), /缩放/)
})

test("工作台能加载独立地标和关联的 OBJ、MTL 文件", async () => {
  const dir = fileURLToPath(new URL("../buildings/projects/worlds/atlas/islands/beacon", import.meta.url))
  const doc = await loadDocument(dir, { defaults: true, params: { scale: 0.5 } })
  assert.equal(doc.project.scene.title, "白帆信标")
  assert(doc.files.some((path) => path.endsWith("beacon.obj")))
  assert(doc.files.some((path) => path.endsWith("beacon.mtl")))
  assert.deepEqual(doc.bounds.size, [25, 23, 36])
  assert.deepEqual(rasterize(doc.project).warnings, [])
})

test("实心导入会拒绝叠面和互不相连的壳，表面模式仍可分别放置", () => {
  assert.throws(() => importOBJ(cube + "\nf 1 2 3", { solid: true }), /超过两个面/)
  const tetrahedron = `
o second
v 10 0 0
v 10 0 2
v 10 2 0
v 12 0 0
f -1 -2 -3
f -1 -2 -4
f -1 -3 -4
f -2 -3 -4
`
  assert.throws(() => importOBJ(cube + tetrahedron, { solid: true }), /连通/)
  assert.deepEqual(measure(importOBJ(cube + tetrahedron)).size, [12, 6, 6])
})
