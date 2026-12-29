import assert from "node:assert/strict"
import { test } from "node:test"
import { rasterize } from "astra-canvas"
import { loadDocument } from "../src/workspace/load.ts"
import { courtPlan } from "../buildings/shared/architecture/chinese/jin-court/scene.ts"
import { housePlan } from "../buildings/shared/architecture/chinese/jin-house/plan.ts"
import { gatePlan } from "../buildings/shared/architecture/chinese/jin-ensemble/gate.ts"

test("合院按实际檐宽安置厢房和铺面，转向后不与相邻屋面重叠", () => {
  for (const width of [79, 95, 153])
    for (const depth of [61, 77, 115]) {
      for (const market of [0, 1])
        for (const seed of [3, 23, 84, 125]) {
          const { a, b, lots } = courtPlan(seed, { width, depth, market })
          assert.equal(lots.length, market ? 5 : 3)
          const spans = lots.map(({ id, x, z, rotate, seed, params }) => {
            const { width: w, depth: d } = housePlan(seed, params)
            const rx = ((rotate ? d : w) - 1) / 2
            const rz = ((rotate ? w : d) - 1) / 2
            assert(Math.abs(x) + rx <= a && Math.abs(z) + rz <= b, id)
            return { x, z, rx, rz, id }
          })
          for (const [i, m] of spans.entries())
            for (const n of spans.slice(i + 1)) {
              assert(
                Math.abs(m.x - n.x) > m.rx + n.rx || Math.abs(m.z - n.z) > m.rz + n.rz,
                m.id + "/" + n.id,
              )
            }
        }
    }
})

test("城门展宽时相邻市集收进屋檐，临水树干让出翼角", async () => {
  for (const gateBays of [5, 7, 9, 11])
    for (const mirror of [0, 1]) {
      const { index, instances } = await loadDocument("@/projects/towns/jinzhou", { params: { gateBays, mirror } })
      const { half } = gatePlan(gateBays)
      for (const id of ["kiln", "east-bazaar", "silk-1-5", "silk--1-5", "lane-1-1", "lane--1-1"]) {
        const x = index.get(id)!.part.transform!.translate![0]
        const radius =
          id === "kiln" || id === "east-bazaar" ? Math.floor(instances.get(id)!.params.width / 2) : 0
        assert(Math.abs(x) - radius >= half + 5, `${gateBays} / ${id}`)
      }
    }
})

test("云津阙独立生成，南市经桥、城门、台阶和折殿到后殿连续五格宽", async () => {
  for (const params of [
    { gap: 0, mirror: 0, gateBays: 5, peak: 3 },
    { gap: 12, mirror: 1, gateBays: 11, peak: 4 },
  ]) {
    const doc = await loadDocument("@/projects/towns/jinzhou", { params })
    assert(!doc.sources.some((s) => s.endsWith(".schem")))
    const { cells, warnings } = rasterize(doc.project)
    assert.deepEqual(warnings, [])
    const north = -125 - params.gap,
      south = 190
    const route = new Uint8Array(5 * (south - north + 1))
    for (let i = 0; i < cells.length; i += 5) {
      const x = cells[i],
        y = cells[i + 1],
        z = cells[i + 2]
      if (Math.abs(x) > 2 || z < north || z > south) continue
      const bridge = Math.max(0, 6 - Math.floor(Math.abs(z - 118) / 4))
      const h = z <= 0 ? 17 : Math.max(bridge, 17 - z)
      // 位 0 是地面，位 1 至 3 是净空。即使装饰覆盖了道路，也要按最终体素判断。
      if (y >= h && y <= h + 3) route[(z - north) * 5 + x + 2] |= 1 << (y - h)
    }
    for (const [i, mask] of route.entries()) {
      assert.equal(mask, 1, `gap=${params.gap} x=${(i % 5) - 2} z=${north + Math.floor(i / 5)}`)
    }
  }
})
