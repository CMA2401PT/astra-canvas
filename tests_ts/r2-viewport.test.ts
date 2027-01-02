import test from "node:test"
import assert from "node:assert/strict"
import * as T from "three"
import { cameraRay, decodeRegion, encodeRegion } from "neomega-r2-core"
import { palette } from "../src/scene/builtins.ts"
import type { Camera } from "../src/scene/types.ts"
import { packSectionTile, SectionVolume, SECTION_VOL, sectionCell } from "../src/voxel/section.ts"
import {
  compilePaletteTextureSet,
  createVoxelSceneSource,
  PALETTE_VARIANTS,
} from "../src/studio/viewport/r2-palette.ts"
import {
  backdropRadianceForHex,
  defaultRenderSettings,
  resetToBasicSettings,
  resolveBackdropHex,
  validateHeadlessOverrides,
} from "../src/studio/viewport/r2-lighting.ts"
import { astraCameraToR2, computeTilesBounds, pickScene, sceneVerticalRange } from "../src/studio/viewport/r2-stage.ts"
import { frameView } from "../src/studio/viewport/camera.ts"

test("SectionVolume 支持 O(1) 均匀块快写、连续立柱写入与 [-512, 1536) 全纵深范围", () => {
  const vol = new SectionVolume(5_000_000)
  // 写入跨越负坐标到高空的大体积实心立方体（包含完整 16³ 均匀分块）
  vol.writeBox(-32, 31, -240, 1020, -16, 15, 3, 1)
  assert.equal(vol.count(), 64 * 1261 * 32)
  assert.deepEqual(vol.get(-16, -240, 0), { material: 3, source: 1 })
  assert.deepEqual(vol.get(15, 1020, -1), { material: 3, source: 1 })
  assert.equal(vol.get(15, 1021, -1), undefined)

  // 局部立柱覆写与空气擦除
  vol.writeSpan(0, 100, 110, 0, 5, 2)
  assert.deepEqual(vol.get(0, 105, 0), { material: 5, source: 2 })
  vol.write(0, 105, 0, -1, 0)
  assert.equal(vol.get(0, 105, 0), undefined)
})

test("compilePaletteTextureSet 生成符合二进制协议的 TextureSet、有序状态表、水体组与栅栏连接掩码", () => {
  const keys = ["marble", "water", "glass", "step", "rail", "daisy", "lamp"]
  const compiled = compilePaletteTextureSet(
    {
      ...palette,
      lamp: { name: "灯", color: "#ffdd88", glow: 0.9 },
    },
    keys,
  )
  const { textureSet, hashes, fenceHashes, solid } = compiled
  assert.equal(solid[0], 1) // marble
  assert.equal(solid[1], 0) // water translucent
  assert.equal(solid[2], 0) // glass translucent
  assert.equal(fenceHashes.get(4)?.length, 16)
  assert(textureSet.catalog.water > 0, "半透明水应激活 r2-core 水体模型")

  // 验证 states 严格按无符号 32 位哈希升序排列
  const states = textureSet.states!
  assert(states.length >= 2 * (keys.length - 1 + 16))
  for (let i = 2; i < states.length; i += 2) {
    assert(states[i - 2] < states[i], "states.bin 哈希必须严格升序")
  }

  // 验证 TLP4 编码 -> decodeRegion 往返与模型号映射
  const blocks = new Uint32Array(SECTION_VOL)
  blocks[sectionCell(1, 2, 3)] = hashes[0]
  blocks[sectionCell(2, 2, 3)] = fenceHashes.get(4)![5]
  const raw = encodeRegion([{ position: [0, -10, 0], blocks }])
  const decoded = decodeRegion(raw, states)
  assert.equal(decoded.sections.length, 1)
  assert.equal(decoded.unknown, 0)
  assert.deepEqual(decoded.sections[0].position, [0, -10, 0])
})

test("astraCameraToR2 在正交、透视及侧栏偏心投影 ClearSpace 下与 Three.js 射线完全一致", () => {
  const w = 900,
    h = 700
  const space = { x: 310, width: 560, height: 624 }
  for (const ortho of [undefined, 25]) {
    const cam: Camera = {
      id: "test",
      name: "视口",
      eye: [12, 17, 82],
      target: [2, 9, 10],
      fov: 45,
      ortho,
      fitAspect: 1.4,
      rect: [0, 0, 1, 1],
    }
    const r2 = astraCameraToR2(cam, w, h, space)
    const threeCam = frameView(cam, w, h, space)
    // 检查偏心可见区中心像素的射线精确穿过 cam.target
    const cx = space.x + space.width / 2 - 0.5
    const cy = space.height / 2 - 0.5
    const r2Ray = cameraRay(r2, { width: w, height: h, x: cx, y: cy })
    const ndc = new T.Vector2(((cx + 0.5) / w) * 2 - 1, 1 - ((cy + 0.5) / h) * 2)
    const threeRay = new T.Raycaster()
    threeRay.setFromCamera(ndc, threeCam)

    const oDist = Math.hypot(
      r2Ray.origin[0] - threeRay.ray.origin.x,
      r2Ray.origin[1] - threeRay.ray.origin.y,
      r2Ray.origin[2] - threeRay.ray.origin.z,
    )
    const dDist = Math.hypot(
      r2Ray.direction[0] - threeRay.ray.direction.x,
      r2Ray.direction[1] - threeRay.ray.direction.y,
      r2Ray.direction[2] - threeRay.ray.direction.z,
    )
    assert(oDist < 1e-3, `origin mismatch: ${oDist}`)
    assert(dDist < 1e-5, `direction mismatch: ${dDist}`)
  }
})

test("体素材质编译保持四面墙水平 UV 走向、逐格明度变体、2 的幂次半砖纹样图集与展台底色还原", () => {
  const compiled = compilePaletteTextureSet(palette, ["brick", "step", "rail", "glass"])
  const { textureSet, hashes, variantHashes } = compiled
  assert.equal(textureSet.catalog.water, 0, "无水场景不应误绑水体模型")
  assert.equal(textureSet.info.atlasWidth & (textureSet.info.atlasWidth - 1), 0, "quad 图集宽必为 2 的幂")
  assert.equal(textureSet.info.atlasHeight & (textureSet.info.atlasHeight - 1), 0, "quad 图集高必为 2 的幂")
  assert(textureSet.info.atlasWidth >= 32 || textureSet.info.atlasHeight >= 32, "含纹样半砖/栏杆应写入独立图集瓦片")

  // 有纹理的不透明砖块应生成多档逐格明度变体，而半透明玻璃保持单一哈希以剔除内接缝
  const brickSet = new Set(variantHashes.subarray(0, PALETTE_VARIANTS))
  assert.equal(brickSet.size, PALETTE_VARIANTS)
  assert(brickSet.has(hashes[0]))
  const glassSet = new Set(variantHashes.subarray(3 * PALETTE_VARIANTS, 4 * PALETTE_VARIANTS))
  assert.equal(glassSet.size, 1)

  // 检查完整立方体 ±X 面（face 0/1）与 ±Z 面（face 4/5）的 UV 仿射轴向：±X 交换 y/z 使砖缝保持水平
  const fast = new Float32Array(textureSet.files.get("fast.bin")!)
  assert.equal(fast[2], 0) // face 0 (-X): du_a = 0
  assert(fast[3] > 0.9) // face 0 (-X): dv_a = 15/16
  assert(fast[4] > 0.9) // face 0 (-X): du_b = 15/16
  assert(fast[4 * 16 + 2] > 0.9) // face 4 (-Z): du_a = 15/16
  assert.equal(fast[4 * 16 + 3], 0)

  // 默认展台环境还原 #e4e9ed 画纸底色，ink 为深色，coast 为物理天空
  assert.equal(resolveBackdropHex("scene", "#000000", undefined), "#e4e9ed")
  assert.equal(resolveBackdropHex("scene", "#000000", "studio"), "#e4e9ed")
  assert.equal(resolveBackdropHex("scene", "#000000", "ink"), "#020d10")
  assert.equal(resolveBackdropHex("scene", "#000000", "coast"), undefined)

  // 一键重置切回基础档位与作品默认线性布光，关闭静止累积与时间流动
  const reset = resetToBasicSettings(
    { ...defaultRenderSettings("studio"), tier: "shading", stillAccumulation: true, timeFlow: true, exposureEV: 1.5 },
    "studio",
  )
  assert.equal(reset.tier, "basic")
  assert.equal(reset.preset, "scene")
  assert.equal(reset.stillAccumulation, false)
  assert.equal(reset.timeFlow, false)
  assert.equal(reset.resolution, 1)
  const rad = backdropRadianceForHex("#e4e9ed", 0.75, 0, false)
  assert(Math.abs(rad[0] * 0.9 - ((0xe4 / 255 + 0.055) / 1.055) ** 2.4) < 1e-6, "背景辐射度乘曝光严格还原目标 sRGB")
})

test("世界目录按作品上下界平移并扩高", () => {
  const range = (min: number, max: number) =>
    sceneVerticalRange(new T.Box3(new T.Vector3(0, min, 0), new T.Vector3(16, max, 16)))
  assert.deepEqual(range(-64, 448), { minY: -64, height: 512 })
  assert.deepEqual(range(900, 1024), { minY: 512, height: 512 })
  assert.deepEqual(range(-240, 273), { minY: -240, height: 1024 })
  assert.deepEqual(range(-512, 1536), { minY: -512, height: 2048 })
  assert.throws(() => range(0, 4097), RangeError)
})

test("createVoxelSceneSource 与纯 CPU pickScene 支持跨 16³ 空分块跳跃并准确返回格子与法线", () => {
  const mats = new Int32Array(SECTION_VOL).fill(-1)
  const srcs = new Int32Array(SECTION_VOL).fill(-1)
  mats[sectionCell(2, 1, 2)] = 0
  srcs[sectionCell(2, 1, 2)] = 0
  const tile = packSectionTile("0,0,0", 0, 0, 0, mats, srcs, ["root"])!
  const tiles = new Map([[tile.key, tile]])
  const compiled = compilePaletteTextureSet({ stone: { name: "石", color: "#888888" } }, ["stone"])
  const source = createVoxelSceneSource({
    id: 1,
    bounds: computeTilesBounds(tiles.values()),
    tiles,
    keys: ["stone"],
    textureKey: "voxel:test",
    palette: compiled,
  })
  const encoded = new Uint32Array(SECTION_VOL)
  assert.equal(source.encodeTile(tile, encoded), true)
  assert.equal(encoded[sectionCell(2, 1, 2)], compiled.hashes[0])

  // 从远处穿过空分块 (x=2) 朝 -Z 方向拾取 (2, 1, 2) 的 +Z 面
  const expanded = new T.Box3(new T.Vector3(-32, 0, 0), new T.Vector3(16, 16, 48))
  const farSource = { ...source, bounds: expanded }
  const cam: Camera = {
    id: "pick",
    name: "Pick",
    eye: [2.5, 1.5, 40],
    target: [2.5, 1.5, 2],
    fov: 50,
    rect: [0, 0, 1, 1],
  }
  const hit = pickScene(farSource, cam, 200, 200, 100, 100)
  assert(hit, "应命中 (2, 1, 2)")
  assert.deepEqual(hit.cell, [2, 1, 2])
  assert.equal(hit.material, "stone")
  assert.equal(hit.id, "root")
  assert.deepEqual(hit.normal.toArray(), [0, 0, 1])

  // 无头参数校验提前拦截非法值
  assert.throws(() => validateHeadlessOverrides({ sun: "bad" }))
  assert.throws(() => validateHeadlessOverrides({ backdrop: "unknown" }))
  assert.throws(() => validateHeadlessOverrides({ samples: "0" }))
  assert.deepEqual(validateHeadlessOverrides({ tier: "shading", samples: "8", sun: "120,35", backdrop: "#112233" }), {
    tier: "shading",
    samples: 8,
    sun: "120,35",
    backdrop: "#112233",
  })
})
