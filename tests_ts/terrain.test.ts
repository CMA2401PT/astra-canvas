import { test } from "node:test"
import assert from "node:assert/strict"
import { Raycaster, Vector3 } from "three"
import {
  composeProject,
  defineBuilding,
  lake,
  mountain,
  plain,
  rasterize,
  rectangle,
  river,
  terrain,
  terrainField,
  type MeshForm,
  type Node,
} from "../src/index.ts"
import { terrainMeshes } from "../src/geometry/terrain.ts"
import { buildModel } from "../src/studio/viewport/graphics.ts"

const source = (...parts: Node[]) => defineBuilding({ name: "地形", build: () => parts })

function cells(...parts: Node[]) {
  const { cells, materials, warnings } = rasterize(source(...parts))
  assert.deepEqual(warnings, [])
  const occupied = new Map<string, string>()
  for (let i = 0; i < cells.length; i += 5) occupied.set(cells.slice(i, i + 3).join(","), materials[cells[i + 3]])
  return occupied
}

test("凹轮廓从地表填到地基，形状经放置后仍使用局部高度和真实边界", () => {
  const land = terrain(
    "land",
    [
      plain(
        [
          [0, 0],
          [8, 0],
          [8, 2],
          [2, 2],
          [2, 6],
          [0, 6],
        ],
        { y: 1 },
      ),
    ],
    { base: -4, transform: { translate: [10, 2, 3], rotate: 90 } },
  )
  const { bounds } = composeProject(source(land))
  assert.deepEqual(bounds.min, [10, -2, -5])
  assert.deepEqual(bounds.max, [16, 3, 3])
  const result = cells(land)
  assert.equal(result.size, (8 * 2 + 2 * 4) * 5)
  assert.equal(result.get("11,-2,-4"), "rock")
  assert.equal(result.get("11,1,-4"), "soil")
  assert(!result.has("13,-1,-1"))
})

test("河道切开整个山体并接入湖底，次序、过深水域和域外河道均不产生空腔或越界写入", () => {
  const hill = mountain(rectangle(14, 14), { height: 9 })
  const pool = lake(rectangle(6, 6), { depth: 30 })
  const stream = river(
    [
      [-20, 0],
      [20, 0],
    ],
    { width: 4, depth: 2 },
  )
  const features = [plain(rectangle(20, 16)), hill, pool, stream]
  const land = terrain("land", features)
  const field = terrainField(land)
  assert.deepEqual(field.column(0, 0), { ground: -5, water: 0 })
  assert.deepEqual(field.column(-6, 0), { ground: -2, water: 0 })
  assert.equal(field.column(11, 0), undefined)
  assert.equal(terrainField(terrain("hill", [hill])).column(0, 0)?.ground, 9)
  assert(field.column(0, 4)!.ground > field.column(0, 6)!.ground)
  const result = cells(land)
  assert.deepEqual(result, cells(terrain("land", [...features].reverse())))
  assert.equal(result.get("0,-6,0"), "sand")
  for (let y = -5; y < 0; y++) assert.equal(result.get("0," + y + ",0"), "water")
  assert.equal(result.get("-6,-2,0"), "water")
  assert.equal(result.get("-6,-3,0"), "sand")
  assert(!result.has("0,0,0"))
  assert(!result.has("-11,-1,0"))
  assert(result.has("0,1,4"))
  const bridge: Node = { kind: "box", id: "bridge", center: [0, 2, 0], size: [2, 2, 2], fill: "marble" }
  assert.equal(cells(bridge, land).get("0,1,0"), "marble")
})

test("河道默认平滑穿过控制点，关闭平滑后使用折线，岸边水深递减", () => {
  const path = [
    [-8, 0],
    [0, 8],
    [8, 0],
  ] as const
  const ground = plain(rectangle(20, 20))
  const water = river(path, { width: 1, depth: 2 })
  const curved = terrainField(terrain("land", [ground, water]))
  const straight = terrainField(terrain("land", [ground, { ...water, smooth: false }]))
  assert.deepEqual(curved.column(0, 8), { ground: -2, water: 0 })
  assert.deepEqual(curved.column(-4, 5), { ground: -2, water: 0 })
  assert.deepEqual(straight.column(-4, 5), { ground: 0 })
  assert(curved.column(0, 8.4)!.ground > -2)
})

test("添加水域可重建场地，覆盖层调水深仍以原始轮廓为准", () => {
  const land = terrain("land", [plain(rectangle(8, 8))])
  const before = terrainField(land)
  land.features.push(lake(rectangle(6, 6), { depth: 1 }))
  assert.deepEqual(before.column(0, 0), { ground: 0 })
  assert.deepEqual(terrainField(land).column(0, 0), { ground: -1, water: 0 })
  const changes = { land: { features: [land.features[0], lake(rectangle(6, 6), { depth: 3 })] } }
  const edited = composeProject(source(land), { changes }).index.get("land")!.part
  assert(edited.kind === "terrain")
  assert.deepEqual(terrainField(edited).column(0, 0), { ground: -3, water: 0 })
  assert.equal(cells(edited).get("0,-2,0"), "water")
  assert.equal(cells(land).get("0,-2,0"), "sand")
})

function closed(mesh: MeshForm) {
  const edges = new Set<string>()
  for (const [a, b, c] of mesh.triangles) {
    assert.equal(new Set([a, b, c]).size, 3)
    for (const [u, v] of [
      [a, b],
      [b, c],
      [c, a],
    ]) {
      if (edges.delete(v + "," + u)) continue
      assert(!edges.has(u + "," + v))
      edges.add(u + "," + v)
    }
  }
  assert.equal(edges.size, 0)
}

test("模型中的岸线、地块边缘及河口均闭合，从上方拾取命中水面", () => {
  const land = terrain("land", [
    mountain(rectangle(12, 10)),
    river(
      [
        [-8, 0],
        [0, 2],
        [8, -2],
      ],
      { y: -1, width: 3 },
    ),
  ])
  const { soil, water } = terrainMeshes(land)
  assert(water)
  closed(soil)
  closed(water)
  const view = buildModel(composeProject(source(land)).project)
  const hit = view.pick(new Raycaster(new Vector3(0, 30, 2), new Vector3(0, -1, 0)))
  assert.equal(hit?.id, "land")
  assert.equal(hit.material, "water")
  assert.equal(hit.point.y, -1)
  view.dispose()
})

test("两片远隔的小岛和横穿大地块的窄河保留在模型网格中", () => {
  const islands = terrain("islands", [
    plain(rectangle(1, 1)),
    plain([
      [1000, 0],
      [1001, 0],
      [1001, 1],
      [1000, 1],
    ]),
  ])
  const { soil } = terrainMeshes(islands)
  assert(soil.points.some(([x]) => Math.abs(x) < 0.5))
  assert(soil.points.some(([x]) => x > 1000))
  const bank = terrain("bank", [
    plain(rectangle(1000, 10)),
    river(
      [
        [0, -6],
        [0, 6],
      ],
      { width: 2 },
    ),
  ])
  const { water } = terrainMeshes(bank)
  assert(water?.points.some(([x, y, z]) => Math.abs(x) < 1 && y === 0 && Math.abs(z) < 1))
})

test("地形缺少陆地、非有限坐标、无效轮廓和水深可诊断", () => {
  const ground = plain(rectangle(10, 10))
  assert.throws(
    () =>
      terrainField(
        terrain("land", [
          river([
            [1, 0],
            [1, 2],
          ]),
        ]),
      ),
    /平原或山地/,
  )
  assert.throws(() => terrainField(terrain("land", [ground], { base: 1 })), /底面/)
  assert.throws(
    () =>
      terrainField(
        terrain("land", [
          mountain([
            [0, 0],
            [0, 1],
            [0, NaN],
          ]),
        ]),
      ),
    /有限数/,
  )
  assert.throws(
    () =>
      terrainField(
        terrain("land", [
          ground,
          lake([
            [1, 1],
            [0, 0],
          ]),
        ]),
      ),
    /至少需要三/,
  )
  assert.throws(
    () =>
      terrainField(
        terrain("land", [
          ground,
          river([
            [1, 1],
            [1, 1],
          ]),
        ]),
      ),
    /一个点/,
  )
  assert.throws(() => terrainField(terrain("land", [ground, lake(rectangle(4, 4), { depth: -1 })])), /水深/)
})
