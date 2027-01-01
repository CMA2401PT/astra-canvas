import { test } from "node:test"
import assert from "node:assert/strict"
import { defineBuilding } from "../src/scene/building.ts"
import { composeProject } from "../src/scene/document.ts"
import { ChunkRaster, EDGE, type Tile } from "../src/voxel/chunks.ts"
import { SECTION_MASK, SECTION_SHIFT, SECTION_VOL } from "../src/voxel/section.ts"
import { rasterize } from "../src/voxel/raster.ts"
import { palette } from "../src/scene/builtins.ts"
import type { Group, Part, Project, Voxels } from "../src/scene/types.ts"

function project(...parts: Part[]): Project {
  return { scene: { title: "", seed: 11, parts, cameras: [] }, palette, fills: {} }
}

function decodeTiles(tiles: Iterable<Tile>, materials: string[]) {
  const result = new Map<string, string>()
  for (const tile of tiles) {
    const bx = tile.sx << SECTION_SHIFT
    const by = tile.sy << SECTION_SHIFT
    const bz = tile.sz << SECTION_SHIFT
    for (let p = 0; p < SECTION_VOL; p++) {
      const m = tile.mats ? tile.matPalette[tile.mats[p]] : tile.matPalette[0]
      if (m < 0) continue
      const s = tile.srcs ? tile.srcPalette[tile.srcs[p]] : tile.srcPalette[0]
      const x = bx + (p >> 8)
      const z = bz + ((p >> 4) & SECTION_MASK)
      const y = by + (p & SECTION_MASK)
      const key = x + "," + y + "," + z
      assert(!result.has(key))
      result.set(key, materials[m] + "/" + (tile.sources[s] ?? ""))
    }
  }
  return result
}

function decodeVoxels(v: Voxels) {
  const result = new Map<string, string>()
  const c = v.cells
  for (let i = 0; i < c.length; i += 5) {
    const key = c[i] + "," + c[i + 1] + "," + c[i + 2]
    assert(!result.has(key))
    result.set(key, v.materials[c[i + 3]] + "/" + v.sources[c[i + 4]])
  }
  return result
}

function tileMaterialList(tile: Tile) {
  const out: number[] = []
  for (let p = 0; p < SECTION_VOL; p++) {
    const m = tile.mats ? tile.matPalette[tile.mats[p]] : tile.matPalette[0]
    if (m >= 0) out.push(m)
  }
  return out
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
    assert.deepEqual(decodeTiles(tiles.values(), patch.materials), decodeVoxels(expected))
    return patch
  }
}

test("增量合成与整图一致，重排、擦除、隐藏和局部手修保留下层及来源", () => {
  assert.equal(EDGE, 16)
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
  assert.deepEqual(tileMaterialList(first[0]), tileMaterialList(first[1]))
  p.scene.seed++
  assert.equal(step().stats.recomputed, 0)
  right.seed = 55
  const next = step()
  assert.equal(next.stats.recomputed, 1)
  assert.equal(next.changed.length, 1)
  assert.notDeepEqual(tileMaterialList(first[0]), tileMaterialList(next.changed[0]))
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
    ["5,0,0"],
  )
  assert.equal(next.warnings.length, 1)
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
    assert.equal(patch.materials[tileMaterialList(patch.changed[0])[0]], material)
    assert.deepEqual(decodeTiles(patch.changed, patch.materials), decodeVoxels(full))
    assert.equal(cache.update(composeProject(source, layer).project).stats.recomputed, 0)
  }
  change(0, "marble")
  change(1, "glass")
  change(0, "marble")
  change(2, "台座::marble")
})

test("跨模块复用仍校验私有材质名，版本缺失时退回运行时函数身份", () => {
  const build = (local = false) =>
    defineBuilding({
      name: "树",
      namespace: "tree",
      palette: local ? { marble: { name: "松树", color: "#007733" } } : undefined,
      fills: { trunk: { name: "树干", preview: "marble", apply: () => "marble" } },
      build: () => [{ kind: "point", id: "trunk", center: [0, 1, 0], fill: "trunk" }],
    })
  const cache = new ChunkRaster()
  const version = () => "unchanged"
  cache.update(composeProject(build()).project, version)
  assert.equal(cache.update(composeProject(build()).project, version).stats.recomputed, 0)
  const next = cache.update(composeProject(build(true)).project, version)
  assert.equal(next.stats.recomputed, 1)
  assert.equal(next.materials[tileMaterialList(next.changed[0])[0]], "tree::marble")
  const p = composeProject(build(true)).project
  assert.equal(cache.update(p).stats.recomputed, 1)
  assert.equal(cache.update(p).stats.recomputed, 0)
  assert.equal(cache.update(composeProject(build(true)).project).stats.recomputed, 1)
})

test("整块 16³ 实心长方体走均匀分块零数组分配快路径", () => {
  const p = project({ kind: "box", id: "solid", center: [8, 8, 8], size: [16, 16, 16], fill: "marble" })
  const patch = new ChunkRaster().update(p)
  assert.equal(patch.count, SECTION_VOL)
  assert.equal(patch.changed.length, 1)
  assert.equal(patch.changed[0].mats, undefined)
  assert.equal(patch.changed[0].srcs, undefined)
  assert.equal(patch.materials[patch.changed[0].matPalette[0]], "marble")
})

test("脚本删改色卡时只回收必要的索引，旧笔触、遮挡层仍对应正确的材质名", () => {
  const p = project(
    { kind: "point", id: "a", center: [3, 1, 1], fill: "a" },
    { kind: "point", id: "b", center: [34, 1, 1], fill: "b" },
    { kind: "point", id: "c", center: [66, 1, 1], fill: "c" },
  )
  const paint = { name: "石", color: "#a05533" }
  const cache = new ChunkRaster()
  const tiles = new Map<string, Tile>()
  function update(keys: string[], mark: string) {
    p.palette = Object.fromEntries(keys.map((key) => [key, paint]))
    p.scene.edits = { "98,1,1": mark }
    const patch = cache.update(p, () => undefined)
    for (const key of patch.removed) tiles.delete(key)
    for (const tile of patch.changed) tiles.set(tile.key, tile)
    const expected = rasterize(p)
    assert.deepEqual(decodeTiles(tiles.values(), patch.materials), decodeVoxels(expected))
    return patch
  }
  update(["a", "unused", "b", "c"], "b")
  p.scene.parts[1].fill = "new"
  assert.equal(update(["a", "unused", "new", "c"], "new").changed.length, 2)
  // The last swatch moves into the hole left by deleting an unused key.
  assert.equal(update(["a", "new", "c"], "new").changed.length, 1)
  assert.equal(update(["new", "c", "a"], "new").changed.length, 0)
  assert.throws(() => update(["a", "c"], "c"), /未找到填充规则/)
  assert.equal(update(["a", "new", "c"], "new").changed.length, 0)
})
