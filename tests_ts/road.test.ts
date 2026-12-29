import assert from "node:assert/strict"
import { test } from "node:test"
import {
  composeProject,
  defineBuilding,
  junction,
  makeMark,
  rasterize,
  road,
  type Leaf,
  type Point,
  type Sample,
} from "../src/index.ts"
import { roadMesh, roadPath } from "../src/geometry/road.ts"

function cells(...parts: Leaf[]) {
  const result = rasterize(defineBuilding({ name: "道路", build: () => parts }))
  assert.deepEqual(result.warnings, [])
  const occupied = new Map<string, string>()
  for (let i = 0; i < result.cells.length; i += 5)
    occupied.set(result.cells.slice(i, i + 3).join(","), result.materials[result.cells[i + 3]])
  return occupied
}

test("两点铺路的宽度、厚度和端面在各采样模式下一致", () => {
  for (const sampling of ["center", "touch", 0.5] as const) {
    const straight = road(
      "street",
      [
        [-8, 3, 0],
        [8, 3, 0],
      ],
      { sampling, width: 6, thickness: 2 },
    )
    const result = cells(straight)
    assert.equal(result.size, 16 * 6 * 2)
    assert.equal(result.get("-8,2,-3"), "silver")
    assert.equal(result.get("7,1,2"), "slate")
    assert.equal(result.get("-8,2,-1"), "porcelain")
    assert.equal(result.get("-3,2,-1"), "asphalt")
  }
})

test("曲线穿过每个中心点，坡顶不超高，路面两侧同高且向下等厚", () => {
  const ramp = road(
    "ramp",
    [
      [0, 0, 0],
      [0, 4, 20],
      [20, 6, 24],
      [42, 4, 8],
    ],
    {
      width: 8,
      thickness: 1.5,
      fill: "gold",
    },
  )
  const path = roadPath(ramp)
  assert(path.length > ramp.points.length)
  const mesh = roadMesh(ramp)
  const n = (path.length - 1) / (ramp.points.length - 1)
  ramp.points.forEach((p, i) => assert.deepEqual(path[i * n], p))
  for (const [i, center] of path.entries()) {
    const [a, b, c, d] = mesh.points.slice(i * 4, i * 4 + 4)
    assert.equal(a[1], center[1])
    assert.equal(b[1], center[1])
    assert.equal(c[1], center[1] - 1.5)
    assert.equal(d[1], center[1] - 1.5)
    assert(Math.abs(Math.hypot(b[0] - a[0], b[2] - a[2]) - ramp.width) < 1e-8)
    if (i) assert(i <= 2 * n ? center[1] >= path[i - 1][1] : center[1] <= path[i - 1][1])
  }
  // 对照普通封闭网格的 BVH 光栅化，覆盖弯道与纵坡同时变化的情形。
  assert.deepEqual(cells(ramp), cells({ id: "mesh", fill: "gold", ...mesh }))
})

test("路口对接两端方向与路面标高，斜向匝道在两端平缓起落", () => {
  const a = junction("a", [0, 2, 0])
  const b = junction("b", [24, 10, 24])
  const ramp = road("ramp", [a.east, b.north])
  const mesh = roadMesh(ramp)
  assert.deepEqual(mesh.points.slice(0, 2), [
    [4, 2, 4],
    [4, 2, -4],
  ])
  assert.deepEqual(mesh.points.slice(-4, -2), [
    [20, 10, 20],
    [28, 10, 20],
  ])
  const path = roadPath(ramp)
  assert.deepEqual(path[1], [5, 2, 0])
  assert.deepEqual(path.at(-2), [24, 10, 19])
  assert(cells(a, b, ramp).has("4,1,0"))
})

test("同一路段跨过自身时保留桥下净空", () => {
  const overpass = road(
    "ramp",
    [
      [-20, 1, 0],
      [20, 1, 0],
      [20, 5, 20],
      [0, 9, 20],
      [0, 9, -20],
    ],
    { smooth: false, width: 4 },
  )
  const result = cells(overpass)
  for (let y = 0; y <= 8; y++) assert.equal(result.has("0," + y + ",0"), y === 0 || y === 8)
})

test("拖动弯道中间的控制点，笔触跟随中心线起伏", () => {
  const start: Point = [0.5, 1, 0.5],
    end: Point = [30.5, 1, 10.5]
  const source = defineBuilding({
    name: "弯道手修",
    build: () => [road("ramp", [start, [10.5, 1, 10.5], end])],
  })
  const mark = makeMark("gold", [10, 0, 10], composeProject(source).index.get("ramp"))
  const after = composeProject(source, {
    marks: [mark],
    changes: { ramp: { points: [start, [12.5, 5, 16.5], end] } },
  })
  assert.deepEqual(after.warnings, [])
  assert.deepEqual(after.project.scene.edits, { "12,4,16": "gold" })
})

test("自定义填充读取局部里程、横向偏移和路面深度，同格只执行一次", () => {
  const samples: Sample[] = []
  const street = road(
    "street",
    [
      [0, 0],
      [0, 12],
    ],
    { width: 4, fill: "paint", transform: { rotate: 90 } },
  )
  const scene = defineBuilding({
    name: "路面取样",
    fills: {
      paint: {
        name: "标线",
        preview: "gold",
        apply(s) {
          samples.push(s)
          return "gold"
        },
      },
    },
    build: () => [street],
  })
  const result = rasterize(scene)
  assert.equal(samples.length, 48)
  assert.equal(result.cells.length, samples.length * 5)
  for (const sample of samples) {
    const [x, y, z] = sample.local
    assert(Math.abs(sample.along - z) < 1e-8)
    assert.equal(sample.distance, Math.abs(x))
    assert.deepEqual(sample.road, { offset: x, depth: 1 - y })
  }
})

test("宽度过大的急弯不出现反向顶面，退化路径有可操作的错误", () => {
  const bent = road("bend", [
    [0, 0],
    [0, 6],
    [6, 6],
  ])
  const mesh = roadMesh(bent)
  assert.equal(bent.points[0][1], 1)
  for (const t of mesh.triangles) {
    const [a, b, c] = t.map((i) => mesh.points[i])
    if (a[1] === 1 && b[1] === 1 && c[1] === 1)
      assert((b[2] - a[2]) * (c[0] - a[0]) > (b[0] - a[0]) * (c[2] - a[2]))
  }
  const vertical: Point[] = [
    [0, 1, 0],
    [0, 5, 0],
  ]
  assert.throws(() => roadPath({ ...bent, points: vertical }), /水平面/)
  assert.throws(() => roadPath({ ...bent, width: 0 }), /宽度/)
  assert.throws(() => roadPath({ ...bent, thickness: 0 }), /厚度/)
  assert.throws(
    () =>
      roadPath(
        road("bad", [
          [0, 0],
          [0, 6],
          [0, 2],
        ]),
      ),
    /掉头/,
  )
})
