import assert from "node:assert/strict"
import test from "node:test"
import { loadDocument } from "../src/workspace/load.ts"
import { composeProject } from "astra-canvas"
import { connectedVolume } from "./connected-volume.ts"
import wings, { wingPlan } from "../buildings/shared/parts/special/seraph-wings/scene.ts"
import gate, { archPlan } from "../buildings/shared/architecture/classical/seraph-arch/scene.ts"
import sword, { bladePlan } from "../buildings/shared/props/decor/seraph-blade/scene.ts"
import pavilion, { wayhousePlan } from "../buildings/shared/architecture/folk/pyre-wayhouse/scene.ts"
import tree, { canopyPlan } from "../buildings/shared/props/lighting/pyre-canopy/scene.ts"

test("收拢、扇展、上扬的羽尖都接回同一翼根，单翼保留中心榫", () => {
  for (const [reach, fold, sweep, side] of [
    [24, 0, -35, 0],
    [35, 1, -12, -1],
    [50, 2, 0, 1],
    [80, 0, 12, 0],
  ]) {
    const params = { reach, fold, sweep, side }
    assert(Math.abs(wingPlan(params).sweep) <= reach * 0.42)
    const { project, warnings } = composeProject({ ...wings, params: { ...wings.params, ...params } })
    assert.equal(warnings.length, Number(wingPlan(params).sweep !== sweep))
    const at = connectedVolume(project)
    assert(at(0, 0, 0))
    if (side) assert(!at(-7 * side, 3, 0))
  }
})
test("仪剑握心固定，刃尖跟随偏角和剑长移动", () => {
  for (const [length, lean, yaw] of [
    [22, 24, 38],
    [84, 114, -38],
    [115, 0, 90],
    [62, 180, 0],
  ]) {
    const params = { length, lean, yaw }
    const { project, warnings } = composeProject({ ...sword, params: { ...sword.params, ...params } })
    assert.equal(warnings.length, Number(bladePlan(params).r * 2 + 1 !== sword.params!.width))
    const at = connectedVolume(project)
    const [x, y, z] = bladePlan(params).tip
    assert(at(0, 0, 0))
    assert([0, 1, -1].some((d) => at(x, y + d, z) || at(x + d, y, z) || at(x, y, z + d)))
  }
})
test("翼门柱底与地砖齐平，镶上玻璃后才封门", () => {
  for (const [width, height, glass, fold] of [
    [11, 16, 0, 2],
    [19, 27, 0, 2],
    [25, 35, 1, 1],
  ]) {
    const params = { width, height, glass, fold }
    const { r } = archPlan(params)
    const at = connectedVolume({ ...gate, params: { ...gate.params, ...params } })
    assert.equal(!!at(0, 3, 0), !!glass)
    for (let x = 1 - r; x < r; x++)
      for (let z = -8; z <= 8; z++) {
        assert(at(x, 0, z))
        if (!glass) for (let y = 1; y <= height; y++) assert(!at(x, y, z), [x, y, z].join())
      }
  }
})
test("四种雕刻的肩背各自定位，执剑像的两柄剑与手掌相接", async () => {
  for (const pose of [0, 1, 2, 3]) {
    const { project } = await loadDocument("@/shared/landmarks/fantasy/seraph-vigil", {
      params: { pose, reach: 58, fold: pose % 3, rise: 4 },
    })
    const at = connectedVolume(project)
    assert(at(0, 0, 0))
    if (pose === 3) for (const side of [-1, 1]) assert.equal(at(side * 29, 74, 1), "gilt")
  }
})
test("银脊桥亭逐间延伸，共柱，桥面连续", () => {
  for (const [bays, span, height] of [
    [1, 8, 12],
    [2, 12, 18],
    [5, 20, 30],
  ]) {
    const params = { bays, span, height }
    const { a, b } = wayhousePlan(params)
    const at = connectedVolume({ ...pavilion, params: { ...pavilion.params, ...params } })
    for (let z = -b - 2; z <= b + 2; z++)
      for (let x = 2 - a; x <= a - 2; x++) {
        assert(at(x, 0, z))
        for (let y = 1; y <= 4; y++) assert(!at(x, y, z))
      }
    for (let z = -b; z <= b; z += 16) assert(at(a, 4, z))
  }
})
test("灯树的花冠和垂索均与灯柱连接", () => {
  for (const [height, spread, crowns, seed] of [
    [16, 6, 2, 31],
    [33, 12, 5, 10],
    [64, 20, 9, 1],
  ]) {
    const params = { height, spread, crowns }
    const { crown } = canopyPlan(seed, params)
    const at = connectedVolume({ ...tree, seed, params: { ...tree.params, ...params } })
    for (const p of crown) assert(at(p.x, p.y - p.drop, p.z))
  }
})
