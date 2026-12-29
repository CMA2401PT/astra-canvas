import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { test } from "node:test"
import { defineBuilding, measure, rasterize } from "astra-canvas"
import palace, { palacePlan } from "../buildings/shared/architecture/chinese/jin-palace/scene.ts"

const bindings = JSON.parse(
  readFileSync(new URL("../buildings/shared/architecture/chinese/jin-palace/java.json", import.meta.url), "utf8"),
)
const key = (x: number, y: number, z: number) => x + z * 128 + y * 16384
function build(seed: number, params: Record<string, number>) {
  const src = defineBuilding({
    name: "宫阁",
    build: ({ place }) => [place("hall", palace, { seed, params })],
  })
  const { cells, materials, warnings } = rasterize(src)
  assert.deepEqual(warnings, [])
  const occupied = new Set<number>()
  let height = 0
  for (let i = 0; i < cells.length; i += 5) {
    const [x, y, z, id] = cells.subarray(i, i + 4)
    const material = materials[id].split("::").at(-1)!
    assert(bindings[material] || palace.palette?.[material]?.java, material)
    occupied.add(key(x, y, z))
    height = Math.max(height, y + 1)
  }
  const plan = palacePlan(seed, params)
  assert.equal(height, plan.height)
  assert.deepEqual(measure(src).size, [plan.width, plan.height, plan.depth])
  return { occupied, plan }
}

test("八格扩间，前后抱厦与首层外墙的位置固定，三种型制可由种子选择或手动指定", () => {
  const styles = new Set<number>()
  for (const seed of [1, 3, 5]) {
    const plan = palacePlan(seed)
    styles.add(plan.style)
    assert.deepEqual(plan, palacePlan(seed))
  }
  assert.equal(styles.size, 3)
  for (const bays of [3, 5, 7])
    for (const floors of [1, 2, 3, 4])
      for (const style of [0, 1, 2]) {
        const params = { bays, floors, style }
        const plan = palacePlan(17, params)
        assert.equal(plan.style, style)
        assert.equal(plan.front, 10)
        assert.deepEqual(plan.floorY, [0, 24, 44, 64].slice(0, floors))
        assert.deepEqual(measure(palace, { seed: 17, params }).size, [8 * bays + 21, plan.height, 57])
      }
})

test("歇山、重檐攒尖与十字歇山的瓦顶、脊饰及抱厦均与主体相连，贯通层铺地无障碍", () => {
  for (const [seed, bays, floors, tone] of [
    [1, 3, 1, 0],
    [5, 5, 4, 1],
    [3, 7, 2, 2],
  ]) {
    const { occupied, plan } = build(seed, { bays, floors, tone, links: 1, cross: 1 })
    for (let u = -2; u <= 2; u++)
      for (let t = -38; t <= 38; t++) {
        for (let y = 0; y <= 9; y++) {
          if (Math.abs(t) <= 28) assert.equal(occupied.has(key(u, y, t)), !y)
          if (Math.abs(t) <= plan.width / 2) assert.equal(occupied.has(key(t, y, u)), !y)
          if (floors > 1 && y <= 7 && Math.abs(t) <= 19) assert.equal(occupied.has(key(u, 24 + y, t)), !y)
        }
      }
    const queue = [0]
    while (queue.length) {
      const p = queue.pop()!
      if (!occupied.delete(p)) continue
      for (const d of [-1, 1, -128, 128, -16384, 16384]) if (occupied.has(p + d)) queue.push(p + d)
    }
    assert.equal(occupied.size, 0)
  }
})

test("独立宫楼保留侧墙及二层护栏，南北门默认可通行", () => {
  const { occupied } = build(3, {})
  for (let i = 1; i <= 9; i++) {
    assert(!occupied.has(key(0, i, 10)))
    assert(!occupied.has(key(0, i, -10)))
  }
  assert(occupied.has(key(18, 1, 0)))
  assert(occupied.has(key(0, 25, 15)))
})

test("逐层爬梯有完整背柱，能从每层楼面走进中轴，单层殿不设梯井", () => {
  assert.equal(palace.palette?.ladder.java, "minecraft:ladder[facing=north,waterlogged=false]")
  assert(!bindings.ladder, "朝向应随楼阁旋转")
  for (const floors of [1, 2, 3, 4]) {
    const params = { ...palace.params, bays: 3, floors, style: 1, links: 1, cross: 1 }
    const { floorY } = palacePlan(23, params)
    const { cells, materials, warnings } = rasterize({ ...palace, seed: 23, params })
    assert.deepEqual(warnings, [])
    const section = new Map<string, string>()
    for (let i = 0; i < cells.length; i += 5) {
      if (cells[i] !== 3) continue
      section.set([cells[i + 1], cells[i + 2]].join(), materials[cells[i + 3]].split("::").at(-1)!)
    }
    const at = (y: number, z: number) => section.get([y, z].join())
    if (floors === 1) {
      assert(![...section.values()].includes("ladder"))
      continue
    }
    for (let y = 1; y <= floorY.at(-1)! + 1; y++) {
      assert.equal(at(y, 3), "ladder", "梯级 Y=" + y)
      assert(["ink", "coin", "lamp"].includes(at(y, 4)!))
    }
    for (const y of floorY) {
      for (let z = 0; z <= 2; z++) {
        assert(at(y, z))
        assert(!at(y + 1, z) && !at(y + 2, z))
      }
    }
  }
})
