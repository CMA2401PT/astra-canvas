import { test } from "node:test"
import assert from "node:assert/strict"
import * as T from "three"
import { buildModel, type ThreeViewScene } from "../src/studio/viewport/graphics.ts"
import { voxelGeometry } from "../src/studio/viewport/voxel-geometry.ts"
import { rasterize, rasterizeVolume } from "../src/voxel/raster.ts"
import { fills, palette } from "../src/scene/builtins.ts"
import type { Camera, Part, Project } from "../src/scene/types.ts"
import { frameView, zoomCamera, zoomLimit } from "../src/studio/viewport/camera.ts"

function project(...parts: Part[]): Project {
  return { scene: { seed: 7, title: "", cameras: [], parts }, fills, palette }
}

function front(view: ThreeViewScene, x: number, y: number) {
  return view.pick(new T.Raycaster(new T.Vector3(x, y, 10), new T.Vector3(0, 0, -1)))
}

function meshFaces(root: T.Object3D) {
  let count = 0
  root.traverse((obj) => {
    if (obj instanceof T.Mesh && obj.userData.owners) count += obj.geometry.index.count / 6
  })
  return count
}

test("镜像和旋转的子部件在模型与体素求值指向同一位置，继承组的填充", () => {
  const p = project({
    kind: "group",
    id: "parent",
    transform: { translate: [10, 0, 6], rotate: 90 },
    fill: "porcelain",
    children: [
      { id: "wall", kind: "box", center: [0.5, 0.5, 0.5], size: [1, 1, 1], transform: { scale: [-1, 1, 1] } },
      { id: "other", kind: "point", center: [100, 100, 100], hidden: true },
    ],
  })
  const view = buildModel(p)
  const hit = front(view, 10.5, 0.5)
  assert.equal(hit?.id, "wall")
  assert.equal(hit.material, "porcelain")
  assert.deepEqual(hit.point.toArray(), [10.5, 0.5, 7])
  assert.equal(hit.normal.z, 1)
  assert.deepEqual(view.bounds.max.toArray(), [11, 1, 7])
  assert(!front(view, 8, 0.5))
  view.dispose()
  const { volume, materials, sources } = rasterizeVolume(p)
  const cell = volume.get(10, 0, 6)
  assert(cell)
  assert.equal(sources[cell.source], "wall")
  assert.equal(materials[cell.material], "porcelain")
})

test("模型预览中的导入体素网格剔除相邻实心内表面，保留透明界面", () => {
  const p = project({ id: "wall", kind: "box", center: [0, 0.5, 0.5], size: [2, 1, 1], fill: "marble" })
  const a = voxelGeometry(p.palette, rasterize(p))
  assert.equal(meshFaces(a), 10)
  p.scene.edits = { "0,0,0": "glass" }
  const b = voxelGeometry(p.palette, rasterize(p))
  assert.equal(meshFaces(b), 11)
})

test("大跨度稀疏坐标在无 JS Map 回退下依然生成完整外表面", () => {
  const p = project(
    { id: "near", kind: "point", center: [0, 0, 0], fill: "marble" },
    { id: "far", kind: "point", center: [700000, 700000, -700000], fill: "silver" },
  )
  const root = voxelGeometry(p.palette, rasterize(p))
  assert.equal(meshFaces(root), 12)
})

test("只显示时为宽窄视口分别取景，长街区的八个角都在视野内，焦点不被海雾吞没", async () => {
  const { frameCamera, view } = await import("../src/studio/viewport/stage.ts")
  const bounds = { min: [550, 0, 166], max: [920, 40, 314], center: [735, 20, 240], size: [370, 40, 148] } as const
  for (const aspect of [0.35, 1.8])
    for (const ortho of [undefined, 60]) {
      const c = frameCamera(
        { name: "侧视", id: "test", fov: 42, rect: [0, 0, 1, 1], eye: [30, 20, 100], target: [0, 0, 0], ortho },
        { min: [...bounds.min], max: [...bounds.max], center: [...bounds.center], size: [...bounds.size] },
        aspect,
      )
      const cam = view(c, aspect)
      for (let mask = 0; mask < 8; mask++) {
        const p = new T.Vector3()
          .fromArray(bounds.min.map((v, i) => ((mask >> i) & 1 ? bounds.max[i] : v)))
          .project(cam)
        assert.ok(Math.max(Math.abs(p.x), Math.abs(p.y)) < 0.92 && Math.abs(p.z) < 1)
      }
      const { coast } = await import("../src/studio/viewport/coast.ts")
      const scene = new T.Scene()
      const dispose = coast(scene)
      scene.onBeforeRender({} as T.WebGLRenderer, scene, cam, null as never, null as never, null as never)
      const fog = scene.fog as T.Fog
      assert.ok(cam.userData.focusDistance < (fog.near + fog.far) * 0.5)
      dispose()
    }
})

test("浮动面板旁的独显取景能从可见中心准确拾取，切换布局不修改相机", () => {
  for (const ortho of [undefined, 25]) {
    const camera: Camera = {
      id: "test",
      name: "视口",
      eye: [12, 17, 82],
      target: [2, 9, 10],
      fov: 45,
      ortho,
      rect: [0, 0, 1, 1],
    }
    const before = structuredClone(camera)
    for (const space of [
      { x: 310, width: 560, height: 624 },
      { x: 0, width: 210, height: 700 },
    ]) {
      const lens = frameView(camera, 900, 700, space)
      const target = new T.Vector3(...camera.target)
      const projected = target.clone().project(lens)
      const center = new T.Vector2((space.x + space.width / 2) / 450 - 1, 1 - space.height / 700)
      assert.ok(Math.hypot(projected.x - center.x, projected.y - center.y) < 1e-6)
      const ray = new T.Raycaster()
      ray.setFromCamera(center, lens)
      assert.ok(ray.ray.distanceToPoint(target) < 1e-6)
    }
    assert.deepEqual(camera, before)
  }
})

test("侧栏偏心取景时，透视和正交缩放都把光标下的点留在原位，达到倍率限制也不漂移", () => {
  const space = { x: 308, width: 710, height: 810 }
  const pixel = new T.Vector2(941 / 680 - 1, 1 - 165 / 440)
  for (const ortho of [undefined, 80]) {
    const camera: Camera = {
      id: "test",
      name: "局部",
      eye: ortho ? [0, 300, 0.0001] : [35, 90, 140],
      target: [0, 0, 0],
      fov: 42,
      ortho,
      fitAspect: 1.5,
      rect: [0, 0, 1, 1],
    }
    const before = structuredClone(camera)
    const ray = new T.Raycaster()
    ray.setFromCamera(pixel, frameView(camera, 1360, 880, space))
    const lens = new T.Vector3(...camera.eye).normalize()
    const point = ray.ray.intersectPlane(new T.Plane(lens), new T.Vector3())!
    for (const factor of [0.7, 1.6, 1e-8, 1e8]) {
      const next = zoomCamera(camera, ray.ray, factor)
      const projected = point.clone().project(frameView(next, 1360, 880, space))
      assert.ok(Math.hypot(projected.x - pixel.x, projected.y - pixel.y) < 1e-6)
      const distance = new T.Vector3(...next.eye).distanceTo(new T.Vector3(...next.target))
      if (factor < 0.01) assert.ok(Math.abs((next.ortho ?? distance) - (ortho ? 0.1 : 0.05)) < 1e-8)
      if (factor > 1e6) assert.ok(Math.abs((next.ortho ?? distance) - 1e6) < 1e-8)
    }
    assert.deepEqual(camera, before)
  }
})

test("深色展台在模型视图中保留深色背景，普通工作室颜色不变", () => {
  const p = project({ id: "sample", kind: "box", size: [3, 1, 2], center: [0, 0, 0], fill: "marble" })
  for (const mode of ["ink", "studio"] as const) {
    p.scene.environment = mode
    const view = buildModel(p)
    assert(view.scene.background instanceof T.Color)
    assert.equal(view.scene.background.getHex(), mode === "ink" ? 0x020d10 : 0xe4e9ed)
    const hits = view.pick(new T.Raycaster(new T.Vector3(0, 10, 0), new T.Vector3(0, -1, 0)))
    assert.equal(hits?.id, "sample")
    view.dispose()
  }
})
test("按当前投影限制滚轮退远，允许从手工指定的极远视角逐步推近", () => {
  for (const ortho of [undefined, 1232]) {
    const c: Camera = {
      id: "all",
      name: "全景",
      eye: [0, 1900, 0.0001],
      target: [0, 0, 0],
      fov: 43,
      ortho,
      fitAspect: 1.47,
      rect: [0, 0, 1, 1],
    }
    const cam = frameView(c, 1440, 900)
    const limit = zoomLimit(c, cam, [1793, 363, 1217])
    assert(limit > 2000 && limit < 20000)
    const ray = new T.Raycaster()
    ray.setFromCamera(new T.Vector2(), cam)
    const next = zoomCamera(c, ray.ray, 1e6, limit)
    const size = next.ortho ?? new T.Vector3(...next.eye).distanceTo(new T.Vector3(...next.target))
    assert(Math.abs(size - limit) < 1e-4)
    assert(zoomLimit(c, cam, [120, 20, 80]) < limit / 5)
    const distant = { ...c, ortho: 1e6 }
    assert.equal(zoomCamera(distant, ray.ray, 1.1, limit), distant)
    assert.equal(zoomCamera(distant, ray.ray, 0.9, limit).ortho, 900000)
  }
})
