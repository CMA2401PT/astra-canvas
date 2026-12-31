// node buildings/projects/worlds/voyage/reprise/verify.mjs
// 直接对体素做净空、半砖和日轮可见率检查。也可由总图验证程序传入同形的 Voxels。
import { strict as assert } from "node:assert"
import { rasterize } from "astra-canvas"
import room, { repriseCameras, repriseRadius, repriseStops, repriseSun } from "./scene.ts"
import { height, locate, station } from "./plan.ts"

const [sx, sy, sz] = repriseSun

function indexVoxels({ cells, materials }, offset) {
  const [ox, oy, oz] = offset
  const w = 256, d = 232, h = 160
  const index = new Uint8Array(w * d * h)
  const address = (x, y, z) => x + 48 + w * (z + 188 + (y + 12) * d)
  const kinds = materials.map(m => /::(?:half|halfEdge)$/.test(m) ? 1 : 2)
  for (let i = 0; i < cells.length; i += 5) {
    const x = cells[i] - ox, y = cells[i + 1] - oy, z = cells[i + 2] - oz
    if (x < -48 || x >= w - 48 || y < -12 || y >= h - 12 || z < -188 || z >= d - 188) continue
    const sun = Math.hypot(x + 0.5 - sx, y + 0.5 - sy, z + 0.5 - sz) < repriseRadius + 0.9
    index[address(x, y, z)] = sun ? 3 : kinds[cells[i + 3]]
  }
  return (x, y, z) => index[address(x, y, z)]
}

// 只允许沿廊内 5 格宽走廊和西桥通行。逐站在四邻域寻路，跨高不超过半格。
// 人物在格心，宽 0.6、高 1.8。跨过两格交界的瞬间，两侧都要有净空。
function walk(get) {
  const step = (x, z) => {
    const { s, d } = locate(x + 0.5, z + 0.5)
    const inArc = Math.abs(d) < 2.56
    if (!inArc && !(x >= -39 && x <= -25 && Math.abs(z) <= 2)) return null
    const y = inArc ? height(s) : 1
    const floor = Math.ceil(y) - 1
    if (get(x, floor, z) !== 2 * (y - floor)) return null
    for (let j = floor + 1; j < y + 1.8; j++) if (get(x, j, z)) return null
    return [x, y, z]
  }
  const via = s => {
    const [x, , z] = station(s, 0, 0)
    return step(Math.floor(x), Math.floor(z))
  }
  const { entry, before, line, dawn } = repriseStops
  const points = [entry, via(125), via(143), via(165), before, line, dawn, via(48), via(69), via(93), via(112), via(125), entry]
  const addr = ([x, , z]) => x + 100 * z
  for (const p of points) {
    assert.ok(p, "廊内有路线节点被遮挡")
    assert.deepEqual(step(p[0], p[2]), p)
  }
  let steps = 0
  for (let i = 1; i < points.length; ++i) {
    const queue = [[points[i - 1], 0]], seen = new Set([addr(points[i - 1])])
    let n = 0
    for (; n < queue.length; ++n) {
      const [[x, y, z], count] = queue[n]
      if (addr([x, y, z]) === addr(points[i])) break
      for (const [dx, dz] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
        const next = step(x + dx, z + dz)
        if (!next || Math.abs(next[1] - y) > 0.5 || seen.has(addr(next))) continue
        const high = Math.max(y, next[1])
        if (get(x, Math.ceil(high + 1.8) - 1, z) || get(next[0], Math.ceil(high + 1.8) - 1, next[2])) continue
        queue.push([next, count + 1])
        seen.add(addr(next))
      }
    }
    assert.ok(n < queue.length && queue[n][1] < 58, "台阶断行 " + points[i - 1] + " → " + points[i])
    steps += queue[n][1]
  }
  return { stops: points.length, steps }
}

const cross = ([x, y, z], [a, b, c]) => [y*c-z*b, z*a-x*c, x*b-y*a]
const norm = v => v.map(q => q / Math.hypot(...v))

// 太阳正交视框中等距取样。DDA 逐格推进，云堤和其后的建筑都能拦住光线。
// 每条视线继续追到日球背面，分母只算确实穿过实心日轮的像素。
function visibility(get, eye) {
  const toSun = repriseSun.map((s, i) => s - eye[i])
  const forward = norm(toSun)
  const right = norm(cross(forward, [0, 1, 0]))
  const up = cross(right, forward)
  const span = Math.hypot(...toSun), r = repriseRadius + 1
  const tangent = r / Math.sqrt(span ** 2 - r ** 2)
  const N = 75
  let total = 0, visible = 0
  for (let i = -N; i <= N; ++i) for (let j = -N; j <= N; ++j) {
    if (i * i + j * j > N * N) continue
    const [a, b, c] = forward.map((v, k) => v + tangent * (right[k]*i + up[k]*j) / N)
    // 太阳固定在东、上、北。以每轴下一道体素界面的到达时刻推进。
    let x = Math.floor(eye[0]), y = Math.floor(eye[1]), z = Math.floor(eye[2])
    let tx = (x + 1 - eye[0]) / a, ty = (y + 1 - eye[1]) / b, tz = (z - eye[2]) / c
    let blocked = false, t = 0
    while (t < span + r && x < 208 && y < 148 && z >= -188) {
      const block = get(x, y, z)
      if (block === 3) {
        total++
        if (!blocked) visible++
        break
      }
      if (block === 2 || (block === 1 && eye[1] + t * b < y + 0.5)) blocked = true
      t = Math.min(tx, ty, tz)
      if (tx <= t + 1e-8) { x++; tx += 1/a }
      if (ty <= t + 1e-8) { y++; ty += 1/b }
      if (tz <= t + 1e-8) { z--; tz -= 1/c }
    }
  }
  assert.ok(total > 14500, "日球缺失或大小变化")
  return { total, visible, percent: Math.round(10000 * visible / total) / 100 }
}

export function verifyReprise(voxels, offset = [0, 0, 0]) {
  const get = indexVoxels(voxels, offset)
  const path = walk(get)
  const views = Object.fromEntries(repriseCameras().slice(1, 4).map(c => [c.id, visibility(get, c.eye)]))
  assert.equal(views["reprise-before"].visible, 0)
  assert.ok(views["reprise-line"].percent > 0.3 && views["reprise-line"].percent < 10)
  assert.ok(views["reprise-dawn"].percent >= 99.95)
  return { path, views }
}

if (import.meta.main) {
  const voxels = rasterize(room)
  assert.deepEqual(voxels.warnings, [])
  console.log(JSON.stringify(verifyReprise(voxels), null, 2))
}
