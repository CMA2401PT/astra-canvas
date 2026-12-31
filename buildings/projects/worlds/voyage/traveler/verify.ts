import assert from "node:assert/strict"
import { rasterize, type Point } from "astra-canvas"
import traveler, { travelerEye, travelerSight } from "./scene.ts"

const { cells, sources, warnings } = rasterize(traveler)
assert.deepEqual(warnings, [])

const at = new Map<string, string>()
const points: Point[] = []
const feet = new Set<string>()
for (let i = 0; i < cells.length; i += 5) {
  const [x, y, z, , s] = cells.subarray(i, i + 5)
  const p: Point = [x, y, z]
  at.set(p.join(), sources[s])
  points.push(p)
  if (y === 0) {
    assert(x >= -21 && x <= 22 && z >= -12 && z <= 13, "越出台面的脚点 " + p)
    feet.add(sources[s])
  }
}
assert.equal(Math.min(...points.map(p => p[1])), 0)
assert.equal(Math.max(...points.map(p => p[1])), 73)
for (const base of ["coat.l.sole", "coat.r.sole", "rail.post-0.plinth", "rail.post-1.plinth", "rail.post-2.plinth"]) {
  assert(feet.has(base), "悬空 " + base)
}
const hand = points.filter(([x, y, z]) =>
  at.get([x, y, z].join())?.startsWith("gesture.rest.") && at.get([x, y - 1, z].join()) === "rail.cap")
assert(hand.length > 0, "手离开了栏杆")

// 发丝、耳坠、窄边、指尖都要有相邻的支撑。仅共用一条棱或一个顶点不算连接。
const rest = new Set(at.keys())
const queue = [points[0]]
rest.delete(points[0].join())
const steps: Point[] = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]
for (const [x, y, z] of queue) {
  for (const [dx, dy, dz] of steps) {
    const p: Point = [x + dx, y + dy, z + dz]
    if (rest.delete(p.join())) queue.push(p)
  }
}
assert.equal(rest.size, 0, "脱离主体 " + [...rest].slice(0, 8).join(" / "))

// 遮阳手上方不能偷换观察点。只从紧贴右眼睫毛的第一处空气往外看。
const [x, y, z] = travelerEye.map(Math.floor)
assert.equal(at.get([x - 1, y, z].join()), "portrait.r.lash")
assert(!at.has([x, y, z].join()))
function sightline(target: Point) {
  const cuts = [0, 1]
  for (let k = 0; k < 3; ++k) {
    const p = travelerEye[k], q = target[k]
    for (let n = Math.floor(Math.min(p, q)) + 1; n < Math.max(p, q); ++n) cuts.push((n - p) / (q - p))
  }
  cuts.sort((a, b) => a - b)
  for (let i = 1; i < cuts.length; ++i) {
    if (cuts[i] - cuts[i - 1] < 1e-10) continue
    const t = (cuts[i] + cuts[i - 1]) / 2
    const cell = travelerEye.map((a, j) => Math.floor(a + (target[j] - a) * t))
    const hit = at.get(cell.join())
    assert(!hit, "视线被 " + hit + " 遮挡于 " + cell)
  }
}

// 球面切线投到过日心且垂直于视线的平面。用整圆盘检验腕骨与指缝的净空。
const center = travelerSight.target
const [dx, dy, dz] = center.map((v, i) => v - travelerEye[i])
const d = Math.hypot(dx, dy, dz), h = Math.hypot(dx, dz), radius = 26
const r = radius * d / Math.sqrt(d * d - radius * radius)
const right: Point = [-dz / h, 0, dx / h], up: Point = [-dx * dy / (h * d), h / d, -dz * dy / (h * d)]
let rays = 0
for (let i = -10; i <= 10; i++) for (let j = -10; j <= 10; j++) {
  if (i * i + j * j > 100) continue
  const q = (k: number) => center[k] + (right[k] * i + up[k] * j) * r / 10
  sightline([q(0), q(1), q(2)])
  ++rays
}
console.log({ blocks: at.size, connected: queue.length, handOnRail: hand.length, eye: travelerEye, clearRays: rays })
