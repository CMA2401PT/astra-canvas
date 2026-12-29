import assert from "node:assert/strict"
import { test } from "node:test"
import { readFileSync } from "node:fs"
import { defineBuilding, measure, type Building } from "astra-canvas"
import { connectedVolume } from "./connected-volume.ts"
import cottage, { cottagePlan } from "../buildings/shared/architecture/folk/glade-cottage/scene.ts"
import flycap, { flycapPlan } from "../buildings/shared/landmarks/fantasy/glade-flycap/scene.ts"
import glassblossom, { blossomPlan } from "../buildings/shared/props/lighting/glade-glassblossom/scene.ts"

import tent, { tentPlan } from "../buildings/shared/architecture/folk/glade-tent/scene.ts"
import balloon, { balloonPlan } from "../buildings/shared/props/decor/glade-balloon/scene.ts"
import spire, { spirePlan } from "../buildings/shared/parts/stone-arch/glade-spire/scene.ts"
import lift, { liftPlan } from "../buildings/shared/parts/special/glade-lift/scene.ts"
import hoard, { hoardPlan } from "../buildings/shared/landmarks/fantasy/glade-hoard/scene.ts"

test("林野小品可独立加载，材质都能导出", () => {
  const dirs: Record<string, [Building, string]> = {
    cottage: [cottage, "architecture/folk/glade-cottage"],
    flycap: [flycap, "landmarks/fantasy/glade-flycap"],
    glassblossom: [glassblossom, "props/lighting/glade-glassblossom"],
    tent: [tent, "architecture/folk/glade-tent"],
    balloon: [balloon, "props/decor/glade-balloon"],
    spire: [spire, "parts/stone-arch/glade-spire"],
    lift: [lift, "parts/special/glade-lift"],
    hoard: [hoard, "landmarks/fantasy/glade-hoard"],
  }
  for (const [key, [model, folder]] of Object.entries(dirs)) {
    assert.equal(model.namespace, "shared-glade-" + key)
    const blocks = JSON.parse(
      readFileSync(new URL("../buildings/shared/" + folder + "/java.json", import.meta.url), "utf8"),
    )
    assert.deepEqual(Object.keys(model.palette ?? {}).sort(), Object.keys(blocks).sort())
  }
})

function volume(model: Building, params: object, size: { width: number; height: number; depth: number }) {
  const controls = { ...model.params, ...params }
  assert.deepEqual(measure(model, { params: controls }).size, [size.width, size.height, size.depth])
  return connectedVolume({ ...model, params: controls })
}

test("药草小屋的前廊与锅灶随柱距平移，药圃不会盖住烟道", () => {
  for (const p of [
    {},
    { width: 7, depth: 5, pitch: 0, stilts: 1 },
    { width: 15, depth: 11, stilts: 4, pitch: 2, tone: 1 },
    { width: 17, depth: 17, stilts: 8 },
  ]) {
    const plan = cottagePlan(p),
      at = volume(cottage, p, plan)
    const { a, b, height, stilts, front } = plan
    for (let y = stilts + 1; y < height; y++) assert(at(1 - a, y, 1 - b))
    assert.equal(at(1 - a, height - 1, 1 - b), "cap")
    assert.equal(at(2 - a, stilts + 1, 1 - b), "work")
    assert.equal(at(2 - a, stilts + 2, 1 - b), "pot")
    assert.equal(at(a - 1, stilts + 1, 1 - b), "boil")
    for (let x = -1; x <= 1; x++)
      for (let z = 0; z <= front; z++) {
        assert(at(x, stilts, z))
        for (const dy of [1, 2]) assert(!at(x, stilts + dy, z))
      }
  }
})

test("偏冠菌伞有独立的侧柄，单冠与宽矮双冠都保留底褶和斑点", () => {
  for (const p of [
    {},
    { radius: 10, stalk: 15, bud: 0, tone: 1 },
    { radius: 23, stalk: 11, tone: 2 },
    { radius: 7, stalk: 11 },
    { radius: 23, stalk: 36 },
  ]) {
    const plan = flycapPlan(p),
      at = volume(flycap, p, plan)
    const { west, east, cx, r, stalk, height, bud } = plan
    assert(at(cx, height - 1, 0))
    assert(at(west, stalk, 0))
    assert(at(east, bud ? Math.round(stalk * 0.61) : stalk, bud ? Math.round(r * 0.23) : 0))
    const reach = Math.round(r * 0.7)
    const y = Array.from({ length: stalk }, (_, i) => i).find((i) => at(cx, i, reach) === "bell")
    assert(y !== undefined)
    assert.equal(at(cx, y + 1, reach), "chain")
    assert.equal(at(cx, y - 1, -reach), "bell")
    let spots = 0
    for (let x = west; x <= cx + r; x++)
      for (let z = -r; z <= r; z++)
        for (let h = stalk; h < height; h++) {
          if (at(x, h, z) === "spot") spots++
        }
    assert(spots > 4)
  }
})

test("琉璃花冠的主枝与四盏垂灯共用灯座，开副枝仍留出每朵的灯芯", () => {
  for (const p of [
    {},
    { stem: 16, petal: 4, reach: 9, full: 1, tone: 1 },
    { stem: 6, petal: 2, reach: 3, full: 1 },
    { stem: 20, petal: 5, reach: 13 },
  ]) {
    const plan = blossomPlan(p),
      at = volume(glassblossom, p, plan)
    const { reach, crown, tone, stem } = plan
    const lamp = tone === 1 ? "pearl" : "bud"
    assert.equal(at(0, crown, 0), lamp)
    for (const d of [-reach, reach]) {
      assert.equal(at(d, stem + 1, 0), lamp)
      assert.equal(at(0, stem, d), lamp)
      assert.equal(at(d, stem - 3, 0), "drop")
      assert.equal(at(0, stem - 4, d), "drop")
    }
  }
})

test("营帐加间、矮展与加门篷后保留三格净道，帐杆在缝线处抬高", () => {
  for (const p of [
    {},
    { width: 17, bays: 3, rise: 12, tone: 1, porch: 1 },
    { width: 23, bays: 5, rise: 7, tone: 2 },
    { width: 11, bays: 2, rise: 16, porch: 1 },
  ]) {
    const plan = tentPlan(p),
      at = volume(tent, p, plan)
    const { b, front, rise } = plan
    for (let z = 1 - b; z <= front; z++) {
      for (const x of [-1, 0, 1]) {
        assert(at(x, 0, z))
        for (const h of [1, 2, 3]) assert(!at(x, h, z), [x, h, z].join())
      }
    }
    for (let z = -b; z <= b; z += 6) assert.equal(at(0, rise, z), "tip")
    assert.equal(at(2, 3, b + 1), "light")
  }
})

test("彩球逆风、顺风与三球系绳都能接上礼盒，主球壳内留空", () => {
  for (const p of [
    {},
    { radius: 9, tether: 20, bunch: 1, drift: -4, tone: 2 },
    { radius: 4, tether: 6, bunch: 1, drift: -6 },
    { radius: 12, tether: 29, bunch: 1, drift: 27 },
  ]) {
    const plan = balloonPlan(p),
      at = volume(balloon, p, plan)
    const { dx, tether, r, height } = plan
    assert.equal(at(dx, 3 + tether, 0), "brass")
    assert.equal(at(dx, 6 + tether, 0), "glow")
    assert(!at(dx, height - 1 - r, 0))
    assert(at(dx, height - 1, 0))
  }
})

test("塔冠的四个山尖等高，歪顶的最后一圈紧贴针座", () => {
  for (const p of [
    {},
    { radius: 8, wall: 10, tone: 1, curl: 1 },
    { radius: 5, wall: 5, curl: 1 },
    { radius: 10, wall: 13 },
  ]) {
    const plan = spirePlan(p),
      at = volume(spire, p, plan)
    const { r, peak, height, curl } = plan
    for (const d of [-r, r]) {
      assert(at(d, peak, 0))
      assert(at(0, peak, d))
    }
    if (curl) assert.equal(at(Math.round(r * 0.55), height - 1, 0), "rod")
  }
})

test("两道索线同高，三人吊椅保留两侧扶手，陡坡不切掉外侧椅背", () => {
  for (const p of [
    {},
    { run: 37, rise: 12, gauge: 5, tone: 1, station: 0 },
    { run: 15, rise: 0, station: 2 },
    { run: 60, rise: 30, gauge: 7, station: 2 },
  ]) {
    const plan = liftPlan(p),
      at = volume(lift, p, plan)
    const { rear, run, gauge, cable, rise, pairs } = plan
    for (const side of [-1, 1]) {
      let count = 0
      for (let z = Math.max(0, rear); z <= run; z++) {
        const y = cable + Math.round((Math.max(0, Math.min(z - 2, run - 4)) * rise) / (run - 4))
        assert(at(side * gauge, y, z))
        if (at(side * gauge, y, z) !== "grip") continue
        count++
        for (const x of [-2, 2]) assert.equal(at(side * gauge + x, y - 5, z), "slat")
      }
      assert.equal(count, pairs)
    }
  }
})

test("山顶续接下一跨无需重叠塔架", () => {
  const { run, rise } = liftPlan()
  const terminal = defineBuilding({
    name: "雪渡",
    build: ({ place }) => [
      place("start", lift),
      place("continuation", lift, {
        params: { station: 2, run: 20, rise: 10 },
        transform: { translate: [0, rise, run] },
      }),
    ],
  })
  connectedVolume(terminal)
})

test("宝阁的剑柄始终对准拱盖中心，开锁留三格通道", () => {
  for (const p of [
    {},
    { width: 25, depth: 15, body: 10, blade: 12, open: 0, tone: 1 },
    { width: 13, depth: 9, body: 7, blade: 4 },
    { width: 29, depth: 19, body: 15, blade: 19 },
  ]) {
    const plan = hoardPlan(p),
      at = volume(hoard, p, plan)
    const { b, crest, body, front, guard, arm, open } = plan
    assert.equal(at(0, body, front), "coal")
    assert.equal(at(0, crest + 1, 0), "iron")
    for (const x of [-arm, arm]) assert.equal(at(x, guard, 0), "gold")
    if (open) {
      for (let z = 0; z <= front; z++)
        for (let x = -1; x <= 1; x++) {
          assert(at(x, 0, z))
          for (const h of [1, 2, 3]) assert(!at(x, h, z))
        }
    } else assert(at(0, 2, b))
  }
})
