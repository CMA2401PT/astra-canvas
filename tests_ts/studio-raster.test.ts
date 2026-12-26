import test from "node:test"
import assert from "node:assert/strict"
import { rasterize } from "../src/voxel/raster.ts"
import type { Leaf, Part, Project, Sample, Voxels } from "../src/scene/types.ts"

function project(...parts: Part[]): Project {
  return {
    scene: { title: "测试画布", seed: 65, cameras: [], parts },
    palette: { red: { name: "朱红", color: "#ea4431" }, blue: { name: "陶蓝", color: "#41578f" } },
    fills: {},
  }
}

function inspect({ cells, sources, materials }: Voxels) {
  const out = new Map<string, string>()
  for (let i = 0; i < cells.length; i += 5) {
    const key = cells.slice(i, i + 3).join(",")
    assert(!out.has(key), "重复格子 " + key)
    out.set(key, materials[cells[i + 3]] + "/" + sources[cells[i + 4]])
  }
  return out
}

function capture(p: Project): Sample[] {
  const samples: Sample[] = []
  p.fills.record = {
    name: "记录",
    preview: "blue",
    params: { density: 1, length: 10 },
    apply(s) {
      samples.push(s)
      return "red"
    },
  }
  return samples
}

test("点按 floor 取归属格，超远处两个点不扫描中间的空区域", () => {
  const p = project(
    { id: "a", kind: "point", center: [-0.2, -1, 0], fill: "blue" },
    { id: "b", kind: "point", center: [700000, 4, -420000], fill: "red" },
  )
  assert.deepEqual(
    [...inspect(rasterize(p))],
    [
      ["-1,-1,0", "blue/a"],
      ["700000,4,-420000", "red/b"],
    ],
  )
})

test("嵌套变换、负缩放、局部坐标、组继承、规则默认值与可复现随机数", () => {
  const p = project({
    id: "parents",
    kind: "group",
    transform: { translate: [10, 0, 6], rotate: 90 },
    params: { density: 0.3, scale: 0.5 },
    fill: "record",
    children: [
      {
        id: "wall",
        kind: "box",
        center: [1, 0.5, 0.5],
        size: [2, 1, 1],
        transform: { scale: [-1, 1, 1] },
        params: { scale: 0.9 },
      },
      { id: "cap", kind: "point", center: [90, 0, 90], fill: "blue" },
      {
        id: "omitted",
        kind: "group",
        hidden: true,
        children: [{ id: "hidden", kind: "point", center: [1, 1, 1] }],
      },
    ],
  })
  const samples = capture(p)
  const v = rasterize(p)
  assert.equal(v.cells.length, 3 * 5)
  assert.equal(samples.length, 2)
  const s = samples.find((q) => q.cell[2] === 7)!
  assert.deepEqual(s.cell, [10, 0, 7])
  assert.deepEqual(s.world, [10.5, 0.5, 7.5])
  assert.deepEqual(s.local, [1.5, 0.5, 0.5])
  assert.deepEqual(s.uvw, [0.75, 0.5, 0.5])
  assert.deepEqual(s.params, { density: 0.3, length: 10, scale: 0.9 })
  assert.equal(s.part.id, "wall")
  assert.equal(s.random(12), s.random(12))
  assert.notEqual(s.random(), s.random(12))
  assert.deepEqual(rasterize(p), v)
  assert.equal(samples[0].random(), samples[2].random())
  p.scene.seed++
  rasterize(p)
  assert.notEqual(samples[0].random(), samples[4].random())
})

test("笔画顺序区分跳过、挖空、重绘、最终手修，保留来源", () => {
  const p = project(
    { id: "under", kind: "box", center: [2.5, 0.5, 0.5], size: [5, 1, 1], fill: "red" },
    { id: "over", kind: "box", center: [2.5, 0.5, 0.5], size: [5, 1, 1], fill: "paint" },
  )
  p.fills.paint = {
    name: "彩绘",
    preview: "red",
    apply: (s) => [undefined, "air", "blue", "air", "red"][s.cell[0]],
  }
  p.scene.edits = { "3,0,0": "blue", "4,0,0": "air" }
  assert.deepEqual(
    [...inspect(rasterize(p))],
    [
      ["0,0,0", "red/under"],
      ["2,0,0", "blue/over"],
      ["3,0,0", "blue/"],
    ],
  )
})

test("薄斜线按层裁剪，折角只调用一次，路径长度按局部折线累计", () => {
  const p = project({
    id: "path",
    kind: "line",
    fill: "record",
    points: [
      [0.5, 0.5, 0.5],
      [2.5, 0.5, 0.5],
      [2.5, 0.5, 2.5],
    ],
  })
  const samples = capture(p)
  rasterize(p)
  assert.deepEqual(
    samples.map((s) => s.along),
    [0, 1, 2, 3, 4],
  )
  assert(samples.every((s) => s.distance === 0))
  const long = project({
    id: "diagonal",
    kind: "line",
    fill: "red",
    points: [
      [0, 0, 0],
      [1200, 1200, 1200],
    ],
  })
  assert.equal(rasterize(long).cells.length, 1200 * 5)
})

test("三角面薄片与双层路面，重复边上的子采样合并后再判断覆盖率", () => {
  const face: Leaf = {
    kind: "face",
    id: "road",
    fill: "record",
    points: [
      [0, 1, 0],
      [4, 1, 0],
      [4, 1, 4],
      [0, 1, 4],
    ],
  }
  const p = project(face)
  const samples = capture(p)
  rasterize(p)
  assert.equal(samples.length, 16)
  assert(samples.every((s) => s.cell[1] === 1 && s.uvw[1] === 0.5 && s.distance === 0.5))
  samples.length = 0
  face.thickness = 2
  face.sampling = 1
  rasterize(p)
  assert.equal(samples.length, 32)
  assert(samples.every((s) => s.coverage === 1 && s.uvw[1] === s.cell[1] / 2 + 0.25))
})

test("中心、接触与覆盖率阈值可独立选择，组采样传给叶节点", () => {
  const leaf: Leaf = { id: "thin", kind: "box", fill: "record", center: [0.15, 0.5, 0.5], size: [0.3, 1, 1] }
  const p = project({ id: "edge", kind: "group", sampling: "touch", children: [leaf] })
  const samples = capture(p)
  assert.equal(rasterize(p).cells.length, 5)
  leaf.sampling = "center"
  assert.equal(rasterize(p).warnings.length, 1)
  leaf.sampling = 0.3
  assert.equal(rasterize(p).cells.length, 5)
  assert.equal(samples.at(-1)!.coverage, 1 / 3)
  leaf.sampling = 0.4
  assert.equal(rasterize(p).cells.length, 0)
})

test("相交判断保留极细旋转面、曲线与圆环的形状", () => {
  const p = project(
    {
      id: "sphere",
      kind: "ellipsoid",
      radii: [0.6, 0.6, 0.6],
      center: [0.5, 0.5, 0.5],
      sampling: "touch",
      fill: "red",
    },
    { id: "ring", kind: "ring", radius: 4, tube: 0.05, center: [0.5, 4, 0.5], sampling: "touch", fill: "red" },
    {
      id: "wire",
      kind: "line",
      points: [
        [0, 8, 0.5],
        [10, 8, 0.5],
      ],
      radius: 0.1,
      sampling: "touch",
      fill: "blue",
    },
    {
      id: "blade",
      kind: "box",
      center: [0, 0.5, 0.5],
      size: [8, 1, 0.01],
      sampling: "touch",
      transform: { translate: [0, 10, 0], rotate: 45 },
      fill: "red",
    },
    { id: "cone", kind: "cylinder", radius: 3, height: 6, topRadius: 0, center: [0.5, 16, 0.5], fill: "blue" },
  )
  const grid = inspect(rasterize(p))
  assert.equal([...grid.values()].filter((v) => v.endsWith("sphere")).length, 7)
  assert.equal(grid.get("4,4,0"), "red/ring")
  assert(!grid.has("0,4,0"))
  assert.equal(grid.get("3,7,0"), "blue/wire")
  assert.equal(grid.get("3,8,0"), "blue/wire")
  assert.equal(grid.get("2,10,-2"), "red/blade")
  assert.equal(grid.get("2,13,0"), "blue/cone")
  assert(!grid.has("2,18,0"))
})

test("错误可定位，非法材质、采样和坐标不会被静默忽略", () => {
  const p = project({ kind: "point", id: "dot", center: [0, 0, 0], fill: "missing" })
  assert.throws(() => rasterize(p), /dot.*missing/)
  p.scene.parts[0].sampling = 2
  assert.throws(() => rasterize(p), /采样比例/)
  p.scene.parts = []
  p.scene.edits = { "0.5,0,0": "red" }
  assert.throws(() => rasterize(p), /坐标/)
  delete p.scene.edits
  p.scene.parts = [{ kind: "point", id: "dot", center: [3e10, 0, 0], fill: "red" }]
  assert.throws(() => rasterize(p), /Int32/)
})

test("超出预算的巨型实体在第一次填充前就停止", () => {
  const p = project({
    id: "land",
    kind: "box",
    fill: "record",
    center: [0, 0, 0],
    size: [2000, 16, 2000],
  })
  const calls = capture(p)
  assert.throws(() => rasterize(p), /land.*候选采样/)
  assert.equal(calls.length, 0)
})

test("曲线插值穿过控制点，插入共线点不会让整个面失效", () => {
  const line = {
    id: "wire",
    kind: "line",
    points: [
      [0.5, 0.5, 0.5],
      [8.5, 10.5, 0.5],
      [16.5, 0.5, 0.5],
    ],
    fill: "red",
  } satisfies Part
  const straight = inspect(rasterize(project(line)))
  const curve = inspect(rasterize(project({ ...line, smooth: true })))
  assert(curve.has("8,10,0"))
  assert.notDeepEqual(straight, curve)
  const p = project({
    id: "plate",
    kind: "face",
    points: [
      [0, 0, 0],
      [4, 0, 0],
      [4, 0, 4],
      [0, 0, 4],
      [0, 0, 2],
    ],
    fill: "blue",
  })
  assert.equal(rasterize(p).cells.length, 16 * 5)
})
