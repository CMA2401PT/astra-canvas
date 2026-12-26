import assert from "node:assert/strict"
import { test } from "node:test"
import * as T from "three"
import { JavaMesher } from "../src/java/mesher.ts"
import { javaResources } from "../src/java/resources.ts"
import type { JavaModels } from "../src/java/models.ts"

function cubes(): JavaModels {
  const fast = new Float32Array(12 * 16)
  for (let i = 0; i < 12; i++) fast.set([0, 1, 1, 0, 0, -1, 0, i < 6 ? 0 : 1, 1, 1, 1, i < 6 ? 1 : 0.5], 16 * i)
  return {
    headers: Uint32Array.of(0, 0, 0, 0, 1, 0, 6, 0, 1, 24, 6, 1),
    fast,
    refs: new Uint32Array(),
    quads: new Float32Array(),
    atlas: new Uint8Array(4),
    surfaces: Uint8Array.of(222, 170, 90, 255),
    info: { side: 1, layers: 1, atlasWidth: 1, atlasHeight: 1 },
  }
}

function ray(group: T.Group, x: number, y: number) {
  group.updateMatrixWorld()
  return new T.Raycaster(new T.Vector3(x, y, 3), new T.Vector3(0, 0, -1)).intersectObject(group)[0]
}

test("Java 分块在格边界剔除邻面，透明介质不遮住实心面，拾取保留来源偏移", (t) => {
  const mesher = new JavaMesher(cubes())
  t.after(() => mesher.dispose())
  const pair = (a: number, b: number) => {
    const group = mesher.mesh(
      Int32Array.of(30, 0, 0, a, 5, 31, 0, 0, b, 6),
      (x, y, z) => (y || z ? 0 : x === 30 ? a : x === 31 ? b : 0),
      [0, 0, 0],
    )
    const faces = group.children.reduce((n, obj) => n + obj.userData.owners.length, 0)
    return { group, faces }
  }
  const stone = pair(1, 1)
  assert.equal(stone.faces, 10)
  assert.equal(stone.group.children.length, 1)
  const hit = ray(stone.group, 31.5, 0.5)
  assert.equal(hit.object.userData.owners[hit.faceIndex! >> 1], 5)
  assert.deepEqual(hit.point.toArray(), [31.5, 0.5, 1])
  assert.equal(pair(1, 2).faces, 11)
  assert.equal(pair(2, 2).faces, 10)
  const edge = mesher.mesh(Int32Array.of(-1, 0, 0, 1, 1), (x, y, z) => (x === 0 && !y && !z ? 1 : 0), [-32, 0, 0])
  assert.equal(edge.children[0].userData.owners.length, 5)
  assert.equal(mesher.mesh(Int32Array.of(0, 0, 0, 0, 1), () => 0, [0, 0, 0]).children.length, 0)
})

test("Java 真实模型还原栅栏横杆、楼梯和交叉花朵，空隙及透明纹素可穿透", async (t) => {
  const data = await javaResources().catch((e) => {
    if (!e.message.includes("未找到 Java 资源")) throw e
    t.skip("未安装可选 Java 资源")
  })
  if (!data) return
  const { blocks, models } = data.pack
  const mesher = new JavaMesher(models)
  t.after(() => mesher.dispose())
  const block = (id: string) => blocks.find((b) => b.id === "minecraft:" + id)!
  const model = (id: number) => mesher.mesh(Int32Array.of(0, 0, 0, id, 0), () => 0, [0, 0, 0])
  const fence = block("oak_fence")
  const single = model(fence.model)
  assert.equal(ray(single, 0.5, 0.43).point.z, 0.625)
  assert(!ray(single, 0.1, 0.43))
  const joined = model(fence.states["east=true,north=false,south=false,west=true"])
  assert.equal(ray(joined, 0.1, 0.43).point.z, 0.5625)
  assert(!ray(joined, 0.1, 0.65))
  const steps = model(block("oak_stairs").model)
  assert.equal(ray(steps, 0.25, 0.25).point.z, 1)
  assert.equal(ray(steps, 0.25, 0.75).point.z, 0.5)
  const flower = model(block("poppy").model)
  assert(ray(flower, 0.52, 0.55))
  assert(!ray(flower, 0.52, 0.91))
})
