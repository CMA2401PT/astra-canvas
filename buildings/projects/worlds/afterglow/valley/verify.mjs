// 在交付用的方块表上检查视差与脚点。脚点是地面上方的位置，眼睛在该处再高 1.62 格。
import assert from "node:assert/strict"
import { composeProject, rasterize } from "astra-canvas"
import { pack } from "../../../../../tools/visit/pack.mjs"
import { atlas } from "../../../../../tools/visit/grid.mjs"
import scene from "./scene.ts"
import { groundPath, highPath, inlet, island, leftSeat, rightSeat } from "./site.ts"
import { houses, loggia, streets } from "./quarter.ts"
import { pontoon } from "./quay.ts"
import { lightDeck, clockDeck } from "./towers.ts"

const { project } = composeProject(scene)
const grid = atlas(pack(rasterize(scene), project.palette))
const world = point => point.map((n, i) => n + island[i])
const start = world(inlet)
const { blocks, size, origin } = grid.metadata
assert.deepEqual(start, [-265, 12, 92])
assert.deepEqual(world(leftSeat), [-438.5, 117, -160.5])
assert.ok(Math.abs(leftSeat[0] - rightSeat[0] - 1.08) < 1e-12)
assert.equal(grid.walk(world(leftSeat), world(rightSeat)).steps, 1)
for (const { eye, id } of scene.cameras) assert.equal(grid.block(...eye), null, id + " 机位被遮住了")

// 看同一个花谷，却只能从各自的位置看见一枚不同颜色的铃。检查灯珠的迎光面和四角。
for (const [i, seat] of [leftSeat, rightSeat].entries()) {
  const eye = world([seat[0], seat[1] + 1.62, seat[2]])
  const current = ["red", "blue"][i]
  for (const [name, x] of [["red", 16.5], ["blue", 39.5]]) {
    const centre = world([x, 120.5, -146.5])
    const hit = grid.ray(eye, centre)
    if (name === current) {
      assert.equal(grid.ray(eye, centre, { glass: true })?.source, "lodge.window")
      assert.equal(hit?.source, "lodge.chimes." + name + ".light")
    }
    for (const dx of [-.495, 0, .495]) for (const dy of [-.495, 0, .495]) for (const dz of [-.495, 0, .495]) {
      const ray = grid.ray(eye, world([x + dx, 120.5 + dy, -146.5 + dz]))
      if (name === current) assert.ok(ray?.source.startsWith("lodge.chimes." + name))
      else assert.match(ray?.source, /^lodge\.(fold|drawn|tie-side)/)
    }
  }
  for (const [where, source] of [
    [[68, 125, -68], "wind/rotor-centre"],
    [[72, 121, 32], "lookout/"],
    [[12, 123, 202], "signals.light.watch"],
    [[-48, 106, -31], "signals.bell.belfry"],
  ]) assert.ok(grid.ray(eye, world(where))?.source.startsWith(source), source)
}

// 检查同一条街道相邻的转角。单独判断两点连通，会漏掉一处必须绕远的断阶。
for (const path of [groundPath, highPath, ...streets.map(street => street.route)]) {
  for (let i = 1; i < path.length; i++) {
    const a = world(path[i - 1]), b = world(path[i])
    const walk = grid.walk(a, b)
    const span = Math.abs(b[0] - a[0]) + Math.abs(b[2] - a[2])
    assert.ok(walk.steps <= span + 2, "断阶 " + a.join(",") + " 至 " + b.join(","))
  }
}

// 从桥头走遍所有相通的踏面，逐栋检查前门、后门和每一层楼的中央。
const visited = new Set([start.join(",")])
const queue = [start]
for (const [x, y, z] of queue) {
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, -1], [0, 1]]) {
    const point = grid.step(x, y, z, dx, dz)
    if (!point || visited.has(point.join(","))) continue
    visited.add(point.join(","))
    queue.push(point)
  }
}
let levels = 0
for (const { x, y, z, b, floors } of houses) {
  const landings = [[x, y, z - b], [x, y, z + b]]
  for (let k = 0; k < floors; k++) landings.push([x, y + 7 * k, z])
  for (const p of landings) assert.ok(visited.has(world(p).join(",")), "无法进入 " + p.join(","))
  levels += floors
}

const walks = {}
for (const [place, goal] of Object.entries({
  雪谷的窗: leftSeat,
  廊桥: loggia,
  风机旁的旧塔: [72, 122, 43],
  钟楼: clockDeck,
  海灯: lightDeck,
  花市: [-133, 31, 141],
  帆匠铺: [-95, 11, 215],
  码头: pontoon,
})) {
  const { steps, error } = grid.walk(start, world(goal))
  assert.equal(error, undefined, place)
  walks[place] = steps
}
console.log({ blocks, origin, size, houses: houses.length, levels, walks })
