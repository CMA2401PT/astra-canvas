import { test } from "node:test"
import assert from "node:assert/strict"
import quay, { crossing } from "../buildings/projects/lantern-quay/scene.ts"
import { promenadePlan } from "../buildings/shared/parts/stone-arch/arc-promenade/scene.ts"
import { connectedVolume } from "./connected-volume.ts"

test("灯市渡的两处船台、灯摊、旅馆和桥亭由同一条步行线连通", () => {
  const block = connectedVolume(quay)
  const walk = (x: number, y: number, z: number) => {
    const where = [x, y, z].join()
    assert(block(x, y, z), "落脚处缺砖 " + where)
    assert(!block(x, y + 1, z) && !block(x, y + 2, z), "通道被挡 " + where)
  }
  // 两边船台的地板都在 Y=3，木梯高的一侧朝北。
  for (const side of [-1, 1]) {
    const h = 8 + side
    for (let z = 11; z <= 19 + h; z++)
      for (let x = 24; x <= 26; x++) {
        const y = z <= 17 ? h : Math.max(3, h + 18 - z)
        walk(side * x, y, z)
        if (z >= 18 && y > 3) assert.equal(block(side * x, y, z), "stair")
      }
    for (let x = 15; x <= 26; x++) for (let z = 10; z <= 12; z++) walk(side * x, h, z)
  }
  // 进馆、穿亭，门前各绕到一座摊位。
  for (let z = -20; z <= 11; z++) walk(-26, 7, z)
  for (let z = -15; z <= 11; z++) walk(17, 9, z)
  for (let x = -31; x <= -26; x++) walk(x, 7, 4)
  for (let x = 17; x <= 24; x++) walk(x, 9, 5)

  const { path } = promenadePlan(crossing)
  let previous = 14
  for (const { x, y, z, half } of path) {
    const current = 2 * (7 + y) + half
    assert(Math.abs(current - previous) <= 1)
    for (let dz = -1; dz <= 1; dz++) {
      walk(x, 7 + y + half, 11 + z + dz)
      if (half) assert.equal(block(x, 8 + y, 11 + z + dz), "sandHalf")
    }
    previous = current
  }
  assert.equal(previous, 18)
})
