import assert from "node:assert/strict"
import test from "node:test"
import { measure, rasterize, type Building } from "astra-canvas"
import lookout, { lookoutPlan } from "../buildings/shared/architecture/folk/metro-lookout/scene.ts"
import prism, { prismPlan } from "../buildings/shared/props/lighting/metro-prism/scene.ts"
import masque, { masquePlan } from "../buildings/shared/landmarks/monument/metro-masque/scene.ts"
import depot, { depotPlan } from "../buildings/shared/architecture/modern/metro-depot/scene.ts"
import spire, { spirePlan } from "../buildings/shared/parts/stone-arch/metro-spire/scene.ts"
import halo, { haloPlan } from "../buildings/shared/parts/special/metro-halo/scene.ts"
import wings, { wingsPlan } from "../buildings/shared/parts/special/metro-wings/scene.ts"
import censer, { censerPlan } from "../buildings/shared/props/lighting/metro-censer/scene.ts"
import coil, { coilPlan } from "../buildings/shared/landmarks/monument/metro-coil/scene.ts"

function section(piece: Building, options: Record<string, number>, size: number[]) {
  const params = { ...piece.params, ...options }
  const { cells, materials, warnings } = rasterize({ ...piece, params })
  assert.deepEqual(warnings, [])
  assert.deepEqual(measure(piece, { params }).size, size)
  const volume = new Map<number, string>()
  const key = (x: number, y: number, z: number) => x + 256 * z + 65536 * y
  for (let i = 0; i < cells.length; i += 5) {
    const name = materials[cells[i + 3]].split("::").at(-1)!
    assert(piece.palette?.[name].java, name)
    volume.set(key(cells[i], cells[i + 1], cells[i + 2]), name)
  }
  const rest = new Set(volume.keys()),
    q = [volume.keys().next().value!]
  rest.delete(q[0])
  for (const k of q)
    for (const step of [1, -1, 256, -256, 65536, -65536]) if (rest.delete(k + step)) q.push(k + step)
  assert.equal(rest.size, 0, piece.name)
  return (x: number, y: number, z: number) => volume.get(key(x, y, z))
}

test("弦光灯盘按直径重排边灯，升起灯芯后外侧灯位保持", () => {
  for (const p of [
    { diameter: 9, stem: 0 },
    { diameter: 19, stem: 8 },
    { diameter: 29, stem: 12 },
  ]) {
    const { r, diameter, height, lamps } = prismPlan(p)
    const at = section(prism, p, [diameter, height, diameter])
    let n = 0
    for (let x = -r; x <= r; x++) for (let y = 3; y < height; y++) if (at(x, y, r) === "beacon") n++
    assert.equal(n, lamps)
    assert.equal(at(0, height - 1, r), "beacon")
    assert.equal(at(0, 3, 0), "lilac")
  }
})
test("折撑瞭望台梯背逐层相接，登台后可由前门走到围栏", () => {
  for (const p of [
    { stages: 1, span: 7, snow: 1 },
    { stages: 3, span: 9, snow: 1 },
    { stages: 5, span: 11, snow: 0 },
    { stages: 6, span: 13, snow: 1 },
  ]) {
    const { width, height, deck, ladderZ, ledge, r } = lookoutPlan(p)
    const at = section(lookout, p, [width, height, width])
    for (let y = 1; y <= deck; y++) {
      assert.equal(at(0, y, ladderZ), "ladder")
      assert.equal(at(0, y, ladderZ - 1), "post")
    }
    for (let z = 1; z <= r; z++) {
      assert(at(0, 0, z))
      assert(!at(0, 1, z) && !at(0, 2, z))
    }
    for (let z = 0; z < ledge; z++) assert(!at(0, deck + 1, z) && !at(0, deck + 2, z))
    assert.equal(at(0, deck + 1, ledge), "rail")
  }
})
test("改变兜帽进深不挤压五官和面盘", () => {
  const p = { width: 29, mood: 1, tone: 1 }
  const { width, height, f, cy } = masquePlan(p)
  const mask = (depth: number) => {
    const at = section(masque, { ...p, depth }, [width, height, depth])
    const rows = []
    for (let y = cy - f; y <= cy + f; y++) for (let x = -f; x <= f; x++) rows.push(at(x, y, (depth - 1) / 2))
    assert(rows.includes("ink") && rows.includes("blush"))
    return rows
  }
  assert.deepEqual(mask(9), mask(29))
})

test("双翼候车厅保持五格贯通，两侧楼梯有净空，检修梯进入钟楼", () => {
  for (const p of [
    { bays: 2, court: 11, tower: 1 },
    { bays: 3, court: 15, tower: 1 },
    { bays: 5, court: 21, tower: 0 },
    { bays: 7, court: 27, tower: 1 },
  ]) {
    const { width, height, depth, b, l, a, clockX, clockZ } = depotPlan(p)
    const at = section(depot, p, [width, height, depth])
    for (let x = -2; x <= 2; x++)
      for (let z = -l - 1; z <= l + 1; z++) {
        assert(at(x, 0, z))
        assert(!at(x, 1, z) && !at(x, 2, z))
      }
    for (const side of [-1, 1]) {
      for (let t = 0; t < 6; t++) {
        const x = side * (b - 2),
          z = 8 - l - t
        assert.equal(at(x, t + 1, z), "step")
        assert(!at(x, t + 2, z) && !at(x, t + 3, z))
      }
      assert(!at(side * (a + 5), 1, l))
    }
    if (p.tower) for (let y = 7; y <= 12; y++) assert.equal(at(clockX, y, clockZ), "ladder")
  }
})

test("砖石尖塔改变垂藤分布，底层入口和观钟台的梯井不变", () => {
  const p = { width: 15, stages: 4 }
  const { height, width, deck, ladderX, r } = spirePlan(p)
  for (const growth of [0, 70, 100]) {
    const at = section(spire, { ...p, growth }, [width, height, width])
    for (let z = -r; z <= r; z++) for (let y = 1; y < 5; y++) assert(!at(0, y, z))
    for (let y = 1; y <= deck; y++) assert.equal(at(ladderX, y, 0), "ladder")
    assert(!at(ladderX, deck + 1, 0) && !at(ladderX, deck + 2, 0))
  }
  const bySeed = (seed: number) => rasterize({ ...spire, seed }).cells
  assert.deepEqual(bySeed(8), bySeed(8))
  assert.notDeepEqual(bySeed(8), bySeed(9))
})

test("采光顶改变瓣数与内径后仍有完整支座和连续玻璃环", () => {
  for (const p of [
    { radius: 10, hub: 4, rays: 4 },
    { radius: 17, hub: 8, rays: 8 },
    { radius: 24, hub: 13, rays: 16 },
    { radius: 33, hub: 16, rays: 24 },
  ]) {
    const { r, hub, diameter, height } = haloPlan(p)
    const at = section(halo, p, [diameter, height, diameter])
    for (let x = -r; x <= r; x++)
      for (let z = -r; z <= r; z++) {
        const d = Math.round(Math.hypot(x, z))
        if (d === hub) assert(at(x, 0, z))
        if (d >= hub && d <= r - 2) assert(at(x, 2, z))
      }
    assert.equal(at(0, height - 1, 0), "beacon")
  }
})

test("门冠改变翼指数量与肩高后，两侧翼尖和回钩仍与底座相连", () => {
  for (const p of [
    { reach: 14, lift: 25, fingers: 6 },
    { reach: 27, lift: 17, fingers: 4 },
    { reach: 32, lift: 22, fingers: 5 },
    { reach: 40, lift: 7, fingers: 3 },
  ]) {
    const { width, height, depth, shoulder, reach } = wingsPlan(p)
    const at = section(wings, p, [width, height, depth])
    for (const side of [-1, 1]) {
      assert(at(side * reach, 3, -2))
      assert(at(side * (shoulder - 3), height - 1, 0))
    }
  }
})

test("吊炉以天花面定位，垂链交替转向并搭接炉口", () => {
  for (const p of [
    { radius: 4, links: 7 },
    { radius: 6, links: 3 },
    { radius: 9, links: 5 },
    { radius: 10, links: 2 },
  ]) {
    const { r, links, width, height, collar } = censerPlan(p)
    const at = section(censer, p, [width, height, width])
    assert(at(0, -1, 0) && at(0, -height, 0))
    assert(at(r - 1, -1 - collar, 0))
    for (let i = 0; i < links; i++) {
      const x = 2 + Math.round(((r - 3) * i) / (links - 1)),
        y = -5 - 5 * i
      assert(!at(x, y, 0))
      assert(at(i % 2 ? x + 1 : x, y, i % 2 ? 0 : 1))
    }
  }
})

test("盘龙换圈数保持龙首朝向，衔珠与角尖的实际边界落在计划范围", () => {
  for (const p of [
    { radius: 5, turns: 3 },
    { radius: 7, turns: 1 },
    { radius: 9, turns: 2 },
    { radius: 12, turns: 3 },
  ]) {
    const { width, height, depth, front, head, r, jaw, pitch } = coilPlan(p)
    const at = section(coil, p, [width, height, depth])
    assert.equal(at(0, head - 2, front), "lamp")
    assert.equal(at(jaw - 2, head + 3, r + 2), "ink")
    for (let i = 0; i < p.turns; i++) assert(at(0, head - pitch * (i + 1), r))
  }
})
