import assert from "node:assert/strict"
import { test } from "node:test"
import { rasterize } from "astra-canvas"
import ensemble, { ensemblePlan } from "../buildings/shared/architecture/chinese/jin-ensemble/scene.ts"
import { gatePlan } from "../buildings/shared/architecture/chinese/jin-ensemble/gate.ts"
import { palacePlan } from "../buildings/shared/architecture/chinese/jin-palace/scene.ts"

type Point = { x: number; z: number }

function traverse(form: number, gap: number, mirror: number, bays = 7) {
  const params = { ...ensemble.params, form, gap, mirror, bays }
  const seed = 23
  const { halls } = ensemblePlan(seed, params)
  const { cells, materials, warnings } = rasterize({ ...ensemble, params, seed })
  assert.deepEqual(warnings, [])
  const floor = form === 1 ? palacePlan(halls[0].seed, halls[0].params).floorY[1] : 0
  const occupied = new Map<string, string>()
  for (let i = 0; i < cells.length; i += 5) {
    const y = cells[i + 1]
    if (y <= floor + 2) occupied.set([cells[i], y, cells[i + 2]].join(), materials[cells[i + 3]])
  }
  // 按格心行走，走到拐点再转向。人在轴线上迈步时只跨相邻两格，逐格检查脚下实地和两格身高。
  // 连同左右各两条平行路线一起走，避免只剩一格能过人。
  function walk(y: number, lanes: number, ...path: Point[]) {
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1],
        b = path[i]
      const dx = Math.sign(b.x - a.x),
        dz = Math.sign(b.z - a.z)
      assert.equal(Math.abs(dx) + Math.abs(dz), 1)
      const steps = Math.abs(b.x - a.x) + Math.abs(b.z - a.z)
      for (let t = 0; t <= steps; t++)
        for (let lane = -lanes; lane <= lanes; lane++) {
          const x = a.x + dx * t + dz * lane,
            z = a.z + dz * t - dx * lane
          for (let dy = 0; dy <= 2; dy++) {
            const key = [x, y + dy, z].join()
            const material = occupied.get(key)
            assert.equal(
              !!material,
              !dy,
              `form=${form},gap=${gap},mirror=${mirror} · ${key} · ${material ?? "无地面"}`,
            )
          }
        }
    }
  }
  if (form === 0) {
    const [pivot, throne, rear] = halls
    const x = Math.round((pivot.x + throne.x) / 2)
    walk(0, 2, throne, { x, z: throne.z }, { x, z: pivot.z }, pivot, rear)
  } else if (form === 1) {
    const [north, south] = halls
    for (const { x, z } of halls) {
      // 从每座塔的外门走到梯脚，登梯到二楼，再回到正中的桥轴。
      const foot = { x: x + 3, z: z + 2 },
        turn = { x, z: z + 2 }
      walk(0, 0, { x, z: z + Math.sign(z) * 28 }, turn, foot)
      for (let y = 1; y <= floor + 1; y++) {
        const key = [x + 3, y, z + 3].join()
        assert(occupied.get(key)?.endsWith("::ladder"), "梯级断开 " + key)
        assert(occupied.has([x + 3, y, z + 4].join()), "梯柱断开 " + key)
      }
      walk(floor, 0, foot, turn, { x, z })
    }
    for (const y of [0, floor]) walk(y, 2, north, { x: north.x, z: 0 }, { x: south.x, z: 0 }, south)
  } else {
    const { span, run } = gatePlan(bays)
    const edge = run * 2 - 5
    for (const x of [-span, 0, span]) walk(0, 2, { x, z: -edge }, { x, z: edge })
  }
}

for (const [form, label] of [
  "正殿经折角和前殿走到后殿",
  "双塔首层与二层经转折台走过错轴廊桥",
  "三券城门各自南北贯通",
].entries()) {
  test(label + "，拉开间距和镜像后仍能步行", () => {
    for (const gap of [0, 15]) for (const mirror of [0, 1]) traverse(form, gap, mirror)
  })
}
test("城门延展至五、九、十一开间时三券仍通行", () => {
  for (const bays of [5, 9, 11]) traverse(2, 0, 0, bays)
})
