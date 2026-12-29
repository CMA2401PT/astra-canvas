import { test } from "node:test"
import assert from "node:assert/strict"
import { fileURLToPath } from "node:url"
import { ROOT, composeProject, rasterize } from "astra-canvas"
import { loadDocument } from "../src/workspace/load.ts"
import { zones } from "../buildings/projects/worlds/atlas/zones.ts"
import { isLand } from "../buildings/projects/worlds/atlas/terrain/coast.ts"
import { length, onRoad, southern } from "../buildings/projects/worlds/atlas/plan.ts"
import bridge from "../buildings/projects/worlds/atlas/bridge/scene.ts"
import precinct from "../buildings/projects/worlds/atlas/precinct/scene.ts"

test("星海图志完整装配，按同一坐标系定位大陆、海岛和 OBJ 地标", async () => {
  const project = await loadDocument(fileURLToPath(new URL("../buildings/projects/worlds/atlas", import.meta.url)), {
    defaults: true,
  })
  assert.deepEqual(project.warnings, [])
  assert.equal(project.bounds.size[0], 1280)
  assert.equal(project.bounds.size[2], 1160)
  const plan = project.project.scene.cameras.find((c) => c.id === "map")
  assert.equal(plan?.ortho, 1160)
  assert.equal(plan?.fitAspect, 1280 / 1160)
  for (const { id } of zones) assert.ok(project.instances.has(id), id)
  for (const [id, x, z] of [
    ["stadium", 366, 480],
    ["theatre", 881, 308],
    ["islands/tower", 188, 851],
    ["islands/aquarium", 844, 685],
    ["islands/retreat/beacon", 813, 1019],
  ] as const) {
    const box = project.boxes.get(id)
    assert.ok(box, id)
    assert.ok(box.min[0] < x && box.max[0] > x && box.min[2] < z && box.max[2] > z, id)
  }
  assert.equal(project.instances.get("islands/garden")?.params.ground, 0)
  assert.ok(project.sources.some((file) => file.endsWith("beacon.obj")))
})

test("各城片区响应密度参数，逐栋检查选址与路权", () => {
  for (const [
    zone,
    {
      origin: [x, z],
      name,
    },
  ] of zones.entries()) {
    const controls = { zone, density: 1 }
    const { instances, boxes } = composeProject(precinct, { changes: { [ROOT]: { controls } } })
    const missing = composeProject(precinct, { changes: { [ROOT]: { controls: { zone, density: 0 } } } })
    assert.equal(missing.instances.size, 1, name)
    let count = 0
    for (const [id, { params }] of instances) {
      if (params.floors === undefined) continue
      count++
      const {
        center: [cx, , cz],
      } = boxes.get(id)!
      assert.ok(isLand(x + cx, z + cz), name + " / " + id)
      assert.equal(onRoad(x + cx, z + cz, 1), false, name + " / " + id)
    }
    assert.ok(count > 0, name)
  }
})

test("跨海桥可独立生成，在实际旋转角下悬索均命中格子", () => {
  const [[x, z], [u, v]] = southern.points
  const result = rasterize(bridge, {
    changes: {
      [ROOT]: {
        controls: { span: length(southern) },
        transform: { translate: [x, 0, z], rotate: (Math.atan2(u - x, v - z) * 180) / Math.PI },
      },
    },
  })
  assert.deepEqual(result.warnings, [])
  assert.ok(result.sources.some((id) => id.startsWith("cord-")))
})
