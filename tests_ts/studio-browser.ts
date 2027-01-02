import { fileURLToPath } from "node:url"
import assert from "node:assert/strict"
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { cli } from "./cli.ts"
import { gunzipSync } from "node:zlib"
import { launchBrowser } from "../src/server/render.ts"
import { coverExists, coverName, covers } from "../src/workspace/covers.ts"
import { loadDocument } from "../src/workspace/load.ts"
import { serve } from "../src/server/server.ts"
import { test, type TestContext } from "node:test"

async function projectDir(t: TestContext) {
  const dir = await mkdtemp(join(tmpdir(), "astra-browser-"))
  t.after(async () => {
    await rm(dir, { recursive: true, force: true })
    await rm(join(covers, coverName(join(dir, "scene.ts"))), { force: true })
    await rm(join(covers, coverName(join(dir, "tree", "scene.ts"))), { force: true })
  })
  return dir
}

async function openStudio(t: TestContext, dir: string, width = 1360, height = 880) {
  const service = await serve(dir)
  t.after(service.close)
  const browser = await launchBrowser()
  t.after(() => browser.close())
  const page = await browser.newPage({ viewport: { width, height } })
  page.setDefaultTimeout(12000)
  const errors: string[] = []
  page.on("pageerror", (e) => errors.push(e.message))
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text())
  })
  const ready = (timeout = 12000) =>
    page.waitForFunction(
      () =>
        document.body.dataset.result === "ok" &&
        document.querySelector("#save")?.textContent === "已同步" &&
        document.querySelector<HTMLElement>("#loading")?.hidden,
      null,
      { timeout },
    )
  const openScene = async () => {
    if (await page.locator("#left").isHidden()) await page.locator("#open-left").click()
  }
  await page.goto(service.url)
  await ready(60000) // 首次启动可能需要编译 WebGPU 管线
  return { page, ready, errors, openScene }
}

test("画布铺满窗口，底栏展开场景，属性只随左栏选择打开，折叠不修改工程", async (t) => {
  const dir = await projectDir(t)
  cli(["new", dir])
  const { page, errors, ready } = await openStudio(t, dir)
  const saves: string[] = []
  page.on("request", (req) => {
    if (req.method() === "POST" && new URL(req.url()).pathname === "/save") saves.push(req.url())
  })
  const left = page.locator("#left"),
    right = page.locator("#right")
  const panels = async (scene: boolean, properties: boolean) => {
    assert.equal(await left.isVisible(), scene, "场景面板")
    assert.equal(await right.isVisible(), properties, "属性面板")
    assert.equal(await page.locator("#open-left").getAttribute("aria-expanded"), String(scene))
  }
  const checkCanvas = async () => {
    const size = page.viewportSize()!
    const bounds = await page.locator("#stage canvas").boundingBox()
    assert.deepEqual(bounds, { x: 0, y: 0, ...size })
    const bar = await page.locator("#dock").boundingBox()
    assert(bar && bar.x > 0 && bar.x + bar.width < size.width)
    assert(bar.y > size.height * 0.75 && bar.y + bar.height < size.height)
    for (const id of [".brand", "#open-project", "#open-left", "#modes", "#new-camera", "#more"]) {
      const control = await page.locator("#dock " + id).boundingBox()
      assert(control && control.x >= bar.x && control.x + control.width <= bar.x + bar.width, id)
    }
  }

  assert.equal(await page.locator("header,footer,#open-right").count(), 0)
  const logo = page.locator("#dock > .brand:first-child")
  assert.equal(await logo.innerText(), "AstraCanvas")
  assert.equal(await logo.locator("svg,img").count(), 0)
  assert(await logo.evaluate((el) => Number(getComputedStyle(el).fontWeight) >= 700))
  await checkCanvas()
  await panels(false, false)
  await page.mouse.click(680, 440)
  await panels(false, false)
  await page.locator("#open-left").click()
  await panels(true, false)
  await page.locator('[data-part="tree"] .label').click()
  await panels(true, true)
  assert(await right.locator('[data-key="controls.height"]').isVisible())
  await page.locator("#close-right").click()
  await panels(true, false)
  await page.mouse.click(680, 440)
  await panels(true, false)
  await page.locator('#views [data-action="camera:main"]').click()
  await panels(true, true)
  assert(await right.locator('[data-key="name"]').isVisible())
  await page.locator("#close-left").click()
  await panels(false, true)
  await page.locator("#close-right").click()
  await panels(false, false)
  await page.locator('#modes [data-action="model"]').click()
  await ready()
  assert.equal(await page.locator('#modes [aria-pressed="true"]').getAttribute("data-action"), "model")
  await panels(false, false)
  await checkCanvas()

  await page.setViewportSize({ width: 390, height: 844 })
  await checkCanvas()
  await page.locator("#open-left").click()
  await panels(true, false)
  await page.locator('[data-part="tree"] .label').click()
  await panels(false, true)
  await page.locator("#open-left").click()
  await panels(true, false)
  await page.locator("#close-left").click()
  await panels(false, false)
  await ready()
  assert.deepEqual(saves, [])
  assert.deepEqual((await loadDocument(dir)).snapshot.layer, {})
  assert.deepEqual(errors, [])
})

test("工作台编辑、手修、跨视口、保存、脚本热更新与无头渲染", async (t) => {
  const dir = await projectDir(t)
  cli(["new", dir])
  const file = join(dir, "scene.ts")
  const source = await readFile(file, "utf8")
  const { page, errors, ready, openScene } = await openStudio(t, dir)
  const click = async (action: string) =>
    page
      .locator('[data-action="' + action + '"]')
      .first()
      .click()
  await openScene()
  await click("model")
  await page.locator('[data-part="arc"] .label').click()
  await click("pointTool")
  const dot = page.locator(".dot").nth(2)
  await dot.waitFor({ state: "visible" })
  const box = await dot.boundingBox()
  assert(box)
  const x = box.x + box.width / 2,
    y = box.y + box.height / 2
  // Panning across the selected point should leave its geometry alone.
  await page.mouse.move(x, y)
  await page.mouse.down({ button: "right" })
  await page.mouse.move(x - 32, y + 16, { steps: 3 })
  await page.mouse.up({ button: "right" })
  await ready()
  const pan = (await loadDocument(dir)).snapshot.layer
  assert(pan.cameras)
  assert.equal(pan.changes, undefined)
  await click("undo")
  await ready()
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + 62, y + 10, { steps: 4 })
  await page.mouse.up()
  await ready()
  const current = async () => (await loadDocument(dir)).snapshot.layer
  const points = async () => {
    const p = (await current()).changes?.arc
    assert(p && "points" in p && p.points)
    return p.points
  }
  const next = await points()
  assert(next[2][0] > 0)
  await page.mouse.wheel(0, 100)
  await page.waitForTimeout(300)
  await ready()
  const shifted = await points()
  assert.notEqual(next[2][2], shifted[2][2])
  await click("undo")
  await ready()
  assert.deepEqual((await points())[2], next[2])
  await click("redo")
  await ready()
  await click("voxel")
  await ready()
  await click("brush")
  const viewport = await page.locator(".frame").boundingBox()
  assert(viewport)
  await page.mouse.click(viewport.x + viewport.width / 2, viewport.y + viewport.height / 2)
  await ready()
  const marks = (await current()).marks
  assert(marks?.[0].owner)
  assert.equal(await page.evaluate(() => JSON.parse(document.body.dataset.stats!).recomputed), 0)
  await click("unmark:0")
  await ready()
  assert.equal((await current()).marks?.length, 0)
  await click("undo")
  await ready()
  await click("select")
  await page.locator("#close-right").click()
  await page.locator("#new-camera").click()
  await ready()
  const cameras = (await current()).cameras
  assert.equal(cameras?.length, 2)
  assert(await page.locator("#right").isHidden())
  await page.locator('#views [data-action="camera:' + cameras[1].id + '"]').click()
  await page.locator('[data-key="name"]').fill("二号机")
  await page.locator('[data-key="name"]').press("Enter")
  await ready()
  await page.locator("#close-right").click()
  await page.locator("#close-left").click()
  const resize = await page.locator(".grip").last().boundingBox()
  assert(resize)
  await page.mouse.move(resize.x + resize.width / 2, resize.y + resize.height / 2)
  await page.mouse.down()
  await page.mouse.move(resize.x - 40, resize.y - 65, { steps: 3 })
  await page.mouse.up()
  await ready()
  const rect = (await current()).cameras![1].rect
  assert(rect[2] < 0.5 && rect[3] < 1)
  await page
    .locator(".frame")
    .last()
    .hover({ position: { x: 12, y: 12 } })
  const tag = await page.locator(".tag").last().boundingBox()
  assert(tag)
  await page.mouse.move(tag.x + 10, tag.y + 10)
  await page.mouse.down()
  await page.mouse.move(tag.x + 30, tag.y + 36, { steps: 3 })
  await page.mouse.up()
  await ready()
  const moved = (await current()).cameras![1].rect
  assert(moved[0] > 0.5 && moved[1] > 0)
  assert(await page.locator("#right").isHidden())
  await openScene()
  await page.locator("#add").click()
  await click("insert:box")
  await ready()
  assert.equal((await current()).added?.[0].kind, "box")
  await click("model")
  await page.locator("#more").click()
  const download = page.waitForEvent("download")
  await page.locator('#options [data-action="export"]').click()
  assert((await download).suggestedFilename().endsWith("-model.png"))
  await page.reload()
  await ready()
  assert.equal(await page.locator(".frame").count(), 2)
  assert.equal((await current()).cameras?.[1].name, "二号机")
  assert.deepEqual(await readFile(file, "utf8"), source)
  await openScene()
  await writeFile(file, source.replace("初夏花园", "更新后的花园"))
  await page.locator("#title").filter({ hasText: "更新后的花园" }).waitFor()
  await ready()
  assert.deepEqual((await points())[2], shifted[2])
  assert.deepEqual((await current()).marks, marks)
  assert.deepEqual(errors, [])
  const out = join(dir, "test.png")
  const result = cli([
    "render",
    dir,
    "--camera",
    "all",
    "--out",
    out,
    "--width",
    "640",
    "--height",
    "360",
    "--pick",
    "0.25,0.5",
  ])
  const { pick } = JSON.parse(result)
  assert.equal(pick.camera, "main")
  assert(pick.file.endsWith("scene.ts"))
  assert(pick.instance)
  const buf = await readFile(out)
  assert.equal(buf.readUInt32BE(16), 640)
  assert.equal(buf.readUInt32BE(20), 360)
  assert(buf.length > 4096)
})

test("跨视口框选街区，自动落楼，编辑实例、撤销、重载和取消", async (t) => {
  const dir = await projectDir(t)
  const file = join(dir, "scene.ts")
  await writeFile(
    file,
    `import { defineBuilding } from "astra-canvas"
import block from "@/shared/architecture/modern/district"
import grove from "@/shared/nature/trees/grove"
export default defineBuilding({
  name: "街区试放",
  catalog: { block, grove },
  cameras: [
    { id: "top", name: "俯视", eye: [0, 120, 120], target: [0, 0, 0], ortho: 120, fov: 40, rect: [0, 0, 0.5, 1] },
    { id: "side", name: "侧视", eye: [120, 70, 120], target: [0, 0, 0], ortho: 120, fov: 40, rect: [0.5, 0, 0.5, 1] },
  ],
  build() {
    return [{ id: "ground", kind: "box", center: [0, -0.5, 0], size: [120, 1, 120], fill: "grass" }]
  },
})`,
  )
  const { page, errors, ready, openScene } = await openStudio(t, dir, 1500, 910)
  await openScene()
  const start = async () => {
    const box = await page.locator(".frame").first().boundingBox()
    assert(box)
    await page.mouse.move(box.x + box.width * 0.44, box.y + box.height * 0.57)
    await page.mouse.down()
    await page.mouse.move(box.x + box.width * 0.8, box.y + box.height * 0.8, { steps: 4 })
    assert.equal(await page.locator(".parcel").count(), 2)
  }
  await page.locator('#tools [data-action="draw:block"]').click()
  await start()
  const label = await page.locator(".parcel").first().textContent()
  assert.match(label!, /\d+ × \d+ 格/)
  await page.mouse.up()
  await ready()
  const after = await loadDocument(dir)
  const site = after.snapshot.layer.placements?.[0]
  assert(site)
  assert.deepEqual(site.params && [site.params.width, site.params.depth], label!.match(/\d+/g)!.map(Number))
  assert.equal(site.design, "block")
  assert(after.instances.has(site.id + "/lot-0-0"))
  const selectSite = async () => {
    await openScene()
    await page.locator('[data-part="' + site.id + '"] .label').click()
  }
  await selectSite()
  const floors = page.locator('[data-key="controls.floors"]')
  await floors.fill("7")
  await floors.press("Enter")
  await ready()
  const stats = await page.evaluate(() => JSON.parse(document.body.dataset.stats!))
  assert(stats.recomputed > 0 && stats.recomputed < stats.parts)
  assert.equal((await loadDocument(dir)).instances.get(site.id)?.params.floors, 7)
  await page.locator('[data-action="undo"]').click()
  await ready()
  assert.equal((await loadDocument(dir)).instances.get(site.id)?.params.floors, 17)
  await page.locator('[data-action="redo"]').click()
  await ready()
  await page.reload()
  await ready()
  await selectSite()
  assert.equal(await floors.inputValue(), "7")
  const opened = page.context().waitForEvent("page")
  await page.locator('[data-action="inspect-branch"]').click()
  const trial = await opened
  await trial.waitForFunction(() => document.body.dataset.result === "ok")
  assert(await trial.locator("#right").isHidden())
  await trial.locator("#open-left").click()
  await trial.locator('[data-part="$root"] .label').click()
  const field = trial.locator('[data-key="controls.floors"]')
  assert.equal(await field.inputValue(), "17")
  await field.fill("15")
  await field.press("Enter")
  await trial.locator("#loading").waitFor({ state: "hidden" })
  await trial.close()
  assert.equal((await loadDocument(dir)).instances.get(site.id)?.params.floors, 7)
  await page.locator("#add").click()
  await page.locator('#creation [data-action="draw:grove"]').click()
  await start()
  await page.keyboard.press("Escape")
  await page.mouse.up()
  assert.equal(await page.locator(".parcel").count(), 0)
  await selectSite()
  await page.locator("#remove").click()
  await ready()
  assert.equal((await loadDocument(dir)).snapshot.layer.placements!.length, 0)
  assert.deepEqual(errors, [])
})

test("工程文件与只显示从当前实例往返，保留隐藏状态与相机，单独试验仍用建筑默认参数", async (t) => {
  const dir = await projectDir(t)
  cli(["new", dir])
  const layer = { changes: { tree: { hidden: true, controls: { height: 23 } } } }
  const saved = JSON.stringify(layer)
  await writeFile(join(dir, "edits.json"), saved)
  const { page, errors, ready, openScene } = await openStudio(t, dir, 1360, 840)
  await openScene()
  const stats = () => page.evaluate(() => JSON.parse(document.body.dataset.stats!))
  const original = await stats()
  const hidden = page.locator('[data-part="tree"]')
  await hidden.locator(".solo").click()
  await ready()
  assert.equal(await page.locator("body").getAttribute("data-solo"), "tree")
  assert.equal((await stats()).parts, 1)
  assert.equal(await page.locator('[data-key="controls.height"]').inputValue(), "23")
  assert(await page.locator("#right").isVisible())
  await page.locator(".source-link").first().click()
  await page.waitForFunction(() => document.querySelector("#file-code")?.textContent?.includes("fills.tree"))
  assert.equal(await page.locator("#filename").textContent(), "./tree/scene.ts")
  await page.locator("#filter-files").fill("shape")
  assert.equal(await page.locator("#sources button").count(), 1)
  await page.locator("#close-files").click()
  await page.locator('[data-action="model"]').click()
  await page.locator('[data-action="voxel"]').click()
  await ready()
  await page.keyboard.press("Escape")
  await ready()
  assert.equal((await stats()).parts, original.parts)
  assert.equal((await stats()).recomputed, 0)
  assert.equal(await hidden.locator(".eye").getAttribute("title"), "显示")
  await hidden.locator(".eye").click({ modifiers: ["Shift"] })
  await ready()
  await page.locator("#solo-bar").click()
  await ready()
  await page.locator("#files").click()
  await page.locator("#sources button").filter({ hasText: "樱树" }).click()
  await page.locator("#references button").filter({ hasText: "只显示" }).click()
  await ready()
  await page.locator('[data-part="tree"] [data-action="toggle"]').click()
  await page.locator('[data-part="tree/crown"] .solo').click()
  await ready()
  assert.equal(await page.locator("body").getAttribute("data-solo"), "tree/crown")
  assert.equal(new URL(page.url()).searchParams.get("solo"), "tree/crown")
  await page.reload()
  await ready()
  assert.equal(await page.locator("body").getAttribute("data-solo"), "tree/crown")
  assert(await page.locator("#right").isHidden())
  await page.keyboard.press("Escape")
  await ready()
  assert.equal(new URL(page.url()).searchParams.has("solo"), false)
  assert.equal(await readFile(join(dir, "edits.json"), "utf8"), saved)
  assert.deepEqual(errors, [])
})

test("从底栏和工程文件切换建筑，子工程能独立编辑，返回后父工程保持原样", async (t) => {
  const dir = await projectDir(t)
  cli(["new", dir])
  const { page, ready, errors, openScene } = await openStudio(t, dir)
  // 打开建筑后自动截取并保存封面
  await page.waitForTimeout(400)
  assert.equal(await coverExists(coverName(join(dir, "scene.ts"))), true)
  const root = page.url()
  const picker = page.locator("#project-picker")
  const input = page.locator("#project-search")
  await page.locator("#open-project").click()
  await picker.locator('[data-folder="@/projects/worlds"]').click()
  await page.locator('[data-project="@/projects/worlds/atlas"]').waitFor()
  // 验证补全封面按钮已挂载且目录卡片宽对齐无错位
  await picker.locator("#fill-covers").waitFor()
  // 层级浏览器默认只展示当前层级，不会把共享素材全摊开在 DOM 里
  assert.equal(await picker.locator('[data-project="@/shared/architecture/modern/helix-tower"]').count(), 0)
  await picker.locator('[data-group="library"]').click()
  await picker.locator('[data-folder="@/shared/architecture"]').click()
  await picker.locator('[data-folder="@/shared/architecture/modern"]').click()
  await picker.locator('[data-project="@/shared/architecture/modern/helix-tower"]').waitFor()
  await input.fill("樱树")
  await picker
    .locator("button[data-project]")
    .filter({ hasText: join(dir, "tree") })
    .click()
  await page.waitForURL("**/p/*/")
  await ready()
  const child = page.url()
  assert.match(await page.title(), /樱树/)
  await openScene()
  await page.locator("#files").click()
  await page.waitForFunction(() => document.querySelector("#file-code")?.textContent?.includes("fills.tree"))
  assert.equal(await page.locator("#filename").textContent(), "./scene.ts")
  await page.locator("#close-files").click()
  await page.locator('[data-part="$root"] .label').click()
  const height = page.locator('[data-key="controls.height"]')
  await height.fill("19")
  await height.press("Enter")
  await page.keyboard.press("Control+o")
  await input.fill(join(dir, "scene.ts"))
  await input.press("Enter")
  await page.waitForURL(root)
  await ready()
  assert.match(await page.title(), /初夏花园/)
  assert.equal(
    JSON.parse(await readFile(join(dir, "tree", "edits.json"), "utf8")).changes.$root.controls.height,
    19,
  )
  assert.deepEqual((await loadDocument(dir)).snapshot.layer, {})
  await page.goBack()
  await ready()
  assert.equal(page.url(), child)
  assert(await picker.isHidden())
  await page.goForward()
  await ready()
  await openScene()
  await page.locator("#files").click()
  await page.locator("#sources button").filter({ hasText: "樱树" }).click()
  await page.locator("#references button").filter({ hasText: "独立打开" }).click()
  await page.waitForURL(child)
  await ready()
  await openScene()
  await page.locator('[data-part="$root"] .label').click()
  assert.equal(await height.inputValue(), "19")
  assert.deepEqual(errors, [])
})

test("打开失败和保存冲突均保留当前作品与未写入的修改", async (t) => {
  const dir = await projectDir(t)
  cli(["new", dir])
  const { page, openScene } = await openStudio(t, dir, 390, 844)
  const url = page.url()
  const picker = page.locator("#project-picker")
  const message = page.locator("#project-error")
  await page.locator("#open-project").click()
  await page.locator("#project-search").fill("./不存在")
  await page.locator("#project-open").click()
  await message.filter({ hasText: "找不到建筑入口" }).waitFor()
  assert.equal(page.url(), url)
  await page.keyboard.press("Escape")
  await picker.waitFor({ state: "hidden" })
  await openScene()
  await page.route("**/save", (route) => route.fulfill({ status: 409, json: { error: "其他窗口已修改作品" } }))
  await page.locator('[data-part="tree"] .label').click()
  const height = page.locator('[data-key="controls.height"]')
  await height.fill("22")
  await height.press("Enter")
  await page.keyboard.press("Control+o")
  await picker.locator('[data-folder="@/projects/showcase"]').click()
  await page.locator('[data-project="@/projects/showcase/landscape-town"]').click()
  await message.filter({ hasText: "未保存" }).waitFor()
  assert.equal(page.url(), url)
  await page.keyboard.press("Escape")
  await picker.waitFor({ state: "hidden" })
  assert.equal(await height.inputValue(), "22")
  assert.equal(await page.locator("#notice button").textContent(), "下载修改")
  assert.deepEqual((await loadDocument(dir)).snapshot.layer, {})
})

async function hasJavaResources() {
  const { javaResources } = await import("../src/java/resources.ts")
  try {
    await javaResources()
    return true
  } catch (e) {
    if ((e as Error).message.includes("未找到 Java 资源")) return false
    throw e
  }
}

test("Java 视图缺少绑定时留空，选材写回子建筑，外部修改刷新且不影响创作材质", async (t) => {
  if (!(await hasJavaResources())) return t.skip("本机没有可选 Java 资源")
  const dir = await projectDir(t)
  cli(["new", dir])
  const { page, errors, ready } = await openStudio(t, dir)
  const file = join(dir, "tree", "java.json")
  const stats = () => page.evaluate(() => JSON.parse(document.body.dataset.stats!))
  const before = await page.locator("#stats").textContent()
  await page.locator('#modes [data-action="java"]').click()
  await page.waitForFunction(() => document.body.dataset.stats?.includes("unbound"))
  await ready()
  assert.equal((await stats()).bound, 0)
  assert.equal((await stats()).recomputed, 0)
  const total = (await stats()).unbound
  assert(total > 50)
  const row = page.locator('#java-materials [data-file="./tree/scene.ts"][data-key="wood"]')
  await page.locator("#java-link").click()
  await row.click()
  await page.locator("#java-search").fill("栅栏")
  const choice = page.locator('#java-blocks [data-id="minecraft:oak_fence"]')
  await choice.click()
  assert.match((await choice.locator("img").getAttribute("src"))!, /^data:image\/png/)
  assert.equal(await page.locator('#java-states [data-property="east"]').inputValue(), "")
  await page.locator("#java-bind").click()
  await page.locator("#java-message").filter({ hasText: "已绑定" }).waitFor()
  await page.keyboard.press("Escape")
  await page.locator("#java-picker").waitFor({ state: "hidden" })
  await page.waitForFunction(() => JSON.parse(document.body.dataset.stats!).bound > 0)
  const bound = (await stats()).bound
  assert.equal((await stats()).unbound, total - bound)
  assert.deepEqual(JSON.parse(await readFile(file, "utf8")), { wood: "minecraft:oak_fence" })
  await page.reload()
  await ready()
  assert.equal(await page.locator("#stats").textContent(), before)
  await page.locator('#modes [data-action="java"]').click()
  await ready()
  assert.equal((await stats()).bound, bound)
  await writeFile(file, "{}")
  await page.waitForFunction(() => JSON.parse(document.body.dataset.stats!).bound === 0)
  assert.equal((await stats()).recomputed, 0)
  await page.locator("#java-link").click()
  await row.click()
  await page.locator("#java-search").fill("oak_stairs")
  await page.locator('#java-blocks [data-id="minecraft:oak_stairs"]').click()
  await page.locator('#java-states [data-property="facing"]').selectOption("west")
  await page.locator("#java-bind").click()
  await page.locator("#java-message").filter({ hasText: "已绑定" }).waitFor()
  assert.deepEqual(JSON.parse(await readFile(file, "utf8")), { wood: "minecraft:oak_stairs[facing=west]" })
  await page.locator("#java-unbind").click()
  await page.locator("#java-message").filter({ hasText: "已解除" }).waitFor()
  await page.locator("#java-close").click()
  await ready()
  assert.deepEqual(JSON.parse(await readFile(file, "utf8")), {})
  await page.locator('#modes [data-action="voxel"]').click()
  await ready()
  assert.equal(await page.locator("#stats").textContent(), before)
  assert.deepEqual((await loadDocument(dir)).snapshot.layer, {})
  assert.deepEqual(errors, [])
})

test("从更多菜单导出 .schem，遵守隐藏、只显示和单独试验，保留原工程", async (t) => {
  if (!(await hasJavaResources())) return t.skip("本机没有可选 Java 资源")
  const dir = await projectDir(t)
  cli(["new", dir])
  const edits = JSON.stringify({ changes: { tree: { hidden: true } } })
  await writeFile(join(dir, "edits.json"), edits)
  await writeFile(join(dir, "java.json"), JSON.stringify({ gold: "minecraft:gold_block" }))
  await writeFile(join(dir, "tree", "java.json"), JSON.stringify({ wood: "minecraft:cherry_log" }))
  const { page, ready, errors, openScene } = await openStudio(t, dir)
  const root = page.url()
  const modes = page.locator("#modes [aria-pressed=true]")
  const status = page.locator("#schem-status")
  async function exportScene(name: string) {
    const mode = await modes.getAttribute("data-action")
    await page.locator("#more").click()
    const [download, reply] = await Promise.all([
      page.waitForEvent("download"),
      page.waitForResponse("**/java/schem"),
      page.locator('#options [data-action="export-schem"]').click(),
    ])
    assert.equal(reply.status(), 200)
    assert.equal(download.suggestedFilename(), name)
    const nbt = gunzipSync(await readFile(await download.path()))
    assert.equal(nbt[0], 10)
    assert(nbt.includes("Schematic"))
    const count = Number(await reply.headerValue("X-Astra-Blocks"))
    assert(count > 0)
    assert(Number(await reply.headerValue("X-Astra-Unbound")) > 0)
    assert.match((await status.textContent())!, /格未绑定，已留空/)
    assert.equal(await modes.getAttribute("data-action"), mode)
    return { nbt, count }
  }

  const garden = await exportScene("初夏花园.schem")
  assert(garden.nbt.includes("minecraft:gold_block"))
  assert(!garden.nbt.includes("minecraft:cherry_log"))
  await openScene()
  await page.locator('[data-part="tree"] .solo').click()
  await ready()
  await page.locator('#modes [data-action="java"]').click()
  await ready()
  const tree = await exportScene("初夏花园-tree.schem")
  assert(!tree.nbt.includes("minecraft:gold_block"))
  assert(tree.nbt.includes("minecraft:cherry_log"))
  assert.equal(tree.count, await page.evaluate(() => JSON.parse(document.body.dataset.stats!).bound))
  assert.equal(await page.locator("body").getAttribute("data-solo"), "tree")

  await page.goto(root + "?subtree=tree&mode=model")
  await page.waitForFunction(() => document.body.dataset.result === "ok")
  await openScene()
  await page.locator('[data-part="$root"] .label').click()
  const height = page.locator('[data-key="controls.height"]')
  await height.fill("24")
  await height.press("Enter")
  const trial = await exportScene("樱树.schem")
  assert(trial.count > tree.count)
  assert.equal(await height.inputValue(), "24")
  assert.equal(await readFile(join(dir, "edits.json"), "utf8"), edits)
  assert.deepEqual(errors, [])
})

test("预设机位避开底栏，旋转后可用 Home 和菜单回到原构图", async (t) => {
  const dir = await projectDir(t)
  await writeFile(join(dir, "scene.ts"), `
    export default {
      name: "满幅图板", environment: "ink",
      build: () => [{ id: "card", kind: "box", center: [0, 0, 0], size: [24, 1, 16], fill: "porcelain" }],
      cameras: [{ id: "top", name: "全景", eye: [0, 25, 0.0001], target: [0, 0, 0],
        fov: 45, ortho: 16.3, fitAspect: 1.5, avoidPanels: true, rect: [0, 0, 1, 1] }],
    }
  `)
  const { page, ready, errors, openScene } = await openStudio(t, dir)
  const card = async () => page.evaluate(() => {
    const canvas = document.querySelector<HTMLCanvasElement>("#stage canvas")!
    const tmp = document.createElement("canvas")
    tmp.width = canvas.width
    tmp.height = canvas.height
    const ctx = tmp.getContext("2d")!
    ctx.drawImage(canvas, 0, 0)
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data
    let left = canvas.width, bottom = canvas.height
    for (let p = 0; p < pixels.length; p += 4) {
      if (pixels[p] < 120) continue
      const idx = p / 4
      left = Math.min(left, idx % canvas.width)
      const row = Math.floor(idx / canvas.width)
      bottom = Math.min(bottom, canvas.height - 1 - row)
    }
    return { left, bottom, margin: canvas.height - document.getElementById("dock")!.getBoundingClientRect().top }
  })
  const start = await card()
  assert(start.left < 200 && start.bottom > start.margin && start.bottom < start.margin + 30)
  await openScene()
  await page.waitForFunction(() => !document.getElementById("left")!.hidden)
  await page.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))))
  const left = await page.locator("#left").boundingBox()
  assert(left && (await card()).left > left.x + left.width)
  await page.locator("#close-left").click()
  await page.mouse.move(680, 410)
  await page.mouse.down()
  await page.mouse.move(821, 496, { steps: 3 })
  await page.mouse.up()
  await page.keyboard.press("Home")
  await ready()
  const camera = async () => (await loadDocument(dir)).project.scene.cameras[0]
  assert.deepEqual((await camera()).eye, [0, 25, 0.0001])
  await page.keyboard.press("Control+z")
  await ready()
  assert.notDeepEqual((await camera()).eye, [0, 25, 0.0001])
  await page.locator("#more").click()
  await page.locator('[data-action="home"]').click()
  await ready()
  assert.deepEqual((await camera()).eye, [0, 25, 0.0001])
  assert.deepEqual(errors, [])
})

const cameraSource = `
  const lens = (ortho) => ({
    id: "view", name: "全景", eye: [0, 300, 0.0001], target: [0, 0, 0],
    fov: 42, ortho, fitAspect: 1.5, avoidPanels: true, rect: [0, 0, 1, 1]
  })
  const island = {
    name: "小岛", cameras: [lens(11)],
    build: () => [{kind: "box", id: "chip", center: [0, 0, 0], size: [5, 1, 5], fill: "porcelain"}]
  }
  export default {
    name: "近岸", environment: "ink", cameras: [lens(80)],
    build({place}) {
      if (typeof document !== "undefined") {
        const data = document.body.dataset
        data.builds = String(Number(data.builds ?? 0) + 1)
      }
      return [
        place("islet", island, { transform: { translate: [47, 0, 0] } }),
        {kind: "box", id: "origin", center: [0, 0, 0], size: [4, 1, 4], fill: "porcelain"}
      ]
    }
  }
`

test("相机撤销不重新展开场景，拖动中按 Home 不锁死，搜索后点击画布可滚轮定位和聚焦", async (t) => {
  const dir = await projectDir(t)
  const file = join(dir, "scene.ts")
  await writeFile(file, cameraSource)
  const { page, ready, errors, openScene } = await openStudio(t, dir)
  let saves = 0
  page.on("request", (r) => {
    if (r.url().endsWith("/save")) saves++
  })
  const press = async (key: string) => {
    await page.keyboard.press(key)
    await ready()
  }
  await press("Home")
  assert.equal(saves, 0)
  await page.mouse.move(620, 350)
  await page.mouse.down()
  await page.mouse.move(700, 420, { steps: 3 })
  await page.keyboard.press("Home")
  await page.mouse.up()
  await ready()
  await press("Control+z")
  assert.equal((await loadDocument(dir)).snapshot.layer.cameras, undefined)
  await press("Control+Shift+z")
  assert.notDeepEqual((await loadDocument(dir)).project.scene.cameras[0].eye, [0, 300, 0.0001])
  await press("Home")
  assert.equal(await page.locator("body").getAttribute("data-builds"), "1")
  await openScene()
  await page.locator("#query").fill("chip")
  await writeFile(file, cameraSource.replace("近岸", "远岸"))
  await page.locator("#title").filter({ hasText: "远岸" }).waitFor()
  await ready()
  // 展开左栏后，靠右边缘的小岛位于这里。若按画布中心放大，它会离开视口。
  const saved = page.waitForResponse((r) => r.url().endsWith("/save"))
  await page.mouse.move(1246, 405)
  await page.mouse.wheel(0, -200)
  await saved
  await page.mouse.click(1246, 405)
  assert.match((await page.locator("#location").textContent()) ?? "", /islet\/chip/)
  await press("f")
  assert.equal(await page.locator("#query").inputValue(), "chip")
  assert.equal((await loadDocument(dir)).project.scene.cameras[0].target[0], 47)
  await press("s")
  assert.equal(new URL(page.url()).searchParams.get("solo"), "islet/chip")
  await writeFile(file, cameraSource.replace("近岸", "海岸").replace('"chip"', '"shore"'))
  await page.locator("#title").filter({ hasText: "海岸" }).waitFor()
  await ready()
  assert.equal(new URL(page.url()).searchParams.has("solo"), false)
  await page.locator("#query").fill("")
  assert.equal(await page.locator("#tree .row.on").getAttribute("data-part"), "islet")
  assert.deepEqual(errors, [])
})

test("全图和局部分别记住画框与镜头，局部保留热更新取景，Home 识别子树的同名相机", async (t) => {
  const dir = await projectDir(t)
  const file = join(dir, "scene.ts")
  await writeFile(file, cameraSource)
  const { page, ready, errors, openScene } = await openStudio(t, dir)
  const field = (key: string) => page.locator('[data-key="' + key + '"]')
  const change = async (key: string, value: string) => {
    await field(key).fill(value)
    await field(key).press("Enter")
  }
  const solo = async () => {
    await page.locator('[data-part="islet"] .solo').click()
    await ready()
  }
  await openScene()
  await page.locator("#views button").click()
  await change("rect.2", "92")
  await change("ortho", "55")
  await ready()
  const saved = await readFile(join(dir, "edits.json"), "utf8")
  await solo()
  await page.locator("#new-camera").click()
  await change("name", "局部副镜")
  await change("ortho", "12")
  await page.locator('#tools [data-action="maximize"]').click()
  const before = await page.locator("#stats").textContent()
  await writeFile(file, cameraSource.replace("近岸", "远岸").replace("[5, 1, 5]", "[7, 1, 7]"))
  await page.locator("#title").filter({ hasText: "远岸" }).waitFor()
  await ready()
  assert.equal(await field("ortho").inputValue(), "12")
  const changed = await page.locator("#stats").textContent()
  assert.notEqual(changed, before)
  await page.keyboard.press("Escape")
  await ready()
  assert.equal(await page.locator(".frame").count(), 1)
  assert.equal(await field("ortho").inputValue(), "55")
  assert.equal(await field("rect.2").inputValue(), "92")
  await solo()
  assert.equal(await page.locator(".frame.active.full .tag").textContent(), "局部副镜")
  assert.equal(await page.locator("#stats").textContent(), changed)
  const stats = JSON.parse((await page.locator("body").getAttribute("data-stats"))!)
  assert.equal(stats.recomputed + stats.meshed, 0)
  assert.equal(await readFile(join(dir, "edits.json"), "utf8"), saved)
  await page.keyboard.press("Home")
  await ready()
  assert.equal(new URL(page.url()).searchParams.has("solo"), false)
  const [camera] = (await loadDocument(dir)).project.scene.cameras
  assert.equal(camera.ortho, 80)
  assert.deepEqual(camera.rect, [0, 0, 0.92, 1])
  await page.goto(page.url() + "?subtree=islet")
  await page.waitForFunction(() => document.body.dataset.result === "ok")
  await openScene()
  await page.locator("#views button").click()
  await change("ortho", "25")
  await page.keyboard.press("Home")
  assert.equal(await field("ortho").inputValue(), "11")
  assert.deepEqual(errors, [])
})
test("不同脚本版本共用体素缓存，标题更新保留全图，辅助文件与色卡修改局部生效", async (t) => {
  const dir = await projectDir(t)
  const main = join(dir, "scene.ts")
  const helper = join(dir, "tint.ts")
  await mkdir(join(dir, "wing"))
  await writeFile(helper, 'export const tint = "gold"')
  await writeFile(
    join(dir, "wing", "scene.ts"),
    `
    import { tint } from "../tint.ts"
    export default {
      name: "翼",
      fills: { mark: { name: "翼标", preview: "gold", apply: () => tint } },
      build: () => [{ kind: "box", id: "mark", center: [4,4,4], size: [8,8,8], fill: "mark" }]
    }
  `,
  )
  const start = `
    import wing from "./wing"
    export default {
      name: "初稿",
      namespace: "courtyard",
      palette: { ink: { name: "墨", color: "#003377", glow: 0.5 } },
      cameras: [{id:"front",name:"全景",eye:[36,4,110],target:[36,4,4],fov:40,ortho:54,rect:[0,0,1,1]}],
      build: ({ place }) => [
        place("near", wing),
        { kind: "box", id: "far", center: [68,4,4], size: [8,8,8], fill: "ink" }
      ]
    }
  `
  await writeFile(main, start)
  const { page, ready, errors } = await openStudio(t, dir, 1000, 600)
  const frame = async () =>
    page.evaluate(() => ({
      image: document.querySelector("canvas")!.toDataURL(),
      stats: JSON.parse(document.body.dataset.stats!),
    }))
  const fresh = await frame()
  assert.equal(fresh.stats.recomputed, 2)
  async function reload(file: string, code: string) {
    await page.evaluate(() => {
      delete document.body.dataset.stats
    })
    await writeFile(file, code)
    await page.waitForFunction(() => document.body.dataset.stats)
    await ready()
    return frame()
  }
  const text = start.replace("初稿", "终稿")
  const title = await reload(main, text)
  assert.equal(title.image, fresh.image)
  assert.deepEqual(title.stats, { parts: 2, recomputed: 0, chunks: 2, changed: 0, meshed: 0 })
  const recolored = await reload(helper, 'export const tint = "rock"')
  assert.notEqual(recolored.image, fresh.image)
  assert.deepEqual(recolored.stats, { parts: 2, recomputed: 1, chunks: 2, changed: 1, meshed: 1 })
  const painted = text.replace("#003377", "#ff6677")
  const palette = await reload(main, painted)
  assert.notEqual(palette.image, recolored.image)
  assert.deepEqual(palette.stats, { parts: 2, recomputed: 0, chunks: 2, changed: 0, meshed: 1 })
  const renamed = await reload(main, painted.replace('namespace: "courtyard",', ""))
  assert.equal(renamed.image, palette.image)
  assert.deepEqual(renamed.stats, { parts: 2, recomputed: 1, chunks: 2, changed: 1, meshed: 1 })
  assert.deepEqual(errors, [])
})
test("旧的百万格远景提供找回入口，不在启动时覆盖视角，连续滚轮退远仍可看见作品", async (t) => {
  const dir = await projectDir(t)
  await writeFile(join(dir, "scene.ts"), cameraSource)
  const file = join(dir, "edits.json")
  const original = JSON.stringify({
    cameras: [
      {
        id: "view",
        name: "全景",
        fov: 43,
        ortho: 1e6,
        fitAspect: 1.47,
        rect: [0, 0, 1, 1],
        eye: [-167082.85, 22581.62, -126342.01],
        target: [-166371.24, 21317.13, -127476.75],
      },
    ],
    changes: { origin: { fill: "gold" } },
  })
  await writeFile(file, original)
  const { page, errors, ready } = await openStudio(t, dir)
  const recover = page.getByRole("button", { name: "找回作品" })
  await recover.waitFor()
  assert.equal(await readFile(file, "utf8"), original)
  await recover.click()
  await ready()
  await recover.waitFor({ state: "hidden" })
  const camera = async () => (await loadDocument(dir)).project.scene.cameras[0]
  assert((await camera()).ortho! < 100)
  const save = page.waitForResponse((r) => r.url().endsWith("/save"))
  await page.locator(".frame").evaluate((el) => {
    for (let i = 0; i < 60; i++)
      el.dispatchEvent(new WheelEvent("wheel", { clientX: 550, clientY: 370, deltaY: 200, cancelable: true }))
  })
  await save
  await ready()
  assert((await camera()).ortho! < 700)
  assert(await recover.isHidden())
  assert.deepEqual(JSON.parse(await readFile(file, "utf8")).changes, JSON.parse(original).changes)
  assert.deepEqual(errors, [])
})

test("从路口拉出道路、吸附另一端，修改中心线后重载仍跟随路口", async (t) => {
  const dir = await projectDir(t)
  await writeFile(
    join(dir, "scene.ts"),
    `
    import { defineBuilding, junction } from "astra-canvas"
    export default defineBuilding({
      name: "桥头", selection: "west",
      cameras: [{ id: "main", name: "全景", eye: [0,80,48], target: [0,0,0], ortho: 64, fov: 35, rect: [0,0,1,1] }],
      build: () => [junction("west", [-16,1,0]), junction("east", [16,3,0])],
    })
  `,
  )
  const { page, ready, errors, openScene } = await openStudio(t, dir, 1500, 900)
  await openScene()
  const center = async (selector: string) => {
    const box = await page.locator(selector).boundingBox()
    assert(box, selector)
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
  }
  const drag = async (selector: string, dest: { x: number; y: number }) => {
    const start = await center(selector)
    await page.mouse.move(start.x, start.y)
    await page.mouse.down()
    await page.mouse.move(dest.x, dest.y, { steps: 5 })
    await page.mouse.up()
    await ready()
  }
  await page.locator('[data-part="west"] .label').click()
  await page.locator('[data-port="1"]').waitFor()
  await drag('[data-port="1"]', { x: 764, y: 465 })
  const initial = (await loadDocument(dir)).snapshot.layer.added?.[0]
  assert(initial?.kind === "road")
  assert.equal(initial.start?.junction, "west")
  assert.equal(initial.start?.side, "east")
  assert.equal(initial.points[1][1], 1)
  await page.locator('[data-port="7"]').waitFor()
  await drag('[data-dot="1"]', await center('[data-port="7"]'))
  const route = async () => {
    const p = (await loadDocument(dir)).index.get(initial.id)?.part
    assert(p?.kind === "road")
    return p
  }
  assert.deepEqual((await route()).points, [
    [-12, 1, 0],
    [12, 3, 0],
  ])
  assert.equal((await route()).end?.side, "west")
  await page.locator('[data-action="add-point"]').click()
  await ready()
  await page.locator('#modes [data-action="model"]').click()
  await drag('[data-dot="1"]', { x: 750, y: 575 })
  const bend = (await route()).points[1]
  assert.equal(bend[1], 2)
  assert(bend[2] > 5)
  await page.reload()
  await ready()
  await openScene()
  await page.locator('[data-part="east"] .label').click()
  await page.locator('[data-port="7"]').waitFor()
  await drag('[data-dot="0"]', { x: 1000, y: 484 })
  const moved = await route()
  assert(moved.points[2][2] > 0)
  assert.deepEqual(moved.points[1], bend)
  await page.locator('[data-action="undo"]').click()
  await ready()
  assert.deepEqual((await route()).points[2], [12, 3, 0])
  assert.deepEqual(errors, [])
})

test("画出平原轮廓后补画河道，保存、撤销与取消不动原稿", async (t) => {
  const dir = await projectDir(t)
  await writeFile(
    join(dir, "scene.ts"),
    `
    import { defineBuilding } from "astra-canvas"
    export default defineBuilding({
      name: "地块",
      cameras: [{ id: "main", name: "全景", eye: [0,80,48], target: [0,0,0], ortho: 64, fov: 35, rect: [0,0,1,1] }],
      build: () => [{kind:"box", id:"tree", fill:"wood", size:[2,4,2], center:[0,2,0]}],
    })
  `,
  )
  const { page, ready, errors, openScene } = await openStudio(t, dir, 1500, 900)
  await openScene()
  await page.locator("#add").click()
  await page.locator('[data-action="insert:terrain"]').click()
  for (const [x, y] of [
    [420, 220],
    [1020, 220],
    [1020, 660],
    [420, 660],
  ])
    await page.mouse.click(x, y)
  await page.keyboard.press("Enter")
  await ready()
  const initial = (await loadDocument(dir)).snapshot.layer.added?.[0]
  assert(initial?.kind === "terrain")
  assert.equal(initial.features[0].points.length, 4)
  const land = async () => {
    const p = (await loadDocument(dir)).index.get(initial.id)?.part
    assert(p?.kind === "terrain")
    return p
  }
  await page.locator('[data-action="sketch:river"]').click()
  await page.mouse.click(640, 180)
  await page.mouse.click(700, 480)
  await page.mouse.dblclick(620, 710)
  await ready()
  const bank = (await land()).features[1]
  assert(bank?.kind === "river")
  assert.equal(bank.points.length, 3)
  await page.locator('[data-action="sketch:lake"]').click()
  await page.mouse.click(625, 330)
  await page.keyboard.press("Escape")
  assert.equal((await land()).features.length, 2)
  await page.locator('[data-action="undo"]').click()
  await ready()
  assert.deepEqual((await land()).features, initial.features)
  await page.locator('[data-action="redo"]').click()
  await ready()
  await page.reload()
  await ready()
  assert.deepEqual((await land()).features[1], bank)
  assert.deepEqual(errors, [])
})

test("从素材库放置作品内共享设计，保留脚本、撤销和重做，刷新后仍可编辑", async (t) => {
  const dir = await projectDir(t)
  cli(["new", dir])
  const original = await readFile(join(dir, "scene.ts"), "utf8")
  const { page, errors, ready, openScene } = await openStudio(t, dir)
  const picker = page.locator("#project-picker")
  const wheel = "@/projects/worlds/atlas/islands/wheel"
  const row = picker.locator('[data-project="@/projects/worlds/atlas/islands/wheel"]')
  await page.locator("#open-project").click()
  await picker.locator('[data-folder="@/projects/worlds"]').click()
  await picker.locator('[data-owner="@/projects/worlds/atlas"]').click()
  await picker.locator('[data-project="@/projects/worlds/atlas/precinct"]').waitFor()
  assert.equal(await picker.locator('[data-place="@/projects/worlds/atlas/precinct"]').count(), 0)
  // 顺着目录再往下展开 islands 子目录才能看到摩天轮
  await picker.locator('[data-owner="@/projects/worlds/atlas/islands"]').click()
  await row.waitFor()
  await page.keyboard.press("Escape")
  await openScene()
  await page.locator("#add").click()
  await page.locator('#creation [data-action="library"]').click()
  await picker.locator('[data-folder="@/projects"]').click()
  await picker.locator('[data-folder="@/projects/worlds"]').click()
  await picker.locator('[data-folder="@/projects/worlds/atlas"]').click()
  await picker.locator('[data-folder="@/projects/worlds/atlas/islands"]').click()
  await row.waitFor()
  await picker.locator("#project-search").fill("游乐园 座舱")
  assert.equal(await picker.locator("[data-place]:visible").count(), 2)
  await picker.locator('[data-place="@/projects/worlds/atlas/islands/wheel"]').click()
  await picker.waitFor({ state: "hidden" })
  await ready()
  const read = async () => JSON.parse(await readFile(join(dir, "edits.json"), "utf8"))
  const initial = await read()
  assert.deepEqual(initial.imports, [wheel])
  assert.equal(initial.placements[0].design, wheel)
  const id = initial.placements[0].id
  for (const [key, expected] of [["Control+z", 0],["Control+Shift+z",1]] as const) {
    const saved = page.waitForResponse((r) => r.url().endsWith("/save") && r.ok())
    await page.keyboard.press(key)
    await saved
    await ready()
    const layer = await read()
    assert.deepEqual(layer.imports,[wheel])
    assert.equal(layer.placements?.length ?? 0,expected)
  }
  await page.reload()
  await ready()
  await openScene()
  await page.locator('[data-part="' + id + '"] .label').click()
  const cabins=page.locator('[data-key="controls.cabins"]')
  assert.equal(await cabins.inputValue(),"16")
  await cabins.fill("20")
  await cabins.press("Enter")
  await ready()
  assert.equal((await loadDocument(dir)).instances.get(id)?.params.cabins,20)
  assert.equal(await readFile(join(dir,"scene.ts"),"utf8"), original)
  assert.deepEqual(errors,[])
})

test("体素模式下支持透视自由飞行漫游并同步保存相机位置", async (t) => {
  const dir = await projectDir(t)
  await writeFile(join(dir, "scene.ts"), `
    export default {
      name: "漫游测试",
      build: () => [{ id: "tower", kind: "box", center: [0, 8, 0], size: [8, 16, 8], fill: "marble" }],
      cameras: [{ id: "fly", name: "漫游", eye: [0, 12, 40], target: [0, 8, 0], fov: 50, rect: [0, 0, 1, 1] }],
    }
  `)
  const { page, errors, ready } = await openStudio(t, dir)
  const before = (await loadDocument(dir)).project.scene.cameras[0]
  assert.equal(before.ortho, undefined)
  // 焦点放到舞台后按方向键向前飞行一段距离
  await page.locator("#stage").click({ position: { x: 200, y: 200 } })
  const saved = page.waitForResponse((r) => r.url().endsWith("/save") && r.ok())
  await page.keyboard.down("ArrowUp")
  await page.waitForTimeout(260)
  await page.keyboard.up("ArrowUp")
  await saved
  await ready()
  const after = (await loadDocument(dir)).project.scene.cameras[0]
  assert(after.eye[2] < before.eye[2] - 1, `期望向前飞行减小 Z，before=${before.eye[2]} after=${after.eye[2]}`)
  assert(after.target[2] < before.target[2] - 1, `期望 target 同步前移`)
  assert.deepEqual(errors, [])
})

test("右上角渲染控制面板支持切换档位、正交投影、布光调节与静止累积", async (t) => {
  const dir = await projectDir(t)
  await writeFile(join(dir, "scene.ts"), `
    export default {
      name: "布光面板测试",
      environment: "ink",
      build: () => [
        { id: "floor", kind: "box", center: [0, -1, 0], size: [24, 2, 24], fill: "slate" },
        { id: "tower", kind: "box", center: [0, 6, 0], size: [8, 12, 8], fill: "porcelain" },
      ],
      cameras: [{ id: "main", name: "主镜", eye: [24, 18, 28], target: [0, 4, 0], fov: 45, rect: [0, 0, 1, 1] }],
    }
  `)
  const { page, errors, ready, openScene } = await openStudio(t, dir)
  const size = page.viewportSize()!
  const bar = page.locator("#render-bar")
  const barBox = await bar.boundingBox()
  assert(barBox && barBox.x > size.width - 230 && barBox.y < 40, "渲染工具条应位于右上角")

  // 打开属性面板时，渲染工具条自动左移避让
  await openScene()
  await page.locator('[data-part="tower"] .label').click()
  await page.waitForTimeout(250)
  const rightBox = await page.locator("#right").boundingBox()
  const shiftedBox = await bar.boundingBox()
  assert(rightBox && shiftedBox && shiftedBox.x + shiftedBox.width <= rightBox.x, "打开属性栏时应左移避让")
  await page.locator("#close-right").click()
  await page.locator("#close-left").click()

  const snap = () => page.evaluate(() => document.querySelector<HTMLCanvasElement>("#stage canvas")!.toDataURL())
  const waitCanvasChange = async (prev: string) => {
    await page.waitForFunction(
      (old) => document.querySelector<HTMLCanvasElement>("#stage canvas")!.toDataURL() !== old,
      prev,
      { timeout: 15000 },
    )
  }

  const initialImg = await snap()
  // 切换体素 / 基础 / 光影档位
  await page.locator('#render-bar [data-tier="voxel"]').click()
  await waitCanvasChange(initialImg)
  assert.equal(await page.locator('#render-bar [data-tier="voxel"]').getAttribute("aria-checked"), "true")

  const voxelImg = await snap()
  await page.locator('#render-bar [data-tier="basic"]').click()
  await waitCanvasChange(voxelImg)
  assert.equal(await page.locator('#render-bar [data-tier="basic"]').getAttribute("aria-checked"), "true")

  const basicImg = await snap()
  await page.locator('#render-bar [data-tier="shading"]').click()
  await waitCanvasChange(basicImg)
  assert.equal(await page.locator('#render-bar [data-tier="shading"]').getAttribute("aria-checked"), "true")

  // 切换正交 / 透视并核对工程相机
  const orthoBtn = page.locator("#render-ortho")
  assert.equal(await orthoBtn.getAttribute("aria-pressed"), "false")
  const savedOrtho = page.waitForResponse((r) => r.url().endsWith("/save") && r.ok())
  await orthoBtn.click()
  await savedOrtho
  await ready()
  assert.equal(await orthoBtn.getAttribute("aria-pressed"), "true")
  assert((await loadDocument(dir)).project.scene.cameras[0].ortho! > 0)

  const savedPersp = page.waitForResponse((r) => r.url().endsWith("/save") && r.ok())
  await orthoBtn.click()
  await savedPersp
  await ready()
  assert.equal(await orthoBtn.getAttribute("aria-pressed"), "false")
  assert.equal((await loadDocument(dir)).project.scene.cameras[0].ortho, undefined)

  // 打开渲染设置调节曝光与底色，再恢复默认
  await page.locator("#render-open-settings").click()
  assert(await page.locator("#render-settings").isVisible())
  const quality = page.locator("#render-panel-quality")
  await page.locator('[data-render-tab="quality"]').click()
  await quality.locator("#render-resolution").selectOption("0.75")
  await quality.locator("#render-max-samples").selectOption("32")
  await page.locator('[data-render-tab="atmosphere"]').click()
  assert(await quality.isHidden())
  assert(await page.locator("#render-fog-enabled").isVisible())
  await page.locator('[data-render-tab="quality"]').click()
  assert.equal(await quality.locator("#render-resolution").inputValue(), "0.75")
  assert.equal(await quality.locator("#render-max-samples").inputValue(), "32")
  await quality.locator("#render-resolution").selectOption("1")
  await page.locator('[data-render-tab="light"]').click()
  const beforeLight = await snap()
  await page.locator("#render-backdrop-mode").selectOption("paper")
  await waitCanvasChange(beforeLight)
  const paperImg = await snap()
  await page.locator("#render-reset-light").click()
  await waitCanvasChange(paperImg)
  await page.locator("#render-close-settings").click()

  // 两个开关独立。停稳时暂停昼夜，退出累积后继续走时。
  const flow = page.locator("#render-time-flow")
  const accumulation = page.locator("#render-accumulate")
  const time = page.locator("#render-time")
  await flow.click()
  await accumulation.click()
  assert.equal(await flow.getAttribute("aria-pressed"), "true")
  assert.equal(await accumulation.getAttribute("aria-pressed"), "true")
  await page.waitForFunction(
    () => (document.getElementById("render-status")?.textContent ?? "").includes("样本"),
    null,
    { timeout: 25000 },
  )
  const paused = await time.inputValue()
  await page.waitForTimeout(350)
  assert.equal(await time.inputValue(), paused)
  await flow.click()
  assert.equal(await accumulation.getAttribute("aria-pressed"), "true")
  await flow.click()
  await accumulation.click()
  assert.equal(await flow.getAttribute("aria-pressed"), "true")
  await page.waitForFunction(value => document.querySelector<HTMLInputElement>("#render-time")!.value !== value, paused)
  await accumulation.click()
  await page.locator("#render-reset").click()
  await ready()
  assert.equal(await page.locator('#render-bar [data-tier="basic"]').getAttribute("aria-checked"), "true")
  assert.equal(await page.locator("#render-accumulate").getAttribute("aria-pressed"), "false")
  assert.equal(await page.locator("#render-reset").getAttribute("aria-pressed"), "true")
  assert.deepEqual(errors, [])
})

test("高空双视口在昼夜流动开启时也能分别累积，移动后恢复预览", async (t) => {
  const dir = await projectDir(t)
  await writeFile(join(dir, "scene.ts"), `
    export default {
      name: "双视口",
      build: () => [
        { id: "ground", kind: "box", center: [0, 0, 0], size: [24, 2, 24], fill: "slate" },
        { id: "tower", kind: "box", center: [0, 900, 0], size: [8, 12, 8], fill: "porcelain" },
      ],
      cameras: [
        { id: "near", name: "低", eye: [24, 18, 28], target: [0, 0, 0], fov: 45, rect: [0, 0, 0.5, 1] },
        { id: "far", name: "高", eye: [24, 918, 28], target: [0, 900, 0], fov: 45, rect: [0.5, 0, 0.5, 1] },
      ],
    }
  `)
  const { page, errors } = await openStudio(t, dir, 1100, 680)
  assert.equal(await page.locator(".frame").count(), 2)
  await page.locator("#render-accumulate").click()
  await page.locator("#render-time-flow").click()
  const waitSamples = () => page.waitForFunction(
    () => /静止 · [1-9]/.test(document.getElementById("render-status")?.textContent ?? ""),
    null, { timeout: 45000 },
  )
  await waitSamples()
  const time = page.locator("#render-time")
  const paused = await time.inputValue()
  const box = await page.locator(".frame").last().boundingBox()
  assert(box)
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  for (let i = 0; i < 14; ++i) {
    await page.mouse.move(box.x + box.width / 2 + (i + 1) * 4, box.y + box.height / 2)
    await page.waitForTimeout(60)
  }
  await page.mouse.up()
  await page.waitForFunction(value => document.querySelector<HTMLInputElement>("#render-time")!.value !== value, paused)
  await waitSamples()
  assert.equal(await page.locator("#render-time-flow").getAttribute("aria-pressed"), "true")
  assert.deepEqual(errors, [])
})

test("滤镜面板共享 R2 预设，预览不会写入作品，明确保存后可重载", async (t) => {
  const dir = await projectDir(t)
  cli(["new", dir])
  const { page, errors, ready } = await openStudio(t, dir)
  await page.locator("#render-open-settings").click()
  await page.locator('[data-render-tab="filter"]').click()
  const panel = page.locator("#render-panel-filter")
  const mono = panel.getByRole("button", { name: "黑白" })
  await mono.click()
  assert.equal(await mono.getAttribute("aria-pressed"), "true")
  assert.equal((await loadDocument(dir)).project.scene.filter, undefined)
  assert(await panel.evaluate(element => element.scrollWidth <= element.clientWidth))
  const saved = page.waitForResponse(response => response.url().endsWith("/save") && response.ok())
  await page.locator("#render-filter-save").click()
  await saved
  await ready()
  assert.equal((await loadDocument(dir)).project.scene.filter?.basic.saturation, -100)
  await page.reload()
  await ready(60000)
  await page.locator("#render-open-settings").click()
  await page.locator('[data-render-tab="filter"]').click()
  assert.equal(await mono.getAttribute("aria-pressed"), "true")
  assert.deepEqual(errors, [])
})
