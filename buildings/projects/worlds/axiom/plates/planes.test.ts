import assert from "node:assert/strict"
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { test } from "node:test"
import { defineBuilding, rasterize, type Leaf } from "astra-canvas"
import { inflateSync } from "fflate"
import { compilePlanes, formulaPlane, imagePlane, textPlane } from "./compile.ts"
import { indexColors } from "./index-colors.ts"
import { mathML } from "./math.ts"
import { planeLibrary, type PlaneData } from "./plane.ts"

const unpack = (data: PlaneData) => [...inflateSync(Buffer.from(data.pixels, "base64"))]
const sample = {
  width: 3,
  height: 2,
  rgba: Uint8Array.of(255, 0, 0, 255, 0, 0, 0, 0, 0, 255, 0, 255, 0, 0, 0, 0, 0, 255, 0, 255, 255, 0, 0, 8),
}
const testImage = indexColors(sample, { palette: ["#ff0000", "#00ff00"] })

test("透明像素跳过已有方块，索引色按左上角及行顺序写入", () => {
  assert.deepEqual(unpack(testImage), [1, 0, 2, 0, 2, 0])
  const { palette, fills, plane } = planeLibrary({ mark: testImage })
  const base: Leaf = { kind: "box", id: "base", fill: "slate", center: [1.5, 0.5, 1], size: [3, 1, 2] }
  const result = rasterize(defineBuilding({ name: "test", palette, fills, build: () => [base, plane("mark")] }))
  assert.deepEqual(result.warnings, [])
  const map = new Map<string, string>()
  for (let i = 0; i < result.cells.length; i += 5)
    map.set(result.cells.slice(i, i + 3).join(), result.materials[result.cells[i + 3]])
  assert.equal(map.size, 6)
  assert.equal(map.get("0,0,0"), "test::inkff0000")
  assert.equal(map.get("1,0,0"), "slate")
  assert.equal(map.get("1,0,1"), "test::ink00ff00")
  assert.equal(map.get("2,0,1"), "slate")
})

test("绕 X 旋转 90 度，按图的局部厚度挤出并平移", () => {
  const { palette, fills, plane } = planeLibrary({ mark: testImage })
  const wall = plane("mark", { at: [10, 8, 2], rotate: [90, 0, 0], thickness: 3 })
  const result = rasterize(defineBuilding({ name: "test", palette, fills, build: () => [wall] }))
  assert.deepEqual(result.warnings, [])
  const map = new Map<string, string>()
  for (let i = 0; i < result.cells.length; i += 5)
    map.set(result.cells.slice(i, i + 3).join(), result.materials[result.cells[i + 3]])
  const traced = plane("mark", { at: [10, 8, 2], rotate: [90, 0, 0], thickness: 3, outline: true })
  assert.equal(traced.kind, "face")
  const proof = rasterize(defineBuilding({ name: "test", palette, fills, build: () => [traced] }))
  assert.deepEqual(proof.cells, result.cells)
  assert.equal(map.size, 9)
  for (let z = 2; z <= 4; z++) {
    assert.equal(map.get("10,7," + z), "test::inkff0000")
    assert.equal(map.get("11,6," + z), "test::ink00ff00")
    assert.equal(map.get("12,7," + z), "test::ink00ff00")
  }
})

test("透明遮罩、白底深色线稿、灰阶与误差扩散", () => {
  const mask = indexColors(sample, { mode: "mask", material: "light" })
  assert.deepEqual(mask.inks, ["light"])
  assert.deepEqual(unpack(mask), [1, 0, 1, 0, 1, 0])
  const line = indexColors(
    {
      width: 3,
      height: 1,
      rgba: Uint8Array.of(0, 0, 0, 255, 255, 255, 255, 255, 0, 0, 0, 0),
    },
    { mode: "lineart" },
  )
  assert.deepEqual(unpack(line), [1, 0, 0])
  const gray = indexColors(sample, { mode: "gray" })
  assert.ok(gray.inks.every((color) => /^#(..)\1\1$/.test(color)))
  const mid = { width: 24, height: 4, rgba: new Uint8Array(24 * 4 * 4).fill(128) }
  const options = { palette: ["#000000", "#ffffff"], dither: true }
  const dither = indexColors(mid, options)
  assert.equal(new Set(unpack(dither)).size, 2)
  assert.deepEqual(indexColors(mid, options), dither)
  assert.throws(() => indexColors(sample, { colors: 256 }), /255/)
  assert.throws(() => indexColors(sample, { alpha: 2 }), /alpha/)
})

test("嵌套分式、根号、希腊字母与格式错误", () => {
  const html = mathML(String.raw`\frac{a_1^2}{\sqrt{\gamma}}`)
  for (const s of ["mfrac", "msubsup", "msqrt", "γ"]) assert.ok(html.includes(s))
  assert.throws(() => mathML(String.raw`\unknown`), /暂不支持/)
  assert.throws(() => mathML(String.raw`\frac{p}{RT`), /缺少/)
})

test("同一次离线排版处理中文、拉丁字母、公式、SVG 和 PNG", async (t) => {
  const out = fileURLToPath(new URL("../../../../../out/axiom-plates", import.meta.url))
  await mkdir(out, { recursive: true })
  const dir = await mkdtemp(join(out, "test-"))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const path = join(dir, "dot.png")
  await writeFile(
    path,
    Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
      "base64",
    ),
  )
  const pages = await compilePlanes({
    name: textPlane({ text: "引擎 / Astra", height: 24, material: "silver", thickness: 2 }),
    eq: formulaPlane({ latex: String.raw`\lambda=\frac{r}{\ell}`, height: 32 }),
    mark: imagePlane({
      source:
        '<svg width="2" height="1" xmlns="http://www.w3.org/2000/svg"><rect width="1" height="1" fill="red"/></svg>',
    }),
    pixel: imagePlane({ source: path, width: 7 }),
  })
  assert.equal(pages.name.thickness, 2)
  assert.equal(pages.name.height, 24)
  assert.ok(pages.name.width > 60)
  assert.equal(pages.eq.height, 32)
  assert.ok(unpack(pages.eq).includes(0))
  assert.deepEqual(pages.mark.inks, ["#ff0000"])
  assert.deepEqual(unpack(pages.mark), [1, 0])
  assert.equal(pages.pixel.height, 7)
  assert.deepEqual(unpack(pages.pixel), new Array(49).fill(1))
})
