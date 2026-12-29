import assert from "node:assert/strict"
import { test } from "node:test"
import { defineBuilding, rasterize } from "astra-canvas"
import walk, { walkPlan } from "../buildings/shared/parts/chinese/jin-walk/scene.ts"

function sample(length: number, kind: number, gate: number) {
  const source = defineBuilding({
    name: "廊墙",
    build: ({ place }) => [place("test", walk, { params: { length, kind, gate } })],
  })
  const { cells, materials, warnings } = rasterize(source)
  assert.deepEqual(warnings, [])
  const map = new Map<number, string>()
  const key = (x: number, y: number, z: number) => x * 1000 + y * 20 + z
  const min = [Infinity, Infinity, Infinity],
    max = min.map(() => -Infinity)
  for (let i = 0; i < cells.length; i += 5) {
    for (let j = 0; j < 3; j++) {
      min[j] = Math.min(min[j], cells[i + j])
      max[j] = Math.max(max[j], cells[i + j])
    }
    map.set(key(cells[i], cells[i + 1], cells[i + 2]), materials[cells[i + 3]].split("::").at(-1)!)
  }
  const { half, depth, top, base } = walkPlan({ length, kind })
  assert.deepEqual(min, [-half, base, (1 - depth) / 2])
  assert.deepEqual(max, [half, top, (depth - 1) / 2])
  return (x: number, y: number, z: number) => map.get(key(x, y, z))
}

test("四类廊墙的门洞南北贯通，开门时中轴有连续地面，关门时恢复栏杆或墙身", () => {
  for (const length of [11, 27, 41, 201])
    for (const kind of [0, 1, 2, 3]) {
      const hit = sample(length, kind, 1)
      const span = (walkPlan({ length, kind }).depth - 1) / 2
      for (let x = -2; x <= 2; x++)
        for (let z = -span; z <= span; z++) {
          assert(hit(x, 0, z))
          for (let y = 1; y <= 6; y++) assert(!hit(x, y, z))
        }
    }
  for (const kind of [0, 1, 2, 3]) {
    const hit = sample(37, kind, 0)
    for (let x = -2; x <= 2; x++) assert(hit(x, 1, kind % 2 ? 3 : 0))
  }
  assert.throws(() => walkPlan({ length: 12 }), /奇数/)
  assert.throws(() => walkPlan({ length: 203 }), /奇数/)
})

test("游廊、飞桥和马道可以从两端沿 X 直通，不受侧门影响", () => {
  for (const kind of [1, 2, 3])
    for (const gate of [0, 1]) {
      const hit = sample(47, kind, gate)
      const deck = kind === 2 ? 16 : 0,
        lane = kind === 2 ? 5 : 2
      for (let x = -23; x <= 23; x++)
        for (let z = -lane; z <= lane; z++) {
          assert(hit(x, deck, z))
          for (let h = 1; h <= 6; h++) assert(!hit(x, deck + h, z))
        }
      if (kind === 2) {
        for (let x = 0; x < 20; x++) assert.equal(hit(x, 18, 6), x % 3 ? "stoneCap" : undefined)
      } else {
        assert.equal(hit(23, 5, 5), "glow")
        assert.equal(hit(23, 4, 3), "red")
      }
    }
})

test("月洞中宽上下窄，两侧木窗透景，门券和檐角对称", () => {
  const hit = sample(41, 0, 1)
  assert(!hit(4, 4, 0))
  assert(hit(4, 7, 0))
  assert(hit(4, 1, 0))
  assert.equal(hit(10, 5, 0), "lattice")
  assert(!hit(11, 6, 0))
  for (let x = 0; x <= 20; x++)
    for (let y = 0; y <= 13; y++) for (let z = -3; z <= 3; z++) assert.equal(hit(x, y, z), hit(-x, y, -z))
})

test("以中央格旋转 90 度接入一段飞桥，廊心到桥头没有缝隙或门槛", () => {
  const cross = defineBuilding({
    name: "廊桥转接",
    build: ({ place }) => [
      place("crossing", walk, { params: { kind: 1, length: 17, gate: 1 } }),
      // 廊外沿在 Z=6。桥头下一格为 Z=7，桥长 15，旋转后中心格需向正 Z 补一格。
      place("overpass", walk, {
        params: { kind: 3, length: 15, gate: 0 },
        transform: { rotate: 90, translate: [0, 0, 15] },
      }),
    ],
  })
  const { cells, warnings } = rasterize(cross)
  assert.deepEqual(warnings, [])
  let paving = 0
  for (let i = 0; i < cells.length; i += 5) {
    const [x, y, z] = cells.subarray(i, i + 3)
    if (Math.abs(x) > 2 || z < 0 || z > 21) continue
    if (y === 0) paving++
    assert(y <= 0 || y > 6)
  }
  assert.equal(paving, 5 * 22)
})
