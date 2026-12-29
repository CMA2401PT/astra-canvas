import assert from "node:assert/strict"
import test from "node:test"
import { rasterize } from "astra-canvas"
import { loadDocument } from "../src/workspace/load.ts"
import { connectedVolume } from "./connected-volume.ts"
import head, { mouthPlan } from "../buildings/shared/parts/special/wyrm-mouth/scene.ts"
import sky, { flightPlan } from "../buildings/shared/landmarks/fantasy/wyrm-orbit/scene.ts"
import spline, { splinePlan, archSpine, defineSplineWyrm } from "../buildings/shared/landmarks/fantasy/wyrm-spline/scene.ts"
import tree, { grovePlan } from "../buildings/shared/landmarks/fantasy/wyrm-grove/scene.ts"
import vault, { vaultPlan } from "../buildings/shared/landmarks/fantasy/deep-vault/scene.ts"

test("龙首移除明珠后下颌仍相连，两侧角与长须各有安装点", () => {
  for (const radius of [7, 12, 21])
    for (const pearl of [0, 1]) {
      const params = { ...head.params, radius, pearl, gape: radius + 2 }
      const { r, g } = mouthPlan(params)
      const at = connectedVolume({ ...head, params })
      const z = Math.round(r * 1.5)
      assert.equal(!!at(0, Math.round(-g / 2), z), !!pearl)
      assert(at(0, -g, z))
      assert(at(0, 0, z))
    }
})

test("游龙沿脊线镜像并伸展，金环穿过颈背，木龙托起枝冠", () => {
  for (const flip of [0, 1]) {
    const params = { ...sky.params, radius: 7, stretch: flip ? 150 : 85, flip, lift: flip ? 148 : 70 }
    const { line } = flightPlan(params)
    const at = connectedVolume({ ...sky, params })
    for (const [x, y, z] of line) assert(at(Math.floor(x), Math.floor(y), Math.floor(z)))
    assert.equal(Math.sign(line.at(-1)![0] - line.at(-6)![0]), flip ? -1 : 1)
    const grove = { ...tree.params, radius: 7, branches: flip ? 10 : 3, height: flip ? 70 : 35 }
    const wood = connectedVolume({ ...tree, params: grove })
    assert(wood(0, grovePlan(grove).h, 0))
  }
})

test("兽窟从入口到出口的中央净空与闸门一致", () => {
  for (const [width, depth, gate] of [
    [11, 15, 0],
    [31, 53, 0],
    [25, 19, 1],
  ]) {
    const params = { ...vault.params, width, depth, gate }
    const { clear, front } = vaultPlan(params)
    const at = connectedVolume({ ...vault, params })
    assert.equal(!!at(0, 2, 0), !!gate)
    if (!gate)
      for (let z = 1 - front; z < front; z++)
        for (let y = 1; y <= clear; y++) for (let x = -2; x <= 2; x++) assert(!at(x, y, z), [x, y, z].join())
  }
})

test("自由脊线盘龙可沿螺旋与任意曲线连续生成并自动对准龙首", () => {
  for (const clockwise of [0, 1]) {
    const params = { ...spline.params, radius: 7, turns: 18, height: 100, baseRadius: 36, topRadius: 24, clockwise }
    const { line } = splinePlan(params)
    const { cells, warnings } = rasterize({ ...spline, params })
    assert.deepEqual(warnings, [])
    const occupied = new Set<string>()
    for (let i = 0; i < cells.length; i += 5) occupied.add(`${cells[i]},${cells[i + 1]},${cells[i + 2]}`)
    for (const [x, y, z] of line) {
      assert(occupied.has(`${Math.floor(x)},${Math.floor(y)},${Math.floor(z)}`), `missing spine voxel at ${x},${y},${z}`)
    }
    const [nx, ny, nz] = line[0],
      [bx, by, bz] = line[4]
    const len = Math.hypot(nx - bx, ny - by, nz - bz)
    const probeX = Math.floor(nx + ((nx - bx) / len) * 10)
    const probeY = Math.floor(ny + ((ny - by) / len) * 10)
    const probeZ = Math.floor(nz + ((nz - bz) / len) * 10)
    let headHit = false
    for (let dx = -2; dx <= 2 && !headHit; dx++)
      for (let dy = -2; dy <= 2 && !headHit; dy++)
        for (let dz = -2; dz <= 2 && !headHit; dz++)
          if (occupied.has(`${probeX + dx},${probeY + dy},${probeZ + dz}`)) headHit = true
    assert(headHit, "龙首未按颈部切线方向朝前生成")
  }
  const arch = defineSplineWyrm("测试游空龙", () =>
    archSpine({ from: [40, 30, 20], to: [-40, 12, -30], arch: 18, sway: 14 }),
  )
  const { cells, warnings } = rasterize({ ...arch, params: { radius: 7, tone: 1, pearl: 1 } })
  assert.deepEqual(warnings, [])
  assert(cells.length / 5 > 12000)
})

test("暮星观象殿日夜两版可独立构建且无警告", async () => {
  for (const night of [0, 1]) {
    const doc = await loadDocument("@/projects/showcase/celestial-hall", { params: { night, reach: 84 } })
    assert.deepEqual(doc.warnings, [])
    const { cells, warnings } = rasterize(doc.project)
    assert.deepEqual(warnings, [])
    assert(cells.length / 5 > 500000)
  }
})
