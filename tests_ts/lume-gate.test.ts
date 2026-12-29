import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { test } from "node:test"
import { measure, rasterize, ROOT } from "astra-canvas"
import gate, { lumePlan } from "../buildings/shared/parts/stone-arch/lume-gate/scene.ts"

const java = JSON.parse(
  readFileSync(new URL("../buildings/shared/parts/stone-arch/lume-gate/java.json", import.meta.url), "utf8"),
)
const key = (x: number, y: number, z: number) => x + 256 * z + 16384 * y

function build(controls: Record<string, number>) {
  const { width, height, depth, gap } = lumePlan(controls)
  assert.deepEqual(measure(gate, { params: controls }).size, [width, height, depth])
  const { cells, materials, warnings } = rasterize(gate, { changes: { [ROOT]: { controls } } })
  assert.deepEqual(warnings, [])
  const blocks = new Map<number, string>()
  let maxX = 0,
    maxY = 0,
    maxZ = 0
  for (let i = 0; i < cells.length; i += 5) {
    const [x, y, z, id] = cells.subarray(i, i + 4)
    maxX = Math.max(maxX, x)
    maxY = Math.max(maxY, y)
    maxZ = Math.max(maxZ, z)
    const material = materials[id].split("::").at(-1)!
    assert(java[material], material)
    if (y < height * 0.28) assert(Math.abs(x) > gap)
    blocks.set(key(x, y, z), material)
  }
  assert.deepEqual([maxX * 2 + 1, maxY + 1, maxZ * 2 + 1], [width, height, depth])
  return blocks
}

test("明暗两型的雕面、铁窗、吊坠均与门座连通，缩小时仍保留扇形陶饰的间隔", () => {
  for (const params of [
    { height: 121, span: 43, shadow: 0 },
    { height: 71, span: 35, shadow: 1 },
  ]) {
    const { gap, scale } = lumePlan(params)
    const blocks = build(params)
    assert.equal(blocks.get(key(0, Math.round(51 * scale), 0)), "glow")
    const y = Math.round(79 * scale),
      z = Math.round(8 * scale) - 1
    const flutes = Array.from(
      { length: Math.round(10 * scale) },
      (_, i) => blocks.get(key(gap + 1 + Math.round(14 * scale) + i, y, z)) === "clay",
    )
    assert(flutes.some(Boolean))
    assert(flutes.every((v, i) => !i || v !== flutes[i - 1]))
    const pending = [key(0, Math.round(51 * scale), 0)]
    while (pending.length) {
      const p = pending.pop()!
      if (!blocks.delete(p)) continue
      for (const d of [-1, 1, -256, 256, -16384, 16384]) if (blocks.has(p + d)) pending.push(p + d)
    }
    assert.equal(blocks.size, 0)
  }
})

test("单改跨度不拉伸门座，拆吊坠后释放门洞至拱下", () => {
  const small = build({ height: 61, span: 17, pendant: 0 })
  const wide = build({ height: 61, span: 49, pendant: 0 })
  for (let y = 0; y < 42; y++) {
    for (let x = -24; x <= 24; x++) assert(!wide.has(key(x, y, 0)))
    for (let x = 9; x <= 31; x++)
      for (let z = -5; z <= 5; z++) assert.equal(small.get(key(x, y, z)), wide.get(key(x + 16, y, z)))
  }
})
