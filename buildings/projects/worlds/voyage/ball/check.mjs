// 在 astra-canvas/ 执行 node buildings/projects/worlds/voyage/ball/check.mjs
import assert from "node:assert/strict"
import { rasterize } from "astra-canvas"
import sculpture, { ballCenter } from "./scene.ts"
import { launch, thrower } from "../sites.ts"

const vox = rasterize(sculpture)
assert.deepEqual(vox.warnings, [])
assert.deepEqual(ballCenter.map((v, i) => v + thrower[i]), launch)
const body = new Set(), ball = new Set()
for (let i = 0; i < vox.cells.length; i += 5) {
  const [x, y, z, , id] = vox.cells.subarray(i, i + 5)
  const region = vox.sources[id].startsWith("red.") ? ball : body
  region.add([x, y, z].join())
  assert.ok(y >= 0)
}
const center = ballCenter.map(Math.floor)
assert.ok(ball.has(center.join()))
assert.ok(body.has("-8,0,2") && body.has("7,0,-3"))
const neighbors = [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]

// 球已经离手。鞋尖、发梢和围巾两端仍与身体相连。
function checkConnected(cells, start) {
  const queue = [start], rest = new Set(cells)
  rest.delete(start.join())
  for (const [x, y, z] of queue) {
    for (const [dx, dy, dz] of neighbors) {
      const next = [x + dx, y + dy, z + dz]
      if (cells === ball) assert.ok(!body.has(next.join()))
      if (rest.delete(next.join())) queue.push(next)
    }
  }
  assert.equal(rest.size, 0)
}
checkConnected(body, [-8, 0, 2])
checkConnected(ball, center)
console.log({ body: body.size, ball: ball.size, ballCenter, launch })
