import { loadDocument } from "../src/workspace/load.ts"
import test from "node:test"
import assert from "node:assert/strict"
import { fills, palette, terrainHeight } from "../src/scene/builtins.ts"
import { composeProject } from "../src/scene/document.ts"
import { rasterize } from "../src/voxel/raster.ts"
import type { Part } from "../src/scene/types.ts"
const { base: landscape } = await loadDocument("buildings/projects/showcase/landscape-town", { defaults: true })
const { base: solstice } = await loadDocument("buildings/projects/towns/solstice", { defaults: true })

function paint(part: Part) {
  const { cells, materials, warnings } = rasterize({
    palette,
    fills,
    scene: { title: "试色", seed: 24, parts: [part], cameras: [] },
  })
  assert.deepEqual(warnings, [])
  const result = new Map<string, string>()
  for (let i = 0; i < cells.length; i += 5) {
    result.set(cells.subarray(i, i + 3).join(","), materials[cells[i + 3]])
  }
  return result
}

test("花圃密度可调，圆外留空，花朵下面有草地", () => {
  const bed = {
    id: "bed",
    kind: "cylinder",
    center: [0, 1, 0],
    radius: 6,
    height: 2,
    fill: "flowerbed",
    params: { hedge: 0, density: 1 },
  } satisfies Part
  const dense = paint(bed)
  const bare = paint({ ...bed, params: { hedge: 0, density: 0 } })
  assert.equal(dense.size, 2 * bare.size)
  assert.equal(dense.has("5,0,5"), false)
  for (const [at, m] of bare) {
    assert(m === "grass" || m === "moss")
    assert.equal(palette[dense.get(at.replace(",0,", ",1,"))!].shape, "flower")
  }
})

test("不同奇偶宽度的树都有树根、树冠和空隙", () => {
  for (const w of [6, 9]) {
    const tree = paint({
      id: "tree",
      kind: "box",
      center: [w / 2, 6, w / 2],
      size: [w, 12, w],
      fill: "tree",
      params: { blossom: 1 },
    })
    const axis = Math.floor(w / 2)
    assert.equal(tree.get([axis, 0, axis].join(",")), "wood")
    assert([...tree.values()].includes("blossom"))
    assert(!tree.has("0,0,0"))
  }
})

test("有厚度的四点面沿局部 Z 轴画虚线、橙线和双侧护栏", () => {
  const drive: Part = {
    id: "drive",
    kind: "face",
    fill: "road",
    thickness: 2,
    points: [
      [-9, 1, -36],
      [-9, 1, 36],
      [9, 1, 36],
      [9, 1, -36],
    ],
  }
  const road = paint(drive)
  for (let z = -36; z < 36; z++) {
    assert.equal(road.get("0,0," + z) === "porcelain", (z + 36) % 8 < 4)
    assert.equal(road.get("-8,0," + z), "orange")
    assert.equal(road.get("7,0," + z), "orange")
    assert.equal(road.get("-9,1," + z), "rail")
    assert.equal(road.get("8,1," + z), "rail")
  }
  assert(![...paint({ ...drive, params: { rails: 0 } }).values()].includes("rail"))
})

test("丘陵的草皮、土层和山岩按同一高度函数铺设", () => {
  const surface = paint({ kind: "box", id: "hill", center: [5, 8, 5], size: [10, 16, 10], fill: "terrain" })
  for (let x = 0; x < 10; x++)
    for (let z = 0; z < 10; z++) {
      const h = terrainHeight((x + 0.5) / 10, (z + 0.5) / 10, 16)
      const at = (y: number) => surface.get([x, y, z].join(","))
      assert.equal(at(h), undefined)
      assert(["grass", "moss"].includes(at(h - 1)!))
      if (h > 1) assert.equal(at(h - 2), "soil")
      if (h > 3) assert(["rock", "slate"].includes(at(h - 4)!))
    }
})

test("两件作品的相机、材质、部件和填充均可直接使用", () => {
  for (const p of [solstice, landscape]) {
    const { project, warnings } = composeProject(p, {})
    assert.deepEqual(warnings, [])
    for (const fn of Object.values(project.fills)) assert(project.palette[fn.preview])
    const voxels = rasterize(project)
    assert.deepEqual(voxels.warnings, [])
    assert(voxels.cells.length / 5 > 10000)
    assert.equal(project.scene.cameras.length, 3)
  }
})
