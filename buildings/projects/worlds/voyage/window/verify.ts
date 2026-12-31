import assert from "node:assert/strict"
import { rasterize, type Point } from "astra-canvas"
import room, { blueStar, chimeCell, homeSun, windowDoor, windowEyes, windowFeet } from "./scene.ts"

const { cells, materials, sources, warnings } = rasterize(room, { changes: { $root: { controls: { showSun: 0 } } } })
assert.deepEqual(warnings, [])
const at = new Map<string, { source: string; key: string }>()
const star: Point[] = []
for (let i = 0; i < cells.length; i += 5) {
  const [x, y, z, mat, src] = cells.subarray(i, i + 5)
  at.set([x, y, z].join(), { source: sources[src], key: materials[mat] })
  if (sources[src].startsWith("star-")) star.push([x, y, z])
}

// 只用光栅化后真实占用的格子验证。射线被所有穿过的整数平面分段，不跨过薄片。
function first(a: Point, b: Point) {
  const cuts = [0, 1]
  for (let axis = 0; axis < 3; axis++) {
    const u = a[axis], v = b[axis]
    for (let k = Math.floor(Math.min(u, v)) + 1; k < Math.max(u, v); k++) cuts.push((k - u) / (v - u))
  }
  cuts.sort((u, v) => u - v)
  for (let i = 1; i < cuts.length; i++) {
    if (cuts[i] - cuts[i - 1] < 1e-10) continue
    const t = (cuts[i] + cuts[i - 1]) / 2
    const cell = a.map((v, j) => Math.floor(v + t * (b[j] - v))).join()
    const hit = at.get(cell)
    if (hit) return { cell, ...hit }
  }
}

const [left, right] = windowEyes
const separation = Math.hypot(...left.map((q, i) => q - right[i]))
assert(Math.abs(separation - 1.08) < 1e-10)
const glint = [first(left, blueStar), first(right, blueStar)]
assert.equal(glint[0]?.cell, chimeCell.join())
assert.equal(glint[0]?.source, "chime-leaf")
assert.equal(glint[1]?.source, "star-heart")
assert.equal(star.length, 7)
for (const [x, y, z] of star) {
  // 边缘也不能从左边漏光。从右边看必须看见各格的迎光面。
  for (const v of [0.001, 0.5, 0.999]) for (const w of [0.001, 0.5, 0.999]) {
    const sample: Point = [x + 0.001, y + v, z + w]
    assert(first(left, sample)?.source.startsWith("chime-"), "左边漏光 " + sample)
    assert(first(right, sample)?.source.startsWith("star-"), "右边挡星 " + sample)
  }
}
for (const eye of windowEyes) assert.equal(first(eye, homeSun), undefined, "日心被遮挡")
for (const [target, , side] of windowFeet) {
  let y = windowDoor[1]
  for (let x = windowDoor[0]; x <= Math.floor(target); x++) {
    const occupied = (h: number) => at.has([x, h, Math.floor(side)].join())
    const level: number | undefined = [y, y + 1, y - 1].find(h => occupied(h - 1) && !occupied(h) && !occupied(h + 1) && !occupied(h + 2))
    assert(level !== undefined, "登船路线在 x=" + x + " 中断")
    y = level
  }
  assert.equal(y, windowFeet[0][1])
}
console.log({ blocks: at.size, separation, starCells: star.length, glint, passage: "clear" })
