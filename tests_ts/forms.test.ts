import { test } from "node:test"
import assert from "node:assert/strict"
import { Raycaster, Vector3 } from "three"
import {
  loft,
  patch,
  union,
  difference,
  intersection,
  rectangle,
  regular,
  type MeshForm,
} from "../src/geometry/forms.ts"
import { fills, palette } from "../src/scene/builtins.ts"
import { rasterize, rasterizeVolume } from "../src/voxel/raster.ts"
import { buildModel } from "../src/studio/viewport/graphics.ts"
import type { Point, Project, Sampling, Shape } from "../src/scene/types.ts"

function project(form: MeshForm, sampling: Sampling = "center"): Project {
  return {
    scene: { title: "三角网格", seed: 2, cameras: [], parts: [{ id: "form", fill: "gold", sampling, ...form }] },
    palette,
    fills,
  }
}
function cells(form: MeshForm, sampling?: Sampling) {
  const out = rasterize(project(form, sampling))
  assert.deepEqual(out.warnings, [])
  const occupied = new Set<string>()
  for (let i = 0; i < out.cells.length; i += 5) occupied.add(out.cells.slice(i, i + 3).join(","))
  return occupied
}
const block = (x = 2) => ({ kind: "box", center: [x, 2, 2], size: [4, 4, 4] }) satisfies Shape

test("封闭放样的内腔、凹截面与侧面薄壳分开求值", () => {
  const cut = [
    [0, 0],
    [6, 0],
    [6, 4],
    [4, 4],
    [4, 2],
    [2, 2],
    [2, 4],
    [0, 4],
  ] as const
  const sections = [
    { y: 0, profile: cut },
    { y: 5, profile: cut },
  ]
  const closed = cells(loft(sections))
  assert.equal(closed.size, 100)
  assert.equal(closed.has("2,3,3"), false)
  assert.equal(closed.has("3,3,1"), true)
  const skin = cells(loft(sections, { solid: false }))
  assert(!skin.has("3,3,1"))
  assert(skin.has("6,3,3"))
})

test("放样可混合不同截面边数、偏移和绕 Y 轴的绝对转角", () => {
  const mesh = loft(
    [
      { y: 0, profile: rectangle(4, 4) },
      { y: 4, profile: regular(8, 4), turn: 90, offset: [5, 0] },
    ],
    { steps: 4 },
  )
  assert.equal(mesh.points.length, 40)
  assert.deepEqual(mesh.points[0], [2, 0, 2])
  assert.deepEqual(mesh.points.at(-8), [9, 4, 0])
  assert.equal(mesh.triangles.length, 76)
  const sampled = cells(mesh)
  assert(sampled.has("4,3,0"))
  assert(!sampled.has("8,0,0"))
})

test("双向贝塞尔曲面穿过四角，可收束到一点和指定面厚度", () => {
  const mesh = patch(
    [
      [
        [0, 0, 0],
        [2, 2, 0],
        [4, 0, 0],
      ],
      [
        [0, 0, 4],
        [2, 2, 4],
        [4, 0, 4],
      ],
    ],
    { steps: [4, 2] },
  )
  assert.equal(mesh.points.length, 15)
  assert.deepEqual(mesh.points[7], [2, 1, 2])
  assert.deepEqual(mesh.points.at(-1), [4, 0, 4])
  assert.equal(mesh.triangles.length, 16)
  assert(cells(mesh).size >= 16)
  const sail = patch(
    [
      [
        [0, 0, 0],
        [0, 0, 0],
      ],
      [
        [0, 0, 6],
        [6, 0, 6],
      ],
    ],
    { steps: 3 },
  )
  assert.equal(sail.triangles.length, 15)
  assert(cells(sail).size > 1)
  const thick = patch(
    [
      [
        [0, 0, 0],
        [4, 0, 0],
      ],
      [
        [0, 0, 4],
        [4, 0, 4],
      ],
    ],
    { thickness: 2, steps: 1 },
  )
  assert.equal(cells(thick).size, 32)
})

test("并、差、交均直接产生可再次运算的封闭体，支持镜像与嵌套", () => {
  const a = block(),
    b = block(4)
  for (const mode of ["center", "touch", 0.5] as const) {
    assert.equal(cells(union(a, b), mode).size, 96)
    assert.equal(cells(intersection(a, b), mode).size, 32)
    assert.equal(cells(difference(a, b), mode).size, 32)
  }
  const mirrored = { ...a, transform: { scale: [-1, 1, 1] as Point, translate: [4, 0, 0] as Point } }
  assert.deepEqual(cells(difference(a, b)), cells(difference(mirrored, b)))
  const result = difference(union(a, b), intersection(a, b))
  assert.equal(cells(result).size, 64)
})

test("模型与体素使用相同的布尔切孔和封闭实体，越过孔洞才能选中背后物体", () => {
  const outer = loft([
    { y: 0, profile: rectangle(16, 6) },
    { y: 12, profile: rectangle(16, 6) },
  ])
  const form = difference(outer, {
    kind: "cylinder",
    radius: 4,
    height: 10,
    center: [0, 0, 0],
    transform: { rotate: [90, 0, 0], translate: [0, 6, 0] },
  })
  const p = project(form)
  const voxels = rasterize(p)
  assert.equal(voxels.cells.length / 5, 16 * 12 * 6 - 52 * 6)
  const model = buildModel(p)
  const hit = (x: number) => model.pick(new Raycaster(new Vector3(x, 6.5, 10), new Vector3(0, 0, -1)))
  assert(!hit(0.5))
  assert.equal(hit(7.5)?.id, "form")
  model.dispose()
  const { volume, sources } = rasterizeVolume(p)
  assert.equal(volume.get(0, 6, 0), undefined)
  assert.equal(sources[volume.get(7, 6, 0)!.source], "form")
})

test("非法轮廓、曲面和布尔输入可诊断", () => {
  assert.throws(
    () =>
      loft([
        { y: 3, profile: rectangle(4, 4) },
        { y: 2, profile: rectangle(4, 4) },
      ]),
    /递增/,
  )
  assert.throws(
    () =>
      patch([
        [
          [0, 0, 0],
          [1, 0, 0],
        ],
        [[0, 0, 1]],
      ]),
    /矩形/,
  )
  assert.throws(
    () =>
      difference(
        block(),
        patch([
          [
            [0, 0, 0],
            [1, 0, 0],
          ],
          [
            [0, 0, 1],
            [1, 0, 1],
          ],
        ]),
      ),
    /封闭体/,
  )
  assert.throws(() => intersection(block(), block(6)), /结果为空/)
})

test("对齐的中庭只与格子边界贴合时不会向洞内多铺一圈", () => {
  const court = difference(
    { kind: "box", size: [12, 4, 12], center: [0, 2, 0] },
    { kind: "box", size: [4, 6, 4], center: [0, 2, 0] },
  )
  assert.deepEqual(cells(court, "touch"), cells(court))
  const strip = loft([
    { y: 0, profile: rectangle(0.4, 4) },
    { y: 3, profile: rectangle(0.4, 4) },
  ])
  assert.equal(cells(strip, "touch").size, 24)
})

test("平滑放样穿过每层截面，变窄处的切线连续且不越过目标半径", () => {
  const profile = [
    { y: 0, profile: rectangle(8, 8) },
    { y: 4, profile: rectangle(4, 4) },
    { y: 12, profile: rectangle(12, 12) },
  ]
  const form = loft(profile, { smooth: true, steps: 8 })
  assert.deepEqual(form.points[4 * 8], [2, 4, 2])
  assert.deepEqual(form.points[4 * 4], [2.75, 2, 2.75])
  assert.deepEqual(form.points[4 * 12], [3.5, 8, 3.5])
  assert(form.points.every(([x, , z]) => Math.abs(x) >= 2 && Math.abs(z) >= 2))
  assert.equal(cells(form).has("0,5,0"), true)
})

test("填充函数取得格心到封闭体表面的局部距离，能留下完整空腔", () => {
  const form = loft([
    { y: 0, profile: rectangle(8, 8) },
    { y: 8, profile: rectangle(8, 8) },
  ])
  const p = project(form)
  p.fills = {
    shell: {
      name: "外壳",
      preview: "gold",
      apply({ distance, local: [x, y, z] }) {
        assert.equal(distance, Math.min(4 - Math.abs(x), 4 - Math.abs(y - 4), 4 - Math.abs(z)))
        if (distance < 1) return "gold"
      },
    },
  }
  p.scene.parts[0].fill = "shell"
  p.scene.parts[0].transform = { scale: [2, 1, 1], translate: [15, 0, 22] }
  assert.equal(rasterize(p).cells.length / 5, 2 * (8**3 - 6**3))
})
