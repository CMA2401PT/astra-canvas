import assert from "node:assert/strict"
import { readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import test from "node:test"
import {
  defineBuilding,
  heightfield,
  lake,
  plain,
  planeLibrary,
  rasterize,
  rectangle,
  ridge,
  strataFill,
  sweep,
  terrain,
  terrainField,
} from "astra-canvas"
import { ChunkRaster, composeProject } from "astra-canvas/engine"
import { indexColors, mathML, textPlane } from "astra-canvas/plates"
import { isolate } from "../src/scene/document.ts"
import { loadDocument } from "../src/workspace/load.ts"
import {
  computeDeepBottom,
  solidColumnSpans,
  sampleGeologicalStrata,
} from "../buildings/shared/lib/relief.ts"
import { rasterizeVolume } from "../src/voxel/raster.ts"
import { Joinery, autoJavaBlock } from "../buildings/shared/lib/joinery.ts"
import { circleProfile } from "../buildings/shared/lib/loft.ts"
import { plaqueParts } from "../buildings/shared/lib/typography.ts"

test("核心引擎无反向层级循环依赖：src/geometry 与 src/java 保持单向下沉纯净", () => {
  for (const file of readdirSync("src/geometry")) {
    if (!file.endsWith(".ts")) continue
    const code = readFileSync(join("src/geometry", file), "utf8")
    assert(!code.includes("../scene/"), `src/geometry/${file} 不得反向导入 src/scene`)
    assert(!code.includes("../voxel/"), `src/geometry/${file} 不得反向导入 src/voxel`)
    assert(!code.includes("../workspace/"), `src/geometry/${file} 不得反向导入 src/workspace`)
  }
  for (const file of readdirSync("src/java")) {
    if (!file.endsWith(".ts")) continue
    const code = readFileSync(join("src/java", file), "utf8")
    assert(!code.includes("../workspace/package"), `src/java/${file} 不得反向耦合 workspace/package`)
    assert(!code.includes("../studio/"), `src/java/${file} 不得反向导入 src/studio`)
  }
})

test("新地形原语 ridge / heightfield / strataFill 与三维扫掠 sweep 可组合体素化且零警告", () => {
  const demo = defineBuilding({
    name: "新引擎原语联测",
    fills: {
      geo: strataFill({
        plinth: { baseY: -6, material: "graphite", trimMaterial: "brass" },
      }),
    },
    build() {
      const land = terrain(
        "land",
        [
          plain(rectangle(40, 40), { y: 0 }),
          ridge(
            [
              [-14, -10],
              [0, -12],
              [14, -8],
            ],
            { height: 10, width: 14, y: 0 },
          ),
          heightfield(rectangle(20, 20), (x, z) => Math.cos(x * 0.2) * Math.cos(z * 0.2) * 2, { y: 1 }),
          lake(rectangle(10, 10), { y: -1, depth: 3 }),
        ],
        { base: -6, fill: "geo" },
      )
      const field = terrainField(land)
      assert(field.column(0, -11)!.ground > 5)
      assert(field.slope(0, -6) > 0)
      const arch = sweep(
        [
          [-10, 2, 10],
          [0, 10, 10],
          [10, 2, 10],
        ],
        (t: number) => circleProfile(2.2 * (1 - 0.25 * Math.abs(t - 0.5)), 10),
        { twist: 15 },
      )
      const j = new Joinery()
      j.span("pedestal", "slate", [-12, 0, 9], [-8, 2, 11])
      j.stairFlight("steps", { at: [0, 0, 14], width: 6, rise: 4, run: 4 })
      return [
        land,
        { id: "arch", ...arch, fill: "marble" },
        ...j.parts,
        ...plaqueParts("sign", "ASTRA", { transform: { translate: [0, 12, 0] } }),
      ]
    },
  })
  const composed = composeProject(demo)
  assert.deepEqual(composed.warnings, [])
  const vox = rasterize(composed.project)
  assert.deepEqual(vox.warnings, [])
  assert(vox.cells.length / 5 > 5000)

  const spec = textPlane({ text: "240", size: 16 })
  assert.equal(spec.kind, "text")
  assert(mathML("e^{i\\pi}+1=0").includes("<math"))
  const rgba = new Uint8Array([
    240, 200, 120, 255, 0, 0, 0, 0,
    0, 0, 0, 0, 60, 120, 200, 255,
  ])
  const plane = indexColors({ width: 2, height: 2, rgba }, { colors: 4 })
  const lib = planeLibrary({ badge: plane })
  assert.equal(lib.plane("badge", { outline: true }).kind, "face")
  assert(autoJavaBlock("#22aacc", 0, 0.75, "glass").includes("glass"))
})

test("创作者 SDK、文档与作品目录严格隔离底层渲染后端实现细节（零泄露守卫）", () => {
  const forbidden = /\b(neomega-r2|r2-core|TLP4|WorldSession)\b/
  function walk(dir: string) {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name)
      if (entry.isDirectory()) {
        if (entry.name === "node_modules" || entry.name === "images") continue
        walk(full)
      } else if (/\.(ts|md|json)$/.test(entry.name)) {
        const text = readFileSync(full, "utf8")
        assert(!forbidden.test(text), `创作者可见文件 ${full} 不得泄露底层渲染器概念`)
      }
    }
  }
  for (const file of ["src/index.ts", "AGENTS.md", "README.md"]) {
    assert(!forbidden.test(readFileSync(file, "utf8")), `${file} 不得泄露底层渲染器概念`)
  }
  walk("src/plates")
  walk("docs")
  walk("buildings")
})

test("全实心地质体：拒绝薄壳与山腹空腔，共享 cloud-bank 与 harbor-arcade 零警告构建", async () => {
  const level = new Int16Array([
    4, 4, 4, 4, 4,
    4, 4, 2, 4, 4,
    4, 2, 2, 2, 4,
    4, 4, 2, 4, 4,
    4, 4, 4, 4, 4,
  ])
  const { bottom } = computeDeepBottom(level, 5, 5, {
    baseY: -10,
    borderWidth: 1,
    crustDepth: 2,
    solidSurfaceAt: (i) => (level[i] === 2 ? -3 : level[i] - 1),
  })
  assert.equal(bottom[0], -10)
  assert.equal(bottom[6], -5)
  assert.deepEqual(solidColumnSpans(-10, 5, -10, "rock"), [[-10, 5]])
  assert.deepEqual(solidColumnSpans(12, 40, -10, "rock"), [
    [-10, 11, "rock"],
    [12, 40],
  ])
  assert(
    ["b0", "b1"].includes(
      sampleGeologicalStrata(0, -10, 0, 4, -10, {
        bedrock: ["b0", "b1"],
        subsoil: ["s0"],
      }),
    ),
  )

  for (const asset of ["@/shared/nature/sky/cloud-bank", "@/shared/architecture/folk/harbor-arcade"]) {
    const doc = await loadDocument(asset)
    assert.deepEqual(doc.warnings, [], asset)
    const vox = rasterize(doc.project)
    assert.deepEqual(vox.warnings, [], asset)
    assert(vox.cells.length / 5 > 1000, asset)
  }

  // 验证初春号高山内陆分块（远离外边界）从 BASE_Y=-22 到山顶每一格 Y 均 100% 实心无空腔！
  const basin = await loadDocument("@/projects/worlds/first-spring/basin")
  const mountainTile = isolate(basin, {}, "relief-128-64-64")
  const { volume, warnings } = rasterizeVolume(mountainTile.project)
  assert.deepEqual(warnings, [])
  // 在该分块中心取一列高位山体，逐层校验 [-22, topY] 连续实心
  const x = -450,
    z = -480
  let topY = -22
  for (let y = 260; y >= -22; y--) {
    if (volume.get(x, y, z)) {
      topY = y
      break
    }
  }
  assert(topY > 60, `期望取到高山内陆列，实际 topY=${topY}`)
  for (let y = -22; y <= topY; y++) {
    assert(volume.get(x, y, z), `初春号高山内陆 (${x}, ${y}, ${z}) 出现空腔！`)
  }
})

test("全作品架构与深层实心地形回归：初春号、星海图志、交汇湾、还没读过的日出、羊年山居及城镇展陈零警告加载", async () => {
  const deepChecks: Array<[string, number]> = [
    ["@/projects/worlds/first-spring", -22],
    ["@/projects/worlds/atlas", -20],
    ["@/projects/worlds/confluence", -18],
    ["@/projects/worlds/unread-sunrise", -16],
    ["@/projects/worlds/year-of-the-ram", 42],
    ["@/projects/towns/tideway", -10],
    ["@/projects/towns/jinzhou", -10],
    ["@/projects/towns/solstice", -3],
    ["@/projects/showcase/landscape-town", -8],
    ["@/projects/showcase/waterfront-atelier", -5],
    ["@/projects/showcase/celestial-hall", -7],
    ["@/projects/worlds/axiom", -40],
    ["@/projects/worlds/voyage", -40],
    ["@/projects/worlds/afterglow", -34],
  ]
  for (const [path, expectedMinY] of deepChecks) {
    const doc = await loadDocument(path)
    assert.deepEqual(doc.warnings, [], `${path} 组合不应产生警告`)
    assert(
      doc.bounds.min[1] <= expectedMinY + 0.5,
      `${path} 地形底座应下探至 <= ${expectedMinY}，实际 min[1]=${doc.bounds.min[1]}`,
    )
  }
  const tideway = await loadDocument("@/projects/towns/tideway")
  const tidewayVox = rasterize(tideway.project)
  assert.deepEqual(tidewayVox.warnings, [])
  assert(tidewayVox.cells.length / 5 > 1_000_000)
})
