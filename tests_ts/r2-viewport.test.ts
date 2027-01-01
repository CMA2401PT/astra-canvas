import test from "node:test"
import assert from "node:assert/strict"
import * as T from "three"
import { cameraRay, decodeRegion, encodeRegion } from "neomega-r2-core"
import { palette } from "../src/scene/builtins.ts"
import type { Camera } from "../src/scene/types.ts"
import { SectionVolume, SECTION_VOL, sectionCell } from "../src/voxel/section.ts"
import { compilePaletteTextureSet } from "../src/studio/viewport/r2-palette.ts"
import { astraCameraToR2 } from "../src/studio/viewport/r2-stage.ts"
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
