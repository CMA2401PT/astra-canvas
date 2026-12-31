// 在 astra-canvas/ 执行 node buildings/projects/worlds/voyage/shell/check.mjs
import assert from "node:assert/strict"
import { defineBuilding, rasterize } from "astra-canvas"
import { shore } from "../sites.ts"
import shell, { skyAtlas, shellSeed } from "./scene.ts"
import { pair, starCount } from "./stars.ts"

function read(seed, controls = {}) {
  const vox = rasterize(shell, { changes: { $root: { seed, controls } } })
  assert.deepEqual(vox.warnings, [])
  const occupied = new Map()
  const min = [Infinity, Infinity, Infinity], max = min.map(n => -n)
  for (let i = 0; i < vox.cells.length; i += 5) {
    const [x, y, z, , source] = vox.cells.subarray(i, i + 5)
    occupied.set([x, y, z].join(), vox.sources[source])
    for (let a = 0; a < 3; a++) {
      min[a] = Math.min(min[a], vox.cells[i + a])
      max[a] = Math.max(max[a], vox.cells[i + a])
    }
  }
  const atlas = skyAtlas(controls.skySeed || seed)
  assert.equal(atlas.length, starCount)
  for (const star of atlas) assert.equal(occupied.get(star.cell.join()), "idle-s-" + star.number)
  return { occupied, min, max, atlas }
}
const { occupied, min, max, atlas } = read(shellSeed)
assert.deepEqual(min, [-48, 0, -41])
assert.deepEqual(max, [45, 87, 41])
const has = (x, y, z) => occupied.has([x, y, z].join())
const stand = (x, y, z) => has(x, y - 1, z) && !has(x, y, z) && !has(x, y + 1, z)
for (let z = 7; z <= 13; z++) assert.ok(stand(45, 7, z))
for (let x = 23; x <= 45; x++) assert.ok(stand(x, 7, 10))

// 逐格寻找人高两格、连续朝向或转弯、每次最多跨一级的路线。上下阶另查高的一侧。
const queue = [[45, 7, 10]], distance = new Map([[queue[0].join(), 0]])
for (const [x, y, z] of queue) {
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    for (const dh of [0, 1, -1]) {
      const next = [x + dx, y + dh, z + dz]
      if (distance.has(next.join()) || !stand(...next)) continue
      if ((dh > 0 && has(x, y + 2, z)) || (dh < 0 && has(x + dx, y + 2, z + dz))) continue
      distance.set(next.join(), distance.get([x, y, z].join()) + 1)
      queue.push(next)
    }
  }
}
const stops = [[29, 7, 10], [-3, 7, -1], [-1, 7, -1], [22, 7, 9], [22, 32, -19], [10, 32, 8]]
for (const p of stops) assert.ok(distance.has(p.join()), "不可达 " + p)

// 沿格面求交，玻璃边框也视为遮挡。左眼至 99 号全部八个角的射线在 Y=12.2 处都穿过 4 号。
const pos = n => atlas.find(star => star.number === n).cell
const [left, right] = pair
assert.ok(Math.abs(Math.hypot(...left.map((n, i) => n - right[i])) - 1.08) < 1e-9)
const solids = Array.from(occupied, ([key, source]) => ({ cell: key.split(",").map(Number), source }))
function foremost(eye, goal) {
  let nearest = Infinity, id
  for (const { source, cell } of solids) {
    let start = 0, end = 1
    for (let i = 0; i < 3; i++) {
      const delta = goal[i] - eye[i]
      if (Math.abs(delta) < 1e-9) {
        if (eye[i] < cell[i] || eye[i] > cell[i] + 1) end = -1
        continue
      }
      const low = (cell[i] - eye[i]) / delta, high = (cell[i] + 1 - eye[i]) / delta
      start = Math.max(start, Math.min(low, high))
      end = Math.min(end, Math.max(low, high))
    }
    if (start <= end && start < nearest) { nearest = start; id = source }
  }
  return id
}
for (let k = 0; k < 8; k++) {
  const corner = pos(99).map((v, i) => v + ((k >> i) & 1))
  const t = (12.2 - left[1]) / (corner[1] - left[1])
  const projected = corner.map((v, i) => left[i] + (v - left[i]) * t)
  assert.deepEqual(projected.map(Math.floor), pos(4))
}
assert.equal(foremost(right, [5.84, 20.21, -9.72]), "idle-s-99")
const warm = pos(67).map(n => n + 0.5)
assert.equal(foremost(left, warm), "idle-s-67")
assert.equal(foremost(right, warm), "idle-s-4")
const alternate = read(317, { star: 99 })
assert.notDeepEqual(alternate.atlas, atlas)
assert.deepEqual(read(shellSeed, { skySeed: 317 }).atlas, alternate.atlas)

// 总图里第一扇斜窗的中梃曾落在格缝里。按实际坐标重采样，逐层检查。
const placed = rasterize(defineBuilding({
  name: "东港试拼", namespace: "voyage-shell-check",
  build: ({ place }) => [place("shell", shell, { seed: shellSeed, transform: { translate: shore } })],
}))
assert.deepEqual(placed.warnings, [])
const mullion = placed.sources.indexOf("shell/porcelain-harbor-wall-1-bar-0")
const levels = new Set()
for (let i = 0; i < placed.cells.length; i += 5) {
  if (placed.cells[i + 4] === mullion) levels.add(placed.cells[i + 1] - shore[1])
}
assert.deepEqual(levels, new Set([9, 10, 11, 12, 13, 14]))
console.log({ min, max, blocks: occupied.size, stars: atlas.length, steps: stops.map(p => distance.get(p.join())) })
