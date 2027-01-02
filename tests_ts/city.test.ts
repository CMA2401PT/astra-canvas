import assert from "node:assert/strict"
import { existsSync } from "node:fs"
import test from "node:test"
import { composeProject, rasterize } from "astra-canvas"
import block, { blockPlan } from "../buildings/shared/architecture/modern/city-block/scene.ts"
import house, { cityPlan, pitch } from "../buildings/shared/architecture/modern/city-house/scene.ts"
import { loadDocument } from "../src/workspace/load.ts"
import { exportSchematic } from "../src/java/schematic.ts"

function positions(v: ReturnType<typeof rasterize>) {
  assert.deepEqual(v.warnings, [])
  const rows = new Set<string>()
  for (let i = 0; i < v.cells.length; i += 5) rows.add([v.cells[i], v.cells[i + 1], v.cells[i + 2]].join())
  return (x: number, y: number, z: number) => rows.has([x, y, z].join())
}

test("同一种子可只换招牌或用途，保留各层轮廓；不同种子会同时改变平面、层数、风格和用途", () => {
  const plans = Array.from({ length: 64 }, (_, i) => cityPlan(i))
  for (const key of ["width", "depth", "floors", "form", "style", "tone", "kind"] as const)
    assert(new Set(plans.map((p) => p[key])).size >= 4)
  assert(new Set(plans.map((p) => JSON.stringify(p.plates.map((l) => l.rectangles)))).size > 60)
  const a = plans[17],
    b = cityPlan(a.seed, { signSeed: 31, kind: (a.kind + 1) % 5 })
  assert.deepEqual(
    a.plates.map((p) => p.rectangles),
    b.plates.map((p) => p.rectangles),
  )
  const sign = (signSeed: number) =>
    composeProject({ ...house, params: { ...house.params, signSeed } }).index.get("sign/panel")!.part.name
  assert.equal(sign(2), sign(2))
  assert(new Set([2, 4, 5, 6, 7, 8].map(sign)).size > 1)
})

test("楼板阶段与截面逐格一致，外挑和回退都能封边，首层大门和楼梯井留空", () => {
  for (const seed of [1, 9, 31, 14481]) {
    const { plates, width, depth } = cityPlan(seed)
    const at = (stage: number) => positions(rasterize({ ...house, seed, params: { ...house.params, stage } }))
    const slabs = at(1),
      built = at(3)
    for (const [i, plate] of plates.entries()) {
      const y = i * pitch
      for (let x = -width / 2; x < width / 2; x++)
        for (let z = -depth / 2; z < depth / 2; z++) {
          const inside = plate.inside(x, z)
          assert.equal(slabs(x, y, z), inside)
          const stair = i && x >= -4 && x < 0 && z >= -4 && z <= 0
          if (!stair && (inside || plates[i - 1]?.inside(x, z))) assert(built(x, y, z))
        }
      if (i) assert(!built(-4, y, -3))
    }
    for (let z = 1; z < depth / 2 + 3; z++)
      for (const x of [0, 1]) for (let y = 1; y <= 3; y++) assert(!built(x, y, z))
  }
})

test("相邻楼从共墙门洞或宽巷上方贯通，二层和高空连廊都有连续桥面和四格净空", async () => {
  let upper = 0,
    party = 0
  for (const seed of [17, 24, 71]) {
    const params = { ...block.params, count: 5, peak: 13 }
    const { lots } = blockPlan(seed, params)
    const at = positions(rasterize({ ...block, seed, params }))
    for (let i = 1; i < lots.length; i++) {
      const a = lots[i - 1],
        b = lots[i]
      assert.equal(a.params.east, b.params.west)
      if (!b.alley) party++
      if (b.params.west) upper++
      for (const level of [1, b.params.west].filter(Boolean)) {
        const y = pitch * level
        for (let z = 2; z <= 4; z++)
          for (let x = a.x; x <= b.x; x++) {
            assert(at(x, y, z), [seed, x, y, z].join())
            for (let h = 1; h <= 4; h++) assert(!at(x, y + h, z), [seed, x, y + h, z].join())
          }
      }
    }
  }
  assert(upper > 0 && party > 0)
  const doc = await loadDocument("@/shared/architecture/modern/city-block", { params: { count: 3, peak: 6 } })
  if (existsSync(".astra/java/render.zip") || existsSync(".astra/java/default-materials.zip") || process.env.ASTRA_JAVA_ASSETS) {
    assert.equal((await exportSchematic(doc)).unbound, 0)
  }
  assert(!doc.sources.some((s) => s.endsWith(".schem")))
})

test("只改楼群种子和密度，仍可在小地块及上下限层数独立出图", () => {
  for (let seed = 0; seed < 64; seed++) {
    const params = { ...house.params, width: 28, depth: 28, floors: [2, 5, 24][seed % 3] }
    const { warnings } = composeProject({ ...house, seed, params })
    assert.deepEqual(warnings, [])
  }
  const { lots } = blockPlan(5, { joined: 0 })
  assert(lots.every((l) => !l.params.links && !l.params.west && !l.params.east))
})

test("同一限高可选中轴、双峰、阶梯与偏心布局，换装修不改变承重轮廓和店招", () => {
  const rows = [22, 71, 24, 121].map((seed) => blockPlan(seed, { count: 5, peak: 11 }))
  assert.deepEqual(
    rows.map((r) => r.rhythm),
    [0, 1, 2, 3],
  )
  assert.deepEqual(
    rows.map((r) => r.lots.findIndex((l) => l.params.floors === 11)),
    [2, 1, 0, 3],
  )
  const decorated = (interiorSeed: number) =>
    composeProject({ ...house, seed: 14481, params: { ...house.params, interiorSeed } }).index
  const a = decorated(5),
    b = decorated(88)
  const keep = (id: string) => id.startsWith("skin-") || id.startsWith("sign/")
  const structure = (doc: typeof a) => [...doc].filter(([id]) => keep(id)).map(([, entry]) => entry.part)
  assert.deepEqual(structure(a), structure(b))
  assert.notDeepEqual(a.get("floor-0")!.part, b.get("floor-0")!.part)
})
