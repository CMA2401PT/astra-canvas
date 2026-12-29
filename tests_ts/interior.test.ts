import { readFileSync } from "node:fs"
import assert from "node:assert/strict"
import { test } from "node:test"
import { defineBuilding, rasterize, type Node } from "astra-canvas"
import { interior, interiorFills, interiorPalette } from "../buildings/shared/architecture/modern/city-house/interior.ts"
import { cityPlan } from "../buildings/shared/architecture/modern/city-house/plan.ts"

function blocks(nodes: Node[]) {
  const room = defineBuilding({
    name: "室内",
    palette: interiorPalette,
    fills: interiorFills,
    build: () => nodes,
  })
  const { cells, materials, warnings } = rasterize(room)
  assert.deepEqual(warnings, [])
  const result = new Map<string, string>()
  for (let i = 0; i < cells.length; i += 5) {
    result.set(cells.slice(i, i + 3).join(","), materials[cells[i + 3]].split("::").at(-1)!)
  }
  return result
}

function leaves(nodes: Node[]): number {
  return nodes.reduce((n, node) => n + (node.kind === "group" ? leaves(node.children) : 1), 0)
}

const space = { width: 41, depth: 39, seed: 331, pitch: 6, floor: 0, top: false, kind: 0, inside: () => true }

test("五类不规则楼板的室内不越界，入口、中轴、楼梯前厅和二层横向连廊保持畅通", () => {
  for (let kind = 0; kind < 5; kind++) {
    const seed = 23 + kind
    const { plates, width, depth } = cityPlan(seed, {
      width: 28 + kind * 4,
      depth: 38,
      form: kind,
      floors: 8,
    })
    for (const floor of [0, 1, 7]) {
      const inside = (x: number, z: number) => plates[floor].inside(x, z, 2)
      const top = floor === 7
      const nodes = interior({ ...space, seed, width, depth, kind, floor, top, inside })
      assert(leaves(nodes) <= 25)
      for (const [position, material] of blocks(nodes)) {
        const [x, y, z] = position.split(",").map(Number)
        assert(inside(x, z), position)
        assert(x < 0 || x > 1, position)
        if (floor === 1) assert(z < 2 || z > 4, position)
        if (z === 1) assert(top && material === "inRail" && x < -2, position)
        assert(y > 0 && y <= space.pitch)
        if (y === space.pitch) assert(!top && x >= -2 && x < 0 && z === 0)
      }
    }
  }
})

test("折返梯两列连续升至上一层，转台贯通，每步至少有两格净空，顶层封边", () => {
  for (const pitch of [5, 6, 7, 8]) {
    const levels: Node[] = [0, 1, 2].map((floor) => ({
      id: "floor-" + floor,
      kind: "group",
      transform: { translate: [0, pitch * floor, 0] },
      children: interior({ ...space, pitch, floor, top: floor === 2 }),
    }))
    const voxels = blocks(levels)
    const rise = Math.ceil(pitch / 2)
    for (let x = -4; x < 0; x++) {
      for (let z = -4; z <= 0; z++) {
        const landing = z <= -rise
        const height = landing ? rise : x < -2 ? 1 - z : 2 * rise + z
        const step = landing || height > pitch ? "inOak" : x < -2 ? "inUp" : "inDown"
        for (const y of [Math.min(height, pitch), Math.min(height, pitch) + pitch]) {
          assert.equal(voxels.get([x, y, z].join(",")), step)
          for (const dy of [1, 2]) assert(!voxels.has([x, y + dy, z].join(",")))
        }
      }
    }
    assert.equal(voxels.get([-3, 2 * pitch + 1, 1].join(",")), "inRail")
  }
  assert.throws(() => interior({ ...space, pitch: 9 }), /层高/)
  assert.throws(() => interior({ ...space, inside: (x) => x >= -3 }), /核心净空/)
})

test("业态与种子决定陈设，大房间中间有茶座、宴席、陈列、工位或岛台，床头床尾完整", () => {
  const hotel = interior({ ...space, floor: 1 })
  assert.deepEqual(hotel, interior({ ...space, floor: 1 }))
  assert.notDeepEqual(blocks(hotel), blocks(interior({ ...space, floor: 1, seed: 232 })))
  for (const [kind, fill] of ["inTea", "inTable", "inDisplay", "inOffice", "inIsland"].entries()) {
    const nodes = interior({ ...space, kind })
    const furnishings = nodes.flatMap((node) => (node.kind === "group" ? node.children : []))
    assert(furnishings.some((n) => n.id.endsWith("-island") && n.kind === "box" && n.fill === fill))
  }
  const beds = blocks(hotel)
  let pairs = 0
  for (const [position, material] of beds) {
    if (material !== "inQuilt" && material !== "inRed") continue
    const [x, y, z] = position.split(",").map(Number)
    const adjacent = [
      [x - 1, y, z],
      [x + 1, y, z],
      [x, y, z - 1],
      [x, y, z + 1],
    ]
    assert(adjacent.some((p) => beds.get(p.join(",")) === (material === "inRed" ? "inCloud" : "inPillow")))
    pairs++
  }
  assert(pairs >= 4)
  const interiorJava = JSON.parse(
    readFileSync(new URL("../buildings/shared/architecture/modern/city-house/java.json", import.meta.url), "utf8"),
  )
  for (const [key, mat] of Object.entries(interiorPalette)) {
    assert(key.startsWith("in") && (mat.java || key in interiorJava), key)
  }
})
