import { test } from "node:test"
import assert from "node:assert/strict"
import * as T from "three"
import { defineBuilding } from "../src/scene/building.ts"
import { composeProject } from "../src/scene/document.ts"
import { ChunkRaster, type Tile } from "../src/voxel/chunks.ts"
import { VoxelMap } from "../src/studio/viewport/preview.ts"
import { rasterize } from "../src/voxel/raster.ts"
import { palette } from "../src/scene/builtins.ts"
import type { Group, Part, Project } from "../src/scene/types.ts"

function project(...parts: Part[]): Project {
  return { scene: { title: "", seed: 11, parts, cameras: [] }, palette, fills: {} }
}

function decoded(tiles: Iterable<Pick<Tile, "cells" | "sources">>, materials: string[]) {
  const result = new Map<string, string>()
  for (const { cells: c, sources } of tiles) {
    for (let i = 0; i < c.length; i += 5) {
      const key = c[i] + "," + c[i + 1] + "," + c[i + 2]
      assert(!result.has(key))
      result.set(key, materials[c[i + 3]] + "/" + sources[c[i + 4]])
    }
  }
  return result
}

// Apply only the worker's deltas and compare against a stateless CLI render.
function compare(p: Project) {
  const cache = new ChunkRaster()
  const tiles = new Map<string, Tile>()
  return () => {
    const patch = cache.update(p)
    if (patch.fresh) tiles.clear()
    for (const key of patch.removed) assert(tiles.delete(key))
    for (const tile of patch.changed) tiles.set(tile.key, tile)
    const expected = rasterize(p)
    assert.equal(patch.count, expected.cells.length / 5)
    assert.deepEqual(patch.warnings, expected.warnings)
    assert.deepEqual(decoded(tiles.values(), patch.materials), decoded([expected], expected.materials))
    return patch
  }
}

test("增量合成与整图一致，重排、擦除、隐藏和局部手修保留下层及来源", () => {
  const far: Part = { id: "far", kind: "point", center: [-73, 2, 1], fill: "copper" }
  const house: Group = {
    id: "district/house",
    kind: "group",
    fill: "facade",
    children: [{ id: "district/house/wall", kind: "box", center: [0, 2, 2], size: [8, 4, 4] }],
  }
  const base: Part = { id: "base", kind: "box", center: [0, 2, 2], size: [8, 4, 4], fill: "marble" }
  const p = project(far, base, house)
  p.fills.facade = {
    name: "窗",
    preview: "glass",
    params: { phase: 0 },
    apply({ cell: [x], params }) {
      if (params.phase < 0) throw Error("参数错误")
      return ["glass", "air", undefined][(x + params.phase + 9) % 3]
    },
  }
  const step = compare(p)
  assert.deepEqual(step().stats, { parts: 3, recomputed: 3, chunks: 3, changed: 3 })
  assert.deepEqual(step().stats, { parts: 3, recomputed: 0, chunks: 3, changed: 0 })
  house.params = { phase: 1 }
  assert.equal(step().stats.recomputed, 1)
  house.params.phase = -1
  assert.throws(step, /参数错误/)
  house.params.phase = 1
  assert.equal(step().stats.changed, 0)
  p.scene.parts = [house, base, far]
  assert.deepEqual(step().stats, { parts: 3, recomputed: 0, chunks: 3, changed: 2 })
  base.hidden = true
  assert.equal(step().stats.recomputed, 0)
  house.transform = { translate: [68, 0, 0] }
  assert.deepEqual(step().removed.sort(), ["-1,0,0", "0,0,0"])
  p.scene.edits = { "66,2,1": "air", "67,2,1": "step" }
  assert.deepEqual(step().stats, { parts: 2, recomputed: 0, chunks: 2, changed: 1 })
  delete p.scene.edits
  assert.equal(step().stats.changed, 1)
  p.palette = Object.fromEntries(Object.entries(palette).reverse())
  assert.equal(step().stats.recomputed, 0)
  p.palette = { special: { name: "彩灯", color: "#ff8811" }, ...p.palette }
  p.scene.edits = { "67,2,1": "special" }
  assert.equal(step().stats.recomputed, 0)
  delete p.scene.edits
  p.palette = palette
  assert.equal(step().fresh, true)
  p.scene.parts = []
  assert.equal(step().count, 0)
})

test("显式种子随建筑继承，相同局部 ID 重复实例共享纹理，改种子只求值该实例", () => {
  const house = (id: string, x: number): Group => ({
    id,
    kind: "group",
    seed: 54,
    fill: "pattern",
    transform: { translate: [x, 0, 0] },
    children: [{ id: id + "/wall", kind: "box", center: [8, 1, 1], size: [16, 2, 2] }],
  })
  const left = house("left", 0),
    right = house("right", 32)
  const p = project(left, right)
  p.fills.pattern = {
    name: "立面",
    preview: "glass",
    apply({ random, seed }) {
      assert([54, 55].includes(seed))
      return random(1) < 0.5 ? "glass" : "marble"
    },
  }
  const step = compare(p)
  const first = step().changed
  const pattern = (tile: Tile) => tile.cells.filter((_, i) => i % 5 === 3)
  assert.deepEqual(pattern(first[0]), pattern(first[1]))
  p.scene.seed++
  assert.equal(step().stats.recomputed, 0)
  right.seed = 55
  const next = step()
  assert.equal(next.stats.recomputed, 1)
  assert.equal(next.changed.length, 1)
  assert.notDeepEqual(pattern(first[0]), pattern(next.changed[0]))
})

test("长墙扩展只发送末端分块，未命中警告会保留到几何发生变化", () => {
  const wall: Part = { id: "wall", kind: "box", center: [48, 0.5, 0.5], size: [96, 1, 1], fill: "marble" }
  const p = project(wall, { id: "empty", kind: "box", center: [0, 0, 0], size: [0.2, 0.2, 0.2], fill: "marble" })
  const step = compare(p)
  assert.equal(step().warnings.length, 1)
  wall.size = [93, 1, 1]
  wall.center = [46.5, 0.5, 0.5]
  const next = step()
  assert.deepEqual(
    next.changed.map((t) => t.key),
    ["2,0,0"],
  )
  assert.equal(next.warnings.length, 1)
})

test("分块接缝剔除内表面，边界改动刷新相邻面，内部改动保留邻居网格和拾取", () => {
  const p = project({ kind: "box", id: "wall", center: [0, 1.5, 1.5], size: [2, 1, 1], fill: "marble" })
  const cache = new ChunkRaster(),
    map = new VoxelMap()
  function draw() {
    const { scene, stats } = map.apply(p, cache.update(p))
    let faces = 0
    scene.scene.traverse((obj) => {
      if (obj instanceof T.Mesh && obj.userData.owners) faces += obj.geometry.index.count / 6
    })
    const pick = (x: number) =>
      scene.pick(new T.Raycaster(new T.Vector3(x + 0.5, 1.5, 10), new T.Vector3(0, 0, -1)))
    return { faces, pick, meshed: stats.meshed, left: scene.scene.getObjectByName("-1,0,0") }
  }
  const a = draw()
  assert.equal(a.faces, 10)
  assert.equal(a.meshed, 2)
  assert(a.left)
  assert.deepEqual(a.pick(-1)?.cell, [-1, 1, 1])
  assert.equal(draw().meshed, 0)
  p.scene.edits = { "1,1,1": "copper" }
  const b = draw()
  assert.equal(b.faces, 14)
  assert.equal(b.meshed, 1)
  assert.equal(a.left, b.left)
  assert.equal(b.pick(1)?.id, "")
  assert.equal(b.pick(-1)?.id, "wall")
  p.scene.edits = { "0,1,1": "glass" }
  const c = draw()
  assert.equal(c.meshed, 2)
  assert.equal(c.faces, 11)
  assert.equal(c.pick(0)?.material, "glass")
  p.scene.edits = { "0,1,1": "air" }
  const d = draw()
  assert.equal(d.meshed, 1)
  assert.equal(d.faces, 6)
  assert.equal(d.pick(0), undefined)
  assert.deepEqual(d.pick(-1)?.cell, [-1, 1, 1])
  map.dispose()
})

test("按建筑节点求值，修改一层实例的种子不影响同级或有自己种子的子树", () => {
  const calls = new Map<string, number>()
  const tree = defineBuilding({
    name: "树",
    seed: 32,
    fills: {
      leaf: {
        name: "树叶",
        preview: "marble",
        apply({ seed, part }) {
          calls.set(part.id, seed)
          return "marble"
        },
      },
    },
    build() {
      return [{ kind: "point", id: "canopy", center: [0, 0, 0], fill: "leaf" }]
    },
  })
  const house = defineBuilding({
    name: "屋",
    seed: 4,
    fills: {
      wall: {
        name: "墙",
        preview: "copper",
        apply({ seed, part }) {
          calls.set(part.id, seed)
          return seed === 7 ? "copper" : "glass"
        },
      },
    },
    build({ place }) {
      return [{ kind: "point", id: "front", center: [1, 0, 0], fill: "wall" }, place("tree", tree)]
    },
  })
  const town = defineBuilding({
    name: "城",
    seed: 123,
    build({ place }) {
      return [place("a", house, { seed: 6 }), place("b", house, { transform: { translate: [40, 0, 0] } })]
    },
  })
  const cache = new ChunkRaster()
  cache.update(composeProject(town).project)
  assert.deepEqual(Object.fromEntries(calls), {
    "a/front": 6,
    "a/tree/canopy": 32,
    "b/front": 4,
    "b/tree/canopy": 32,
  })
  calls.clear()
  const patch = cache.update(composeProject(town, { changes: { a: { seed: 7 } } }).project)
  assert.deepEqual(Object.fromEntries(calls), { "a/front": 7 })
  assert.deepEqual(patch.stats, { parts: 4, recomputed: 1, chunks: 2, changed: 1 })
})

test("角点改动只刷新邻近的七块，其余十余块保持不动", () => {
  const p = project()
  const cache = new ChunkRaster(),
    map = new VoxelMap()
  p.scene.edits = {}
  for (const x of [-1, 0, 32])
    for (const y of [-1, 0, 32]) for (const z of [-1, 0, 32]) p.scene.edits[[x, y, z].join(",")] = "marble"
  const draw = () => map.apply(p, cache.update(p)).stats.meshed
  assert.equal(draw(), 27)
  p.scene.edits["0,0,0"] = "glass"
  assert.equal(draw(), 8)
  p.scene.edits["0,1,0"] = "copper"
  assert.equal(draw(), 4)
  p.scene.edits["0,1,1"] = "copper"
  assert.equal(draw(), 2)
  map.dispose()
})

test("同址切换同名建筑时识别填充实现和私有材质的变化，重复展开仍能复用", () => {
  const marble = () => "marble"
  const design = (apply: () => string, local = false) =>
    defineBuilding({
      name: "台座",
      palette: local ? { marble: { name: "红石", color: "#ff2211" } } : undefined,
      fills: { top: { name: "台面", preview: "marble", apply } },
      build() {
        return [{ kind: "point", id: "point", center: [1, 1, 1], fill: "top" }]
      },
    })
  const variants = [design(marble), design(() => "glass"), design(marble, true)]
  const source = defineBuilding({
    name: "广场",
    build({ seed, place }) {
      return [place("slot", variants[seed])]
    },
  })
  const cache = new ChunkRaster()
  function change(seed: number, material: string) {
    const layer = { changes: { $root: { seed } } }
    const p = composeProject(source, layer).project
    const patch = cache.update(p)
    const full = rasterize(p)
    assert.equal(patch.stats.recomputed, 1)
    assert.equal(patch.materials[patch.changed[0].cells[3]], material)
    assert.deepEqual(decoded(patch.changed, patch.materials), decoded([full], full.materials))
    assert.equal(cache.update(composeProject(source, layer).project).stats.recomputed, 0)
  }
  change(0, "marble")
  change(1, "glass")
  change(0, "marble")
  change(2, "台座::marble")
})
