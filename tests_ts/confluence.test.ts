import { test } from "node:test"
import assert from "node:assert/strict"
import { ROOT, composeProject, rasterize } from "astra-canvas"
import palms from "../buildings/projects/worlds/confluence/palms/scene.ts"
import pane from "../buildings/projects/worlds/confluence/window/scene.ts"
import island from "../buildings/projects/worlds/confluence/keepsake/scene.ts"
import bed from "../buildings/projects/worlds/confluence/flowerbed/scene.ts"
import replies from "../buildings/projects/worlds/confluence/letters/scene.ts"
import { letters } from "../buildings/projects/worlds/confluence/letters/letters.ts"

function cellsOf(source: Parameters<typeof rasterize>[0], controls: Record<string, number> = {}) {
  const { warnings, cells, materials } = rasterize(source, { changes: { [ROOT]: { controls } } })
  assert.deepEqual(warnings, [])
  const result = new Map<string, string>()
  for (let i = 0; i < cells.length; i += 5) {
    result.set(cells.subarray(i, i + 3).join(","), materials[cells[i + 3]])
  }
  return result
}

test("同一捧水 · 两手各有五个分离的指尖，七股水从掌心落到海面", () => {
  const { warnings, boxes } = composeProject(palms)
  assert.deepEqual(warnings, [])
  const hands = [
    ["human", -1],
    ["machine", 1],
  ] as const
  for (const [hand, side] of hands) {
    const tips = [...boxes]
      .filter(([id]) => id.startsWith(hand + "/") && id.endsWith("-nail"))
      .sort(([, a], [, b]) => side * (b.center[0] - a.center[0]))
    const fingers = ["thumb", "index", "middle", "ring", "little"]
    assert.deepEqual(
      tips.map(([id]) => id),
      fingers.map((finger) => hand + "/" + finger + "-nail"),
    )
    let inner = Infinity
    for (const [id, { min, max }] of tips) {
      assert.ok(side * min[0] > 0 && side * max[0] > 0, id)
      assert.ok(Math.max(Math.abs(min[0]), Math.abs(max[0])) < inner, id)
      inner = Math.min(Math.abs(min[0]), Math.abs(max[0]))
    }
  }
  const streams = [...boxes].filter(([id]) => id.startsWith("falls/") && id.endsWith("-silk"))
  assert.equal(streams.length, 7)
  for (const [id, { min, max }] of streams) assert.ok(min[1] < 1 && max[1] > 157, id)
})

test("第一扇窗 · 掌心岛留给建筑师的一格能用原窗的木料补上", () => {
  const first = cellsOf(pane)
  assert.equal(first.size, 69)
  assert.equal(first.get("-3,0,0"), "one-window::first")
  assert.equal(first.get("3,6,0"), "one-window::cap")
  // 掌心岛在大地图中的基准高度为 158，对应世界坐标 [7, 171, 3]。
  const joint = "7,13,3"
  assert.equal(cellsOf(island).has(joint), false)
  assert.equal(cellsOf(island, { finish: 1 }).get(joint), first.get("3,6,0"))
})

test("花圃 · 改半径会扩展边界，改瓣数只影响地面以上的布置", () => {
  const small = cellsOf(bed, { radius: 5 })
  const full = cellsOf(bed, { radius: 8.6, petals: 5 })
  const four = cellsOf(bed, { radius: 8.6, petals: 4 })
  assert.equal(small.size, 203)
  assert.equal(full.size, 622)
  const ground = (cells: Map<string, string>) => new Map([...cells].filter(([key]) => Number(key.split(",")[1]) < 0))
  assert.notDeepEqual(ground(small), ground(full))
  assert.deepEqual(ground(full), ground(four))
  assert.notDeepEqual(full, four)
})

test("九封回信 · 每封信都有独立的讲台，位置与书稿一致", () => {
  const cells = cellsOf(replies)
  const stands = [...cells].filter(([, material]) => material === "nine-replies::stand").map(([key]) => key)
  assert.equal(stands.length, 9)
  assert.equal(letters.length, 9)
  assert.deepEqual(new Set(stands), new Set(letters.map(({ at }) => at.join(","))))
})
