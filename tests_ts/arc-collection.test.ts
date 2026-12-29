import assert from "node:assert/strict"
import { test } from "node:test"
import { type Building, measure, rasterize } from "astra-canvas"
import { connectedVolume } from "./connected-volume.ts"
import paifang, { paifangPlan } from "../buildings/shared/parts/chinese/arc-paifang/scene.ts"
import bridge, { promenadePlan } from "../buildings/shared/parts/stone-arch/arc-promenade/scene.ts"
import hotel, { hotelPlan } from "../buildings/shared/architecture/classical/arc-mansard/scene.ts"
import crystal, { crystalPlan } from "../buildings/shared/props/lighting/arc-crystal/scene.ts"
import foundry, { foundryPlan } from "../buildings/shared/architecture/classical/arc-foundry/scene.ts"
import halo, { haloPlan } from "../buildings/shared/props/decor/arc-halo/scene.ts"
import belfry, { belfryPlan } from "../buildings/shared/parts/stone-arch/arc-belfry/scene.ts"
import zither, { daisPlan } from "../buildings/shared/architecture/chinese/arc-zither/scene.ts"
import grille, { grillePlan } from "../buildings/shared/parts/stone-arch/arc-grille/scene.ts"

type Options = Record<string, number>
function inspect(model: Building, params: Options, plan?: { width: number; height: number; depth: number }) {
  if (plan) assert.deepEqual(measure(model, { params }).size, [plan.width, plan.height, plan.depth])
  return connectedVolume({ ...model, params: { ...model.params, ...params } }, (mat) =>
    assert(model.palette?.[mat]?.java, mat),
  )
}

test("三门牌楼中轴和两侧小门均能通行，柱脚互不重叠", () => {
  for (const options of [
    {},
    { span: 14, side: 9, height: 16 },
    { span: 34, side: 19, height: 35, tone: 1 },
  ] as Options[]) {
    const p = paifangPlan(options),
      at = inspect(paifang, options, p)
    for (const x of [0, Math.floor((p.a + p.b) / 2), -Math.floor((p.a + p.b) / 2)]) {
      for (let z = -3; z <= 3; z++) {
        assert(at(x, 0, z))
        for (let y = 1; y < p.wing - 2; y++) assert(!at(x, y, z))
      }
    }
    for (const x of [p.a, p.b]) assert.equal(at(x, 1, 0), "stone")
  }
})

test("花桥两端对齐，弯折不跨格，中央三格上方连续留空", () => {
  for (const options of [
    {},
    { length: 25, width: 7, bend: -10, rise: 12 },
    { length: 73, width: 15, bend: 16, rise: 0, tone: 1 },
  ] as Options[]) {
    const { path, l, rise } = promenadePlan(options),
      at = inspect(bridge, options)
    assert.deepEqual([path[0].x, path[0].y, path[0].z], [-l, 0, 0])
    const end = path.at(-1)!
    assert.deepEqual([end.x, end.y, end.z], [l, rise, 0])
    for (let i = 0; i < path.length; i++) {
      const { x, y, z, half } = path[i]
      if (i) {
        const prev = path[i - 1]
        assert(Math.abs(prev.z - z) <= 1)
        assert(Math.abs(2 * (y - prev.y) + half - prev.half) <= 1)
      }
      for (let k = -1; k <= 1; k++) {
        assert(at(x, y, z + k))
        if (half) assert(at(x, y + 1, z + k)?.endsWith("Half"))
        for (let j = 1 + half; j <= 4; j++) assert(!at(x, y + j, z + k))
      }
    }
  }
})

test("旅馆前门和梯井贯通，七格一层，每层过道通往两侧客房", () => {
  for (const options of [
    {},
    { bays: 5, floors: 2, depth: 17 },
    { bays: 11, depth: 37, floors: 8, tone: 1 },
  ] as Options[]) {
    const p = hotelPlan(options),
      at = inspect(hotel, options, p)
    for (let z = 0; z <= p.b + 4; z++) for (let y = 1; y <= 3; y++) assert(!at(0, y, z))
    for (let y = 1; y < p.eave - 1; y++) {
      assert.equal(at(0, y, 2 - p.b), "ladder")
      assert.equal(at(0, y, 1 - p.b), "oak")
    }
    for (let y = 8; y < p.h; y += 7) {
      for (let x = -p.g; x <= p.g; x += 5) {
        assert(at(x, y, 0))
        for (let z = -2; z <= 2; z++) for (let j = 1; j <= 2; j++) assert(!at(x, y + j, z))
      }
      assert.equal(at(0, y + 4, p.b + 2), "blue")
    }
  }
})

test("晶尖的透明支柱落在台座中心，四盏小灯与供台相连", () => {
  for (const options of [
    {},
    { radius: 3, height: 10 },
    { radius: 12, height: 48, tone: 1 },
    { radius: 6, height: 48 },
  ] as Options[]) {
    const p = crystalPlan(options),
      at = inspect(crystal, options, p)
    assert.equal(at(0, 3, 0), "airglass")
    assert(at(0, p.height - 1, 0))
    const a = Math.floor(0.65 * p.r)
    for (const x of [-a, a]) for (const z of [-a, a]) assert.equal(at(x, p.r + 3, z), p.tone ? "moon" : "sun")
  }
})

test("双烟囱沿对角线通到炉顶，开关烟气不堵炉口或通道", () => {
  for (const options of [
    {},
    { bays: 4, height: 10, steam: 0 },
    { bays: 6, height: 21, tone: 1 },
  ] as Options[]) {
    const p = foundryPlan(options),
      at = inspect(foundry, options, p)
    for (const sign of [-1, 1]) {
      const x = sign * Math.max(p.a - 8, 6),
        z = -sign * (p.b - 5),
        y = p.hood + (sign === 1 ? 2 : 0)
      assert.equal(at(x, 2, z), "fire")
      assert.equal(at(x, y, z), p.steam ? "soot" : undefined)
      assert.equal(at(x + 3, y, z), "iron")
    }
    for (let z = 0; z <= p.b + 1; z++)
      for (let x = -2; x <= 2; x++) for (let y = 1; y <= 4; y++) assert(!at(x, y, z))
  }
})
test("卷云亭的四根柱和卷脊连通，琴案前面留出步行线", () => {
  for (const options of [
    {},
    { width: 25, depth: 15, height: 7 },
    { width: 49, depth: 27, height: 17, tone: 1 },
  ] as Options[]) {
    const p = daisPlan(options),
      at = inspect(zither, options, p)
    for (const x of [-p.a, p.a])
      for (const z of [-p.b, p.b]) {
        for (let y = 0; y <= p.h; y++) assert(at(x, y, z))
      }
    for (let z = 2; z <= p.b + 2; z++)
      for (let x = -2; x <= 2; x++) {
        assert(at(x, 0, z))
        assert(!at(x, 2, z))
      }
    assert.equal(at(0, 2, 0), "capital")
  }
})
test("水庭从高处沿中线每四格下一级，雨弦垂到弧内", () => {
  for (const options of [
    {},
    { radius: 7, length: 33, height: 10 },
    { radius: 18, length: 33, height: 38, tone: 1 },
  ] as Options[]) {
    const p = haloPlan(options),
      at = inspect(halo, options, p)
    for (let z = 1 - p.b; z < p.b; z++) {
      const y = 2 + Math.floor((p.b - 1 - z) / 4)

      assert.equal(at(0, y, z), p.tone ? "teal" : "blue")
    }
    assert.equal(at(0, p.h, -2), p.tone ? "brass" : "iron")
    assert(Array.from({ length: p.h }, (_, y) => at(0, y, -2)).includes("rain"))
  }
})
test("露钟亭的钟舌伸出钟口，四根角柱外留空", () => {
  for (const options of [{}, { radius: 4, height: 8 }, { radius: 8, height: 19, tone: 1 }] as Options[]) {
    const p = belfryPlan(options),
      at = inspect(belfry, options, p)
    assert.equal(at(0, p.lip - 1, 0), "gold")
    assert.equal(at(p.bell, p.lip, 0), "brass")
    for (let y = 2; y < p.h; y++) {
      assert(at(p.r - 1, y, p.r - 1))
      assert(!at(0, y, p.r - 1))
    }
  }
})
test("提栅从落地到全开，三格宽门心净高随 lift 改变", () => {
  for (const options of [
    {},
    { span: 9, height: 11, lift: 0 },
    { span: 23, height: 27, lift: 26, tone: 1 },
  ] as Options[]) {
    const p = grillePlan(options),
      at = inspect(grille, options, p)
    for (let x = -1; x <= 1; x++)
      for (let z = -4; z <= 4; z++) {
        assert(at(x, 0, z))
        for (let y = 1; y <= p.lift; y++) assert(!at(x, y, z))
      }
    assert.equal(at(p.r, p.lift + 1, 0), "brass")
    if (p.lift + 2 <= p.h) assert.equal(at(0, p.lift + 2, 0), "iron")
  }
})

test("超高提栅报告实际净空，方块与全开状态一致", () => {
  const at = (lift: number) => rasterize({ ...grille, params: { span: 23, height: 27, lift, tone: 1 } })
  const result = at(39)
  assert.equal(result.warnings.length, 1)
  assert.match(result.warnings[0], /lift 从 39 调整为 26/)
  assert.deepEqual(result.cells, at(26).cells)
})
