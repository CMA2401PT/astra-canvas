import assert from "node:assert/strict"
import { mkdtemp, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { test } from "node:test"
import type { Camera } from "../src/scene/types.ts"
import type { Layer } from "../src/scene/document.ts"
import { serve } from "../src/server/server.ts"
import { SyncClient } from "../src/studio/sync.ts"

const camera: Camera = {
  id: "front",
  name: "前",
  eye: [0, 3, 10],
  target: [0, 0, 0],
  fov: 42,
  rect: [0, 0, 1, 1],
}
const pan: Layer = { cameras: [{ ...camera, eye: [1, 3, 10] }] }

function source(title: string, id = camera.id) {
  const scene = { title, seed: 1, parts: [], cameras: [{ ...camera, id }] }
  return "export default " + JSON.stringify({ scene, palette: {}, fills: {} })
}

test("脚本与取景同时变化只重试纯相机存档，刷新前仍使用正在显示的脚本", async (t) => {
  const dir = await mkdtemp(join(tmpdir(), "astra-pan-"))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const entry = join(dir, "scene.ts")
  await writeFile(entry, source("第 1 版"))
  const service = await serve(dir)
  t.after(service.close)
  const request = fetch
  const posts: number[] = []
  t.mock.method(globalThis, "fetch", async (path: string, init?: RequestInit) => {
    const response = await request(service.url + "/" + path, {
      ...init,
      headers: { ...init?.headers, origin: service.url },
    })
    if (path === "save") posts.push(response.status)
    return response
  })
  const errors: Layer[] = []
  const sync = new SyncClient({ onStatus() {}, onError: (_, backup) => errors.push(backup!) })
  const initial = await sync.fetchSnapshot()
  sync.accept(initial)
  assert.equal(await sync.fetchSnapshot(), initial)
  await writeFile(entry, source("第 2 版"))
  sync.markDirty(() => pan)
  await sync.latestSave
  assert.deepEqual(posts, [409, 200])
  const second = await sync.fetchSnapshot()
  assert.equal(sync.revision, second.revision)
  assert.equal(sync.code, initial.code)
  assert.notEqual(sync.code, second.code)
  assert.deepEqual(second.layer, pan)
  assert.equal(sync.dirty || sync.paused, false)
  sync.accept(second)
  const next = { ...pan, marks: [{ material: "air", at: [1, 1, 1] as [number, number, number] }] }
  sync.markDirty(() => next)
  await sync.latestSave
  await writeFile(entry, source("第 3 版"))
  const third = { ...next, cameras: [camera] }
  sync.markDirty(() => third)
  await sync.latestSave
  assert.deepEqual(posts, [409, 200, 200, 409, 200])
  assert.deepEqual((await sync.fetchSnapshot()).layer, third)
  assert.deepEqual(errors, [])
})

test("并发手修、其他窗口、相机增删或重试时再变化，仍保留本地备份且暂停", async (t) => {
  for (const fault of ["local", "remote", "layout", "again", "queued"]) {
    const original = { code: "a", revision: "a1", layer: {} }
    const current = {
      code: "b",
      revision: "b1",
      layer: fault === "remote" ? { cameras: [camera] } : {},
      cameraIds: [fault === "layout" ? "top" : "front"],
    }
    const errors: Layer[] = []
    const sync = new SyncClient({ onStatus() {}, onError: (_, backup) => errors.push(backup!) })
    sync.accept(original)
    const edit = { ...pan, changes: { door: { hidden: true } } }
    let layer = fault === "local" ? edit : pan
    let posts = 0
    const mock = t.mock.method(globalThis, "fetch", async (path: string) => {
      if (path === "snapshot") return Response.json(current)
      posts++
      if (fault === "queued" && posts === 2) {
        layer = edit
        sync.markDirty(() => layer)
        return Response.json({ ...current, layer: pan, revision: "b2" })
      }
      return Response.json({ error: "冲突" }, { status: 409 })
    })
    sync.markDirty(() => layer)
    await sync.latestSave
    assert.equal(posts, fault === "again" || fault === "queued" ? 2 : 1, fault)
    assert.deepEqual(errors, [layer], fault)
    assert(sync.dirty && sync.paused, fault)
    mock.mock.restore()
  }
})
