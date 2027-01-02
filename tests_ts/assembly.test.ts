import assert from "node:assert/strict"
import { test } from "node:test"
import { readFile } from "node:fs/promises"
import {
  defineBuilding,
  FILTER_PRESETS,
  defineFilter,
  place,
  lots,
  composeProject,
  changeTable,
  makeMark,
  rasterize,
  measure,
  subtree,
  ROOT,
  type Building,
  type Layer,
  type Node,
} from "astra-canvas"
import { loadDocument } from "../src/workspace/load.ts"
import blockDistrict from "../buildings/shared/architecture/modern/district/scene.ts"
const city = defineBuilding({
  name: "测试街区",
  build({ place }) {
    return [place("block-0-0", blockDistrict, { params: { width: 40, depth: 30 } })]
  },
})
import grove from "../buildings/shared/nature/trees/grove/scene.ts"

function office(name: string, color: string) {
  return defineBuilding({
    name,
    params: { floors: 2 },
    seed: 47,
    palette: { glass: { name: "玻璃", pattern: "glass", color, opacity: 0.6 } },
    fills: { facade: { preview: "glass", name: "幕墙", apply: () => "glass" } },
    build({ params: { floors } }) {
      return [{ kind: "box", id: "wall", center: [0.5, floors / 2, 0.5], size: [1, floors, 1], fill: "facade" }]
    },
  })
}
const red = office("朱楼", "#ff1111"),
  blue = office("蓝楼", "#1a10ff")
const row = defineBuilding({
  name: "一排楼",
  params: { width: 10 },
  seed: 3,
  build({ place, params: { width }, seed }) {
    const pair = [
      place("a", red, { params: { floors: 3 } }),
      place("b", blue, { transform: { translate: [width, 0, 0] } }),
    ]
    return seed % 2 ? pair : pair.reverse()
  },
})
const ward = defineBuilding({
  name: "城区",
  params: { width: 24 },
  palette: { glass: { name: "玻璃", color: "#111111" } },
  build({ place, params: { width } }) {
    return [
      place("north", row, { params: { width } }),
      place("south", row, { transform: { translate: [0, 0, 5] } }),
    ]
  },
})

test("同名填充与材质在文件内部绑定，独立求值、重排和父层重名不改变颜色", () => {
  for (const seed of [3, 4]) {
    const layer = { changes: { north: { seed } } }
    const { index, project } = composeProject(ward, layer)
    for (const [slot, name, color] of [
      ["a", "朱楼", "#ff1111"],
      ["b", "蓝楼", "#1a10ff"],
    ]) {
      const fill = index.get("north/" + slot + "/wall")!.fill!
      assert.equal(fill, name + "::facade")
      const style = project.palette[project.fills[fill].preview]
      assert.equal(style.color, color)
      assert.equal(style.opacity, 0.6)
      const { cells, materials, sources } = rasterize(ward, layer)
      for (let i = 0; i < cells.length; i += 5) {
        if (sources[cells[i + 4]] === "north/" + slot + "/wall")
          assert.equal(materials[cells[i + 3]], name + "::glass")
      }
    }
    assert.equal(project.palette["城区::glass"].color, "#111111")
  }
  const { cells, materials } = rasterize(blue)
  assert.equal(materials[cells[3]], "蓝楼::glass")
  const leaking = defineBuilding({
    name: "隔壁",
    build: () => [place("a", blue), { kind: "point", id: "b", center: [1, 1, 1], fill: "facade" }],
  })
  assert.throws(() => composeProject(leaking), /未定义材质/)
})

test("祖先、子楼、手修只影响自己的路径，取出的子树恢复默认参数", () => {
  const before = composeProject(ward)
  const mark = makeMark("neon", [0, 1, 0], before.index.get("north/a/wall"))
  const layer: Layer = { marks: [mark], changes: { [ROOT]: { controls: { width: 31 } } } }
  changeTable(layer, before.index.get("north/a")!.variant)["north/a"] = { controls: { floors: 8 } }
  const after = composeProject(ward, layer)
  assert.equal(after.instances.get("north/a")?.params.floors, 8)
  assert.equal(after.instances.get("south/a")?.params.floors, 3)
  assert.equal(after.project.scene.edits?.["0,4,0"], "neon")
  assert.deepEqual(after.bounds.size, [32, 8, 6])
  assert.equal(subtree(ward, "north/a", layer), red)
  assert.deepEqual(measure(red).size, [1, 2, 1])
  assert.deepEqual(measure(ward, { params: { width: 33 }, transform: { scale: [2, 3, 1] } }).size, [68, 9, 6])
  assert.throws(() => measure(ward, { params: { bad: 1 } }), /未声明/)
})

test("门牌处换楼会暂存旧参数和附着笔触，换回恢复，游离笔触缺材质时留档", () => {
  const district = defineBuilding({
    name: "换楼",
    seed: 1,
    build: ({ seed }) => [place("slot", seed === 1 ? red : blue)],
  })
  const first = composeProject(district)
  const paint = makeMark("朱楼::glass", [0, 0, 0], first.index.get("slot/wall"))
  const layer: Layer = { marks: [paint, makeMark("朱楼::glass", [1, 1, 1])] }
  changeTable(layer, first.index.get("slot")!.variant).slot = { controls: { floors: 5 } }
  layer.changes = { [ROOT]: { seed: 2 } }
  const second = composeProject(district, layer)
  assert.equal(second.bounds.size[1], 2)
  assert.equal(second.marks.size, 0)
  assert.match(second.warnings.join(), /笔触已保留/)
  changeTable(layer, second.index.get("slot")!.variant).slot = { controls: { floors: 9 } }
  layer.changes = { [ROOT]: { seed: 1 } }
  const third = composeProject(district, layer)
  assert.equal(third.bounds.size[1], 5)
  assert.equal(third.marks.size, 2)
  assert.deepEqual(third.warnings, [])
  const changed = composeProject(city, {
    changes: { "block-0-0": { seed: 1 }, "block-0-0/lot-0-0": { controls: { pitch: 5 } } },
  })
  assert.match(changed.warnings.join(), /pitch/)
})

test("可终止的递归、重复引用和无穷 measure 调用有明确边界", () => {
  const fractal: Building = defineBuilding({
    name: "叠塔",
    params: { n: 4 },
    build({ params: { n } }): Node[] {
      return n > 1 ? [place("top", fractal, { params: { n: n - 1 } })] : [place("base", red)]
    },
  })
  assert.equal(composeProject(fractal).instances.size, 5)
  const cycle: Building = defineBuilding({
    name: "循环",
    build() {
      return [place("x", cycle)]
    },
  })
  assert.throws(() => composeProject(cycle), /循环引用/)
  const trap: Building = defineBuilding({
    name: "测量循环",
    build(ctx) {
      ctx.measure(trap)
      return []
    },
  })
  assert.throws(() => measure(trap), /循环引用/)
  assert.throws(
    () => composeProject(defineBuilding({ name: "重复", build: () => [place("a", red), place("a", blue)] })),
    /重复/,
  )
})

test("lots 考虑偏心、旋转、退界及选型失败，密度与排列可复现", () => {
  const long = defineBuilding({
    name: "横楼",
    build: () => [{ kind: "box", id: "house", size: [8, 5, 2], center: [21, -5, 13], fill: "gold" }],
  })
  const town = defineBuilding({
    name: "自动",
    params: { margin: 1 },
    build(ctx) {
      return lots(ctx, {
        width: 12,
        depth: 20,
        spacing: [4, 10],
        designs: [long],
        rotate: true,
        margin: ctx.params.margin,
        ground: 5,
      })
    },
  })
  const { instances, bounds } = composeProject(town)
  assert.equal(instances.size, 7)
  assert.deepEqual([...instances.keys()], [...composeProject(town).instances.keys()])
  assert.equal(bounds.min[1], 5)
  assert(Math.abs(bounds.size[0] - 10) < 1e-8)
  assert.equal(composeProject(town, { changes: { [ROOT]: { controls: { margin: 2 } } } }).instances.size, 1)
  assert.equal(composeProject(grove).instances.size, 19)
})

test("单文件、子树参数试验和无头求值不覆盖编辑文件", async () => {
  const path = "buildings/projects/worlds/atlas/edits.json"
  const raw = await readFile(path, "utf8")
  const trial = await loadDocument("buildings/projects/showcase/landscape-town", {
    subtree: "boulevard/west-tree-0-0",
    params: { height: 20 },
    seed: 99,
  })
  const file = await loadDocument("@/shared/nature/trees/cherry-tree", { params: { height: 20 }, seed: 99 })
  assert.deepEqual(trial.bounds, file.bounds)
  assert.equal(trial.bounds.size[1], 20)
  assert.deepEqual(rasterize(trial.project).cells, rasterize(file.project).cells)
  assert.equal(await readFile(path, "utf8"), raw)
})

test("作品滤镜由修改层覆盖，组装时验证并隔离滤镜文档", () => {
  const original = defineFilter("晨光", { basic: { temperature: 15 } })
  const source = { ...city, filter: original }
  assert.deepEqual(composeProject(source).project.scene.filter, original)
  const scene = composeProject(source, { filter: FILTER_PRESETS[1] }).project.scene
  assert.deepEqual(scene.filter, FILTER_PRESETS[1])
  assert.notEqual(scene.filter, FILTER_PRESETS[1])
  assert.throws(() => composeProject(source, { filter: { ...original, strength: 2 } }), /强度/)
})
