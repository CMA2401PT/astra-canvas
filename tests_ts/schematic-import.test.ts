import { test } from "node:test"
import assert from "node:assert/strict"
import { gzipSync } from "node:zlib"
import { mkdtemp, realpath, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { Raycaster, Vector3 } from "three"
import { composeProject, defineBuilding, defineSchematic, rasterize } from "../src/index.ts"
import { buildModel } from "../src/studio/viewport/graphics.ts"
import { loadDocument } from "../src/workspace/load.ts"
import { exportSchematic } from "../src/java/schematic.ts"
import { projectMaterials } from "../src/java/bindings.ts"
import { ChunkRaster } from "../src/voxel/chunks.ts"
import { SECTION_MASK, SECTION_SHIFT, SECTION_VOL } from "../src/voxel/section.ts"
import { pack } from "../src/workspace/package.ts"

const step = "minecraft:oak_stairs[facing=north,half=top,shape=straight,waterlogged=true]"
const fence = "minecraft:oak_fence[east=false,north=true,south=true,waterlogged=false,west=false]"

// X moves first, then Z, then Y. Exercise a two-byte palette ID and nonzero air.
function fixture(data = [128, 1, 1, 0, 1, 2, 1, 1, 3]) {
  const int = (n: number) => [n >>> 24, n >>> 16, n >>> 8, n]
  const tag = (type: number, name: string) => [type, 0, name.length, ...Buffer.from(name)]
  return gzipSync(
    Buffer.from([
      ...tag(10, "Schematic"),
      ...tag(3, "Version"),
      ...int(2),
      ...tag(2, "Width"),
      0,
      2,
      ...tag(2, "Length"),
      0,
      2,
      ...tag(2, "Height"),
      0,
      2,
      ...tag(11, "Offset"),
      ...int(3),
      ...int(-100),
      ...int(10),
      ...int(20),
      ...tag(10, "Palette"),
      ...tag(3, "minecraft:oak_log[axis=z]"),
      ...int(0),
      ...tag(3, "minecraft:air"),
      ...int(1),
      ...tag(3, fence),
      ...int(2),
      ...tag(3, "minecraft:oak_planks"),
      ...int(3),
      ...tag(3, step),
      ...int(128),
      0,
      ...tag(7, "BlockData"),
      ...int(data.length),
      ...data,
      ...tag(9, "BlockEntities"),
      10,
      ...int(1),
      ...tag(8, "id"),
      0,
      3,
      97,
      98,
      99,
      0,
      0,
    ]),
  )
}

function states(source: Parameters<typeof rasterize>[0]) {
  const { project } = composeProject(source)
  const patch = new ChunkRaster().update(project)
  const result = new Map<string, string>()
  for (const tile of patch.changed) {
    const bx = tile.sx << SECTION_SHIFT,
      by = tile.sy << SECTION_SHIFT,
      bz = tile.sz << SECTION_SHIFT
    for (let p = 0; p < SECTION_VOL; p++) {
      const m = tile.mats ? tile.matPalette[tile.mats[p]] : tile.matPalette[0]
      if (m < 0) continue
      result.set(
        (bx + (p >> 8)) + "," + (by + (p & SECTION_MASK)) + "," + (bz + ((p >> 4) & SECTION_MASK)),
        project.palette[patch.materials[m]].java!,
      )
    }
  }
  return result
}

test("导入独立的 Sponge v2 素材，原位保留状态和空气，模型可拾取非空部位", () => {
  const asset = defineSchematic("花窗", fixture())
  assert.deepEqual(asset.size, [2, 2, 2])
  assert.equal(asset.blocks, 4)
  assert.deepEqual(Object.fromEntries(states(asset)), {
    "-1,0,-1": step,
    "-1,0,0": "minecraft:oak_log[axis=z]",
    "-1,1,-1": fence,
    "0,1,0": "minecraft:oak_planks",
  })
  const model = buildModel(composeProject(asset).project)
  try {
    const down = (x: number, z: number) =>
      model.pick(new Raycaster(new Vector3(x, 5, z), new Vector3(0, -1, 0)))
    assert(!down(0.5, -0.5))
    assert.equal(down(0.5, 0.5)?.id, "blocks")
    assert.equal(down(0.5, 0.5)?.point.y, 2)
  } finally {
    model.dispose()
  }
})

test("裁剪范围以原最小角为基准，换用同类材质保留朝向，空气不会覆盖已有建筑", () => {
  const asset = defineSchematic("门楣", fixture(), {
    anchor: "min",
    crop: [0, 0, 0, 2, 2, 1],
    replace: { oak_fence: "air", oak_stairs: "birch_stairs" },
  })
  assert.deepEqual(asset.size, [2, 2, 1])
  assert.equal(asset.blocks, 1)
  assert.equal(Object.keys(asset.palette!).length, 1)
  assert.equal(states(asset).get("0,0,0"), step.replace("oak", "birch"))
  const scene = defineBuilding({
    name: "门",
    build: ({ place }) => [
      { id: "base", kind: "box", center: [1, 0.5, 0.5], size: [2, 1, 1], fill: "gold" },
      place("small", asset),
      place("large", asset, { transform: { translate: [2, 0, 0], scale: 2 } }),
    ],
  })
  const result = rasterize(scene)
  assert.equal(result.cells.length / 5, 10)
  assert.equal(result.materials[result.cells[8]], "gold")
})

test("旋转不同实例时 Java 楼梯、栅栏和原木跟随变换，手工绑定优先", () => {
  const asset = defineSchematic("花窗", fixture())
  const doc = composeProject(
    defineBuilding({
      name: "围庭",
      build: ({ place }) => [
        place("a", asset),
        place("b", asset, { transform: { translate: [4, 0, 0], rotate: 90 } }),
      ],
    }),
  )
  const patch = new ChunkRaster().update(doc.project)
  const rows = projectMaterials(doc, new Map(), {}, {}, patch.materials, patch.changed)
  const names = new Set(rows.map((row) => row.block))
  assert(names.has("minecraft:oak_log[axis=x]"))
  assert(names.has(step))
  assert(names.has(step.replace("north", "west")))
  assert(names.has("minecraft:oak_fence[east=true,north=false,south=false,waterlogged=false,west=true]"))
  const { file, key } = rows.find((row) => row.block === step)!
  const changed = projectMaterials(
    doc,
    new Map(),
    {},
    { [file]: { [key]: "minecraft:gold_block" } },
    patch.materials,
    patch.changed,
  )
  assert.equal(changed.find((row) => row.block === "minecraft:gold_block")?.count, 2)
})

test("二进制素材随 pack 携带，Java v3 导出后可读回所有状态", async (t) => {
  const dir = await mkdtemp(join(await realpath(tmpdir()), "astra-schematic-"))
  t.after(() => rm(dir, { recursive: true, force: true }))
  await writeFile(
    join(dir, "scene.ts"),
    'import {defineSchematic} from "astra-canvas"; import bytes from "./a.schem"; export default defineSchematic("花窗",bytes)',
  )
  await writeFile(join(dir, "a.schem"), fixture())
  const packed = await pack(await loadDocument(dir), join(dir, "copy"))
  await rm(join(dir, "a.schem"))
  const doc = await loadDocument(packed)
  const result = await exportSchematic(doc).catch((e) => {
    if (!e.message.includes("未找到 Java 资源")) throw e
    t.skip("未安装可选 Java 资源")
  })
  if (!result) return
  assert.equal(result.blocks, 4)
  assert.equal(result.unbound, 0)
  assert.deepEqual(states(defineSchematic("复查", result.bytes)), states(doc.base))
})

test("损坏、越界与无内容的素材会被拒绝", () => {
  assert.throws(() => defineSchematic("坏块", fixture([127])), /方块表/)
  assert.throws(() => defineSchematic("短块", fixture([128])), /方块数据/)
  assert.throws(() => defineSchematic("裁剪", fixture(), { crop: [0, 0, 0, 3, 2, 2] }), /crop/)
  assert.throws(() => defineSchematic("空块", fixture(), { crop: [1, 0, 0, 2, 1, 1] }), /非空气/)
})
