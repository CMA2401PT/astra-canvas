import assert from "node:assert/strict"
import { test } from "node:test"
import { Raycaster, Vector3 } from "three"
import {
  composeProject,
  defineBuilding,
  junction,
  lake,
  plain,
  rasterize,
  rectangle,
  road,
  terrain,
} from "../src/index.ts"
import { buildModel } from "../src/studio/viewport/graphics.ts"
import { ChunkRaster, type Tile } from "../src/voxel/chunks.ts"
import { SECTION_MASK, SECTION_SHIFT, SECTION_VOL } from "../src/voxel/section.ts"
import { rasterizeVolume } from "../src/voxel/raster.ts"

test("只用 XZ 坐标就能在平原上铺路，填充能直接查询河床与水面", () => {
  const source = defineBuilding({
    name: "水岸",
    fills: {
      banks: {
        name: "地层",
        preview: "grass",
        apply({ terrain, local: [, y] }) {
          assert(terrain)
          return terrain.water !== undefined && y > terrain.ground ? "water" : "rock"
        },
      },
    },
    build() {
      const a = junction("a", [0, 0])
      return [
        terrain("land", [plain(rectangle(24, 24)), lake(rectangle(6, 6))], { fill: "banks" }),
        a,
        road("east", [a.east, [12, 0]]),
        road("free", [
          [-12, 8],
          [12, 8],
        ]),
      ]
    },
  })
  const { cells, materials, sources } = rasterize(source)
  const seen = new Set<string>()
  for (let i = 0; i < cells.length; i += 5) {
    const id = sources[cells[i + 4]]
    if (id !== "land") {
      assert.equal(cells[i + 1], 0)
      seen.add(id)
    }
    if (cells[i] === 0 && cells[i + 1] === -1 && cells[i + 2] === 0) seen.add(materials[cells[i + 3]])
  }
  assert.deepEqual(seen, new Set(["east", "free", "a", "water"]))
})

function route(doc: ReturnType<typeof composeProject>, id: string) {
  const part = doc.index.get(id)?.part
  assert(part?.kind === "road")
  return part
}

test("先声明道路再放路口，嵌套实例分别按自己的变换和修改层吸附", () => {
  const segment = defineBuilding({
    name: "连接线",
    build() {
      const a = junction("a", [0, 1, 0], {
        width: 4,
        transform: { rotate: 90, scale: [2, 1, 1], translate: [2, 0, 0] },
      })
      const b = junction("b", [26, 1, 0])
      return [road("main", [a.south, b.west], { transform: { translate: [0, 0, 2], scale: [1, 1, 2] } }), a, b]
    },
  })
  const district = defineBuilding({
    name: "街区",
    build: ({ place }) => [place("block", segment, { transform: { translate: [0, 3, 4] } })],
  })
  const town = defineBuilding({
    name: "双城",
    build: ({ place }) => [
      place("west", district),
      place("east", district, { transform: { translate: [64, 0, 64], rotate: 90 } }),
    ],
  })
  const before = composeProject(town)
  const id = "east/block/main"
  const main = route(before, id)
  assert.deepEqual(before.warnings, [])
  assert.deepEqual(main.start, { junction: "east/block/a", side: "south", direction: [1, 0, 0] })
  assert.equal(main.end?.junction, "east/block/b")
  assert.deepEqual(main.points, [
    [4, 1, -1],
    [22, 1, -1],
  ])
  assert.equal(main.width, 4)
  assert.deepEqual(before.boxes.get(id)?.size, [8, 1, 18])

  const edits = { changes: { "east/block/a": { width: 6, center: [0, 1, 2] as const } } }
  const after = composeProject(town, edits)
  assert.deepEqual(after.warnings, [])
  assert.deepEqual(route(after, id).points, [
    [7, 1, -1],
    [22, 1, -1],
  ])
  assert.equal(route(after, id).width, 6)
  assert.deepEqual(after.boxes.get(id)?.size, [12, 1, 15])
  assert.deepEqual(route(after, "west/block/main"), route(before, "west/block/main"))

  // 合并两帧分块，检查旧路面清除、材质和来源，未改动的街区应复用。
  const cache = new ChunkRaster()
  const tiles = new Map(cache.update(before.project).changed.map((t) => [t.key, t]))
  const patch = cache.update(after.project)
  assert.equal(patch.stats.recomputed, 2)
  for (const key of patch.removed) tiles.delete(key)
  for (const tile of patch.changed) tiles.set(tile.key, tile)
  function contents(parts: Iterable<Tile>, materials: string[]) {
    const result = new Map<string, string>()
    for (const tile of parts) {
      const bx = tile.sx << SECTION_SHIFT,
        by = tile.sy << SECTION_SHIFT,
        bz = tile.sz << SECTION_SHIFT
      for (let p = 0; p < SECTION_VOL; p++) {
        const m = tile.mats ? tile.matPalette[tile.mats[p]] : tile.matPalette[0]
        if (m < 0) continue
        const s = tile.srcs ? tile.srcPalette[tile.srcs[p]] : tile.srcPalette[0]
        result.set(
          (bx + (p >> 8)) + "," + (by + (p & SECTION_MASK)) + "," + (bz + ((p >> 4) & SECTION_MASK)),
          materials[m] + "/" + (tile.sources[s] ?? ""),
        )
      }
    }
    return result
  }
  const full = rasterize(town, edits)
  const expected = new Map<string, string>()
  for (let i = 0; i < full.cells.length; i += 5)
    expected.set(full.cells.subarray(i, i + 3).join(","), full.materials[full.cells[i + 3]] + "/" + full.sources[full.cells[i + 4]])
  assert.deepEqual(contents(tiles.values(), patch.materials), expected)
})

test("显式路宽优先，端点可改接另一处路口，也能解除两端的吸附", () => {
  const a = junction("a", [0, 1, 0])
  const b = junction("b", [24, 1, 0])
  const c = junction("c", [36, 3, 12])
  const source = defineBuilding({
    name: "改线",
    build: () => [a, b, c, road("link", [a.east, b.west]), road("fixed", [a.north, [0, -16]], { width: 4 })],
  })
  const changed = composeProject(source, {
    changes: { a: { width: 12 }, link: { width: 6, end: c.west } },
  })
  assert.deepEqual(changed.warnings, [])
  assert.equal(route(changed, "fixed").width, 4)
  assert.equal(route(changed, "link").width, 6)
  assert.deepEqual(route(changed, "link").points, [
    [6, 1, 0],
    [32, 3, 12],
  ])
  const detached = composeProject(source, {
    changes: {
      link: {
        start: null,
        end: null,
        points: [
          [8, 2, 3],
          [22, 4, 5],
        ],
      },
    },
  })
  assert.deepEqual(route(detached, "link").points, [
    [8, 2, 3],
    [22, 4, 5],
  ])
  assert.deepEqual(route(composeProject(source), "link").points, [
    [4, 1, 0],
    [20, 1, 0],
  ])
})

test("模型与体素都能拾取地表、水面、路口和跨湖桥面，桥下留有净空", () => {
  const source = defineBuilding({
    name: "湖桥",
    build() {
      const land = terrain("land", [plain(rectangle(20, 16), { y: 2 }), lake(rectangle(8, 12), { depth: 2 })])
      const cross = junction("cross", [-7, 7, 0], { width: 4 })
      return [land, cross, road("bridge", [cross.east, [10, 0]])]
    },
  })
  const { project } = composeProject(source)
  const model = buildModel(project)
  try {
    const down = (x: number, z: number, y = 10) =>
      model.pick(new Raycaster(new Vector3(x, y, z), new Vector3(0, -1, 0)))
    const ground = down(6.5, 4.5)
    assert.equal(ground?.id, "land")
    assert.equal(ground.point.y, 2)
    const cross = down(-7.5, 0.5)
    assert.equal(cross?.id, "cross")
    assert.equal(cross.point.y, 7)
    const deck = down(0.5, 0.5)
    assert.equal(deck?.id, "bridge")
    assert.equal(deck.point.y, 7)
    const water = down(0.5, 0.5, 5)
    assert.equal(water?.id, "land")
    assert.equal(water.material, "water")
    assert.equal(water.point.y, 0)
    assert.equal(down(0.5, 0.5, -0.5)?.point.y, -2)
  } finally {
    model.dispose()
  }
  const { volume, materials, sources } = rasterizeVolume(project)
  assert.equal(sources[volume.get(6, 1, 4)!.source], "land")
  assert.equal(sources[volume.get(-8, 6, 0)!.source], "cross")
  assert.equal(sources[volume.get(0, 6, 0)!.source], "bridge")
  assert.equal(volume.get(0, 4, 0), undefined)
  assert.equal(materials[volume.get(0, -1, 0)!.material], "water")
  assert.equal(sources[volume.get(0, -1, 0)!.source], "land")
})
