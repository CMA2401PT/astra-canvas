import assert from "node:assert/strict"
import test from "node:test"
import { loadDocument } from "../src/workspace/load.ts"
import { connectedVolume } from "./connected-volume.ts"
import loft, { loftPlan } from "../buildings/shared/architecture/chinese/akane-loft/scene.ts"
import scope, { scopePlan } from "../buildings/shared/props/decor/meridian-scope/scene.ts"
import orbit, { orbitPlan } from "../buildings/shared/props/decor/meridian-orbit/scene.ts"
import beacon, { beaconPlan } from "../buildings/shared/props/lighting/haru-beacon/scene.ts"

test("茜楼固定梯井，逐层检查三格门洞不被下层檐瓦封住", () => {
  for (const [seed, width, depth, floors] of [
    [62, 17, 15, 6],
    [17, 13, 13, 9],
    [193, 27, 23, 3],
    [0, 15, 15, 1],
  ]) {
    const params = { ...loft.params, width, depth, floors }
    const { a, b, levels } = loftPlan(seed, params)
    const at = connectedVolume({ ...loft, seed, params })
    for (let y = 1; y <= 7 * (floors - 1); y++) {
      assert.equal(at(2, y, -2), "ladder")
      assert.equal(at(2, y, -3), "log")
    }
    for (const { x, y, balcony } of levels) {
      for (let along = -1; along <= 3; along++)
        for (let across = -1; across <= 1; across++) {
          const X = x + (balcony ? balcony * (a + along) : across),
            Z = balcony ? across : b + along
          assert(at(X, y, Z))
          for (let h = 1; h <= 3; h++) assert(!at(X, y + h, Z), [X, y + h, Z].join())
        }
    }
  }
})

test("斜镜筒两端都有镜片，耳轴与台座相连", () => {
  for (const [length, radius, angle] of [
    [17, 3, 12],
    [23, 4, 24],
    [35, 7, 42],
    [59, 14, 72],
  ]) {
    const params = { ...scope.params, length, radius, angle }
    const p = scopePlan(params)
    let objective = 0,
      eyepiece = 0
    const at = connectedVolume({ ...scope, params }, (name, x, y, z) => {
      if (name === "lens") objective++
      if (name === "frost" && z < 0) eyepiece++
      assert(z >= p.north && z <= p.south && y < p.height && Math.abs(x) <= p.base)
    })
    assert(eyepiece && objective)
    for (const side of [-1, 1]) assert.equal(at(side * p.base, p.pivot, 0), "gold")
  }
})

test("子午圈与斜黄道托住星体和垂珠，星列能随倾角换位", () => {
  for (const [radius, tilt, stars] of [
    [7, 12, 3],
    [8, 45, 5],
    [12, 34, 5],
    [20, 50, 7],
  ]) {
    const params = { ...orbit.params, radius, tilt, stars }
    const { center, planets, height } = orbitPlan(params)
    const at = connectedVolume({ ...orbit, params })
    assert.equal(planets.length, stars)
    assert.equal(at(0, center, 0), "gold")
    assert.equal(at(0, height - 1, 0), "sun")
    for (const { x, y, z, size, drop } of planets) {
      assert(at(x, y, z))
      if (drop) assert.equal(at(x, y - size - drop, z), "pearl")
    }
  }
})

test("四隅檐灯从挑檐收至刹顶，四角对称", () => {
  for (const [width, height, tone] of [
    [9, 5, 0],
    [11, 8, 0],
    [19, 24, 1],
  ]) {
    const params = { width, height, tone },
      p = beaconPlan(params)
    const at = connectedVolume({ ...beacon, params })
    assert.equal(at(0, 1, 0), tone ? "moon" : "sun")
    assert.equal(at(0, p.height - 1, 0), "pin")
    for (const x of [-p.r, p.r]) for (const z of [-p.r, p.r]) assert.equal(at(x, p.eave + 4, z), "pin")
  }
})

test("昼星馆前阶接到圆厅，行经柱廊和门洞的路面连续", async () => {
  const { project } = await loadDocument("@/projects/asterion")
  const at = connectedVolume(project)
  for (let z = 10; z <= 47; z++)
    for (let x = -2; x <= 2; x++) {
      const y = z <= 39 ? 3 : Math.floor((47 - z) / 2)
      assert(at(x, y, z))
      for (let h = 1; h <= 4; h++) assert(!at(x, y + h, z), [x, y + h, z].join())
    }
  for (const side of [-1, 1]) assert.equal(at(side * 34, 4, 6), "stone")
})
