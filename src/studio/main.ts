import { bindCreationMenu, isBrush, renderStats, renderTools, renderViews } from "./panels/toolbar.ts"
import { renderTree } from "./panels/tree.ts"
import { JavaStudio } from "./java/studio.ts"
import { downloadSchem } from "./java/download.ts"
import { bindProjectPicker } from "./panels/project-picker.ts"
import { bindWorkbench, clearSpace, inspectSelection } from "./panels/workbench.ts"
import { showFiles } from "./panels/files.ts"
import { locatePart, type Units } from "../workspace/sources.ts"
import { map3 } from "../geometry/math.ts"
import { namespace } from "../scene/assets.ts"
import { VoxelPreview } from "./viewport/preview.ts"
import { type Source } from "../scene/building.ts"
import type { Camera, Part, Point } from "../scene/types.ts"
import {
  composeProject,
  isolate,
  validateCameras,
  changeTable,
  changesAt,
  makeMark,
  type Composition,
  type Layer,
} from "../scene/document.ts"
import { buildModel, type Pick, type ViewScene } from "./viewport/graphics.ts"
import { Stage, frameCamera, localHandle, round, wholeHandle } from "./viewport/stage.ts"
import { escapeText as esc, icon, symbols, type SymbolName } from "./symbols.ts"
import { partPanel, brushPanel, cameraPanel, insertPart, kinds, type Tool } from "./panels/inspector.ts"

const byId = (id: string) => document.getElementById(id)!
const params = new URLSearchParams(location.search)
const rendering = params.get("render")
const trial = params.get("subtree")
const host = byId("stage"),
  panel = byId("properties"),
  notice = byId("notice")
const search = byId("query") as HTMLInputElement
const expanded = new Set<string>()
const history: Layer[] = [],
  redo: Layer[] = []
type Snapshot = { revision: string; code: string; layer: Layer; solo?: string }
let stage: Stage,
  source: Source,
  units: Units,
  doc: Composition,
  rendered: Composition,
  solo: string | undefined,
  layer: Layer,
  revision = "",
  code = ""
let latestSave = Promise.resolve()
let showProjects: ReturnType<typeof bindProjectPicker>
let dirty = false,
  writing = false,
  paused = false,
  refreshing = false
let selected = "",
  point = -1,
  tool: Tool = "select",
  inspecting = false
let material = "gold",
  attached = true,
  extrude = false
let mode = params.get("mode") === "java" ? "java" : params.get("mode") === "model" ? "model" : "voxel"
const java = new JavaStudio()
let bindingRequested = false
async function pickJava() {
  if ((await java.pick(rendered, units, selected, code)) && mode === "java") rebuild(false)
}
const preview = new VoxelPreview()
// Isolating a single tree must not evict an entire city's mesh cache.
const soloPreview = new VoxelPreview()
let fullFrame: { project: Composition["project"]; scene: ViewScene; count: number; warnings: string[] } | undefined
window.addEventListener("pagehide", (event) => {
  if (!event.persisted) {
    preview.dispose()
    soloPreview.dispose()
    java.dispose()
  }
})
let computing = false,
  request = 0
let model: ViewScene | undefined, blocks: ViewScene | undefined
let lastWarnings: string[] = [],
  count = 0,
  snooze = 0

function errorMessage(e: unknown) {
  return e instanceof Error ? e.message : String(e)
}
function warn(message: string, sticky = false) {
  if (rendering) {
    document.body.dataset.result = message
    return
  }
  notice.hidden = !message
  notice.textContent = message
  clearTimeout(snooze)
  if (message && !sticky) snooze = window.setTimeout(() => (notice.hidden = true), 5500)
}
function fail(e: unknown) {
  byId("loading").hidden = true
  warn(errorMessage(e), true)
  console.error(e)
}
function download(href: string, name: string) {
  const el = document.createElement("a")
  el.href = href
  el.download = name
  el.click()
}
function saveStatus() {
  byId("more").classList.toggle("paused", paused)
  if (trial) {
    byId("save").textContent = "子树试验 · 修改不保存"
    return
  }
  byId("save").innerHTML = paused ? "保存暂停" : dirty || writing ? "保存中…" : icon(symbols.check, 13) + "已同步"
}
async function read(url: string, init?: RequestInit): Promise<Snapshot> {
  const response = await fetch(url, init),
    value = await response.json()
  if (!response.ok) throw Error(value.error ?? "读取作品失败")
  return value
}
async function save() {
  if (writing || paused || !dirty || rendering) return
  writing = true
  saveStatus()
  try {
    while (dirty) {
      dirty = false
      const res = await read("save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ revision, layer }),
      })
      revision = res.revision
    }
  } catch (e) {
    paused = true
    dirty = true
    warn(errorMessage(e) + "。请先下载本地修改，再重新载入。", true)
    const backup = document.createElement("button")
    backup.textContent = "下载修改"
    backup.onclick = () =>
      download(
        "data:application/json;charset=utf-8," + encodeURIComponent(JSON.stringify(layer, null, 2)),
        "edits.local.json",
      )
    notice.append(backup)
  } finally {
    writing = false
    saveStatus()
  }
}
function busy() {
  return dirty || writing || stage.pending || document.activeElement?.matches("input,select")
}
async function refresh() {
  if (refreshing || busy() || document.querySelector("#java-picker[open]")) return
  refreshing = true
  const current = revision
  try {
    const snapshot = await read("snapshot")
    if (current !== revision || busy()) return
    if (snapshot.revision === revision) {
      const frame = request
      if (mode === "java" && !computing && (await java.changed()) && frame === request) rebuild(false)
      if (notice.dataset.loadError) {
        delete notice.dataset.loadError
        warn("")
      }
      return
    }
    const module = await import(new URL(snapshot.code + ".js", location.href).href)
    const next: Source = module.default
    if (trial) snapshot.layer = { branch: { path: trial, context: snapshot.layer } }
    const composed = composeProject(next, snapshot.layer)
    if (current !== revision || busy()) return
    delete notice.dataset.loadError
    stage.parcel = undefined
    const first = !source
    source = next
    units = module.__astraUnits
    code = snapshot.code
    revision = snapshot.revision
    doc = composed
    layer = snapshot.layer
    if (rendering) solo = snapshot.solo
    else if (first) solo = params.get("solo") ?? undefined
    if (solo && !doc.index.has(solo)) solo = undefined
    rendered = isolate(doc, layer, solo)
    history.length = redo.length = 0
    if (first) {
      selected =
        (
          doc.index.get(solo ?? doc.project.scene.selection ?? "") ??
          [...doc.index.values()].find((e) => e.part.kind !== "group")
        )?.part.id ?? ""
      material = Object.hasOwn(doc.project.palette, "gold") ? "gold" : Object.keys(doc.project.palette)[0]
      expanded.add("$root")
      reveal()
    }
    document.title = doc.project.scene.title + " · AstraCanvas"
    byId("title").textContent = doc.project.scene.title
    const cameras = doc.project.scene.cameras
    stage.setCameras(
      rendering && rendering !== "all"
        ? cameras.filter((c) => c.id === rendering).map((c) => ({ ...c, rect: [0, 0, 1, 1] }))
        : cameras,
    )
    if (solo) focus(true)
    warn("")
    update()
    if (first && solo) revealSelected()
    rebuild()
    if (!first) warn("已载入外部修改")
  } catch (e) {
    notice.dataset.loadError = "1"
    fail(e)
  } finally {
    refreshing = false
  }
}
function display(scene: ViewScene) {
  stage.scene = scene
  stage.paint()
  byId("loading").hidden = true
  const warnings = rendered.warnings.concat(mode !== "model" ? lastWarnings : [])
  document.body.dataset.warnings = warnings.join("\n")
  if (rendering && params.has("pick")) {
    const [u, v] = params.get("pick")!.split(",").map(Number)
    const hit = stage.sample(u, v)
    if (hit) {
      const i = hit.cell && rendered.marks.get(hit.cell.join(","))
      const id = hit.id || (i != null ? layer.marks?.[i].owner : undefined)
      const part = id && doc.index.get(id)
      document.body.dataset.pick = JSON.stringify({
        ...hit,
        ...(id && locatePart(doc, units, id)),
        id,
        mark: i,
        fill: part && part.fill,
        parent: part && part.parent?.part.id,
      })
    }
  }
  document.body.dataset.result = "ok"
  if (rendering) return
  if (!paused && !warnings.length && notice.dataset.buildError) {
    delete notice.dataset.buildError
    warn("")
  }
  if (warnings.length && !paused) warn(warnings.slice(0, 4).join("\n"))
  info()
}
function rebuild(invalidate = true) {
  const ticket = ++request
  computing = false
  if (invalidate) {
    model?.dispose()
    model = blocks = stage.scene = undefined
  }
  try {
    if (mode === "model") return display((model ??= buildModel(rendered.project)))
    if (mode === "java") blocks = undefined
    if (blocks) return display(blocks)
    byId("loading").hidden = false
    computing = true
    if (mode !== "java" && !solo && fullFrame?.project === rendered.project) {
      blocks = fullFrame.scene
      count = fullFrame.count
      lastWarnings = fullFrame.warnings
      computing = false
      const stats = JSON.parse(document.body.dataset.fullStats ?? "{}")
      document.body.dataset.stats = JSON.stringify({ ...stats, recomputed: 0, changed: 0, meshed: 0 })
      return display(blocks)
    }
    const cache = solo ? soloPreview : preview
    if (!solo) fullFrame = undefined
    const prepare =
      mode === "java"
        ? java.prepare(rendered, units, layer, solo, () => ticket === request)
        : Promise.resolve(undefined)
    prepare
      .then((projection) =>
        ticket === request ? cache.update(code, rendered.project, layer, solo, projection) : undefined,
      )
      .then((frame) => {
        if (ticket !== request || !frame) return
        computing = false
        count = frame.count
        lastWarnings = frame.warnings
        document.body.dataset.stats = JSON.stringify(frame.stats)
        if (!solo && mode !== "java") {
          fullFrame = { project: rendered.project, scene: frame.scene, count, warnings: lastWarnings }
          document.body.dataset.fullStats = document.body.dataset.stats
        }
        if (mode === "java") {
          java.progress(true)
          const rows = java.rows
          const total = rows.reduce((n, r) => n + r.count, 0)
          const missing = total - count
          const stats = { ...frame.stats, bound: count, unbound: missing, materials: rows.length }
          document.body.dataset.stats = JSON.stringify(stats)
          if (missing)
            lastWarnings = [
              ...lastWarnings,
              missing.toLocaleString() +
                " 格未绑定，已留空。" +
                (rendering ? "" : "点底部「绑定」选择 Java 方块。"),
            ]
          if (!paused && !rendering) warn("")
          display(frame.scene)
          if (bindingRequested) {
            bindingRequested = false
            void pickJava().catch((e) => warn(errorMessage(e)))
          }
        } else {
          blocks = frame.scene
          display(blocks)
        }
      })
      .catch((e) => {
        if (ticket !== request) return
        computing = false
        bindingRequested = false
        notice.dataset.buildError = "1"
        fail(e)
      })
  } catch (e) {
    fail(e)
  }
}
function install(next: Layer, cameraOnly = false, syncCameras = false) {
  if (cameraOnly && next.cameras) {
    validateCameras(next.cameras)
    doc.project.scene.cameras = structuredClone(next.cameras)
  } else doc = composeProject(source, next)
  layer = next
  if (solo && !doc.index.has(solo)) {
    solo = undefined
    syncCameras = true
  }
  rendered = isolate(doc, layer, solo)
  if (syncCameras && !solo) stage.setCameras(doc.project.scene.cameras)
  update()
  if (!cameraOnly) rebuild()
  if (!trial) {
    dirty = true
    if (!writing) latestSave = save()
  }
}
function commit(fn: (draft: Layer) => void, cameraOnly = false, sync = false) {
  const prev = layer,
    next = structuredClone(prev)
  try {
    fn(next)
    if (JSON.stringify(next) === JSON.stringify(prev)) return
    install(next, cameraOnly, sync)
    history.push(prev)
    if (history.length > 80) history.shift()
    redo.length = 0
    actions()
  } catch (e) {
    warn(errorMessage(e))
    props()
  }
}
function patch(values: Partial<Part>) {
  if (!selected) return
  commit((draft) => {
    const changes = changeTable(draft, doc.index.get(selected)?.variant)
    const prev = changes[selected]
    if ("controls" in values)
      values.controls = { ...(prev && "controls" in prev ? prev.controls : {}), ...values.controls }
    if (values.transform) values.transform = { ...prev?.transform, ...values.transform }
    if (values.params) values.params = { ...prev?.params, ...values.params }
    changes[selected] = { ...prev, ...values } as Partial<Part>
  })
}
function changeCameras(list: Camera[], sync = true) {
  if (solo) {
    validateCameras(list)
    if (sync) stage.setCameras(list)
    update()
    return
  }
  commit((draft) => (draft.cameras = structuredClone(list)), true, sync)
}
function undo(reverse = false) {
  const a = reverse ? redo : history,
    b = reverse ? history : redo
  const last = a.pop()
  if (!last) return
  b.push(layer)
  install(last, false, true)
}
function reveal() {
  for (let e = doc.index.get(selected)?.parent; e; e = e.parent) expanded.add(e.part.id)
}
function choose(id: string) {
  host.classList.toggle("selected", !!id)
  selected = id
  inspecting = false
  if (isBrush(tool)) tool = "select"
  reveal()
  point = -1
  panel.scrollTop = 0
  update()
  revealSelected()
}
function selectTool(next: Tool) {
  if (stage.parcel) {
    stage.parcel = undefined
    warn("")
  }
  tool = next
  inspecting = false
  if (isBrush(tool) && mode !== "voxel") {
    if (mode === "java") {
      java.leave()
      bindingRequested = false
      if (!paused) warn("")
    }
    mode = "voxel"
    rebuild(false)
  }
  update()
}
function onHit(hit?: Pick) {
  if (!hit) {
    if (!isBrush(tool)) choose("")
    return
  }
  const cell = hit.cell
  const previous = cell && rendered.marks.get(cell.join(","))
  const owner = hit.id || (previous != null ? layer.marks?.[previous].owner : undefined)
  const original = mode === "java" && cell ? (solo ? soloPreview : preview).materialAt(cell) : hit.material
  if (original && owner) java.hit(owner, original)
  byId("location").textContent = [owner, hit.material, cell?.join("  ")].filter(Boolean).join("  ·  ")
  if (!isBrush(tool)) return choose(owner ?? "")
  if (!cell || computing) return
  if (tool === "pick") {
    material = hit.material!
    return selectTool("brush")
  }
  const n = hit.normal.toArray()
  const axis = n.map(Math.abs).indexOf(Math.max(...n.map(Math.abs)))
  const dest = extrude && tool === "brush" ? map3((i) => cell[i] + (i === axis ? Math.sign(n[i]) : 0)) : cell
  const mark = makeMark(
    tool === "erase" ? "air" : material,
    dest,
    attached && owner ? doc.index.get(owner) : undefined,
  )
  if (solo && !mark.owner) mark.scope = solo
  const existing = rendered.marks.get(dest.join(","))
  commit((draft) => {
    const marks = (draft.marks ??= [])
    if (existing != null) marks.splice(existing, 1)
    marks.push(mark)
  })
}
function handle(i: number, world: Point, done: boolean, selectOnly = false) {
  const entry = doc.index.get(selected)
  if (!entry) return
  point = wholeHandle(entry.part) ? -1 : i
  byId("location").textContent = "XYZ  " + world.join("  ")
  if (selectOnly) return props()
  const p = entry.part,
    value = localHandle(entry, world)
  if (!done) {
    if (p.kind !== "group" && !wholeHandle(p) && mode === "model") {
      stage.scene?.preview?.(
        "points" in p ? { ...p, points: p.points.map((v, j) => (j === i ? value : v)) } : { ...p, center: value },
      )
    }
    return
  }
  if (p.kind === "group" || wholeHandle(p)) patch({ transform: { translate: value } })
  else if ("points" in p) patch({ points: p.points.map((v, j) => (j === i ? value : v)) })
  else patch({ center: value })
  stage.select(rendered.index.get(selected), i)
}
let revealSelected = () => {}
function tree() {
  revealSelected = renderTree({ doc, rendered, solo, selected: inspecting ? undefined : selected, filter: search.value, expanded })
}
function files(path?: string) {
  void showFiles(
    doc,
    units,
    path,
    (id, only) => {
      search.value = ""
      if (only && solo !== id) showOnly(id)
      else {
        if (!only && solo) showOnly()
        choose(id)
      }
    },
    showProjects,
  ).catch((e) => warn(errorMessage(e)))
}
function props() {
  const entry = doc.index.get(selected)
  stage.pointTool = tool === "pointTool"
  stage.select(inspecting || isBrush(tool) ? undefined : rendered.index.get(selected), point)
  if (byId("right").hidden) return
  const events = { action, change }
  if (inspecting) cameraPanel(panel, events, stage.current().camera, stage.frames.length > 1)
  else if (isBrush(tool)) brushPanel(panel, events, doc.project, tool, material, attached, extrude, layer.marks ?? [])
  else if (entry) {
    const location = locatePart(doc, units, selected)
    const def = location && doc.instances.get(location.instance)?.definition
    partPanel(
      panel,
      events,
      doc.project,
      entry,
      point,
      doc.instances.get(selected)?.definition.name,
      (rendered.boxes.get(selected) ?? doc.boxes.get(selected))?.size,
      def && namespace(def),
      !trial,
    )
    const path = location?.file
    if (path) {
      const link = document.createElement("button")
      link.className = "source-link"
      link.title = "查看建筑源文件"
      link.innerHTML = icon(symbols.code, 14) + "<span>" + esc(path) + "</span>"
      link.onclick = () => files(path)
      panel.querySelector(".block")?.append(link)
    }
  } else
    panel.innerHTML =
      '<div class="block">从视口或场景树选择一个部件。<p class="fine">点击场景上方的 ＋ 新建几何体。</p></div>'
  byId("remove").hidden =
    inspecting ||
    isBrush(tool) ||
    !(layer.added?.some((p) => p.id === selected) || layer.placements?.some((p) => p.id === selected))
  byId("reset").hidden = inspecting || isBrush(tool) || !entry || !changesAt(layer, entry)
}
function actions() {
  const buttons = byId("actions").querySelectorAll("button")
  buttons[0].disabled = !history.length
  buttons[1].disabled = !redo.length
}
function info() {
  renderStats({ stage, mode, tool, parts: rendered.index.size, count })
}
function update() {
  if (rendering) return
  document.body.dataset.solo = solo ?? ""
  if (!byId("left").hidden) tree()
  renderViews(stage)
  props()
  actions()
  info()
  saveStatus()
  java.progress(mode === "java")
  renderTools({ stage, mode, tool, solo, trial, catalog: catalog() })
  host.classList.toggle("marking", isBrush(tool))
  host.classList.toggle("pointTool", tool === "pointTool")
}

function change(key: string, value: unknown) {
  if (inspecting) {
    const list = structuredClone(stage.cameras()),
      c = list.find((c) => c.id === stage.active)!
    if (key === "projection") {
      if (value === "ortho")
        c.ortho = round(2 * Math.hypot(...map3((i) => c.eye[i] - c.target[i])) * Math.tan((c.fov * Math.PI) / 360))
      else delete c.ortho
    } else if (key.startsWith("rect.")) {
      const i = Number(key.slice(5))
      c.rect[i] = Number(value) / 100
      for (const j of [0, 1])
        if (c.rect[j] + c.rect[j + 2] > 1) {
          if (i === j) c.rect[j + 2] = 1 - c.rect[j]
          else c.rect[j] = 1 - c.rect[j + 2]
        }
    } else Object.assign(c, { [key]: value })
    return changeCameras(list)
  }
  if (key === "attached") {
    attached = value === "part"
    return
  }
  if (key === "extrude") {
    extrude = value === "add"
    return
  }
  const p = doc.index.get(selected)?.part
  if (!p) return
  if (key.startsWith("controls.")) patch({ controls: { [key.slice(9)]: Number(value) } })
  else if (key.startsWith("params.")) patch({ params: { [key.slice(7)]: Number(value) } })
  else if (key.startsWith("points.") && "points" in p) {
    point = Number(key.slice(7))
    patch({ points: p.points.map((v, i) => (i === point ? (value as Point) : v)) })
  } else if (["translate", "rotate", "scale"].includes(key)) patch({ transform: { [key]: value } })
  else if (key === "sampling" && value === "fraction") patch({ sampling: 0.5 })
  else if (key === "smooth") patch({ smooth: value === "yes" })
  else if (key === "fraction") patch({ sampling: Number(value) })
  else if (key !== "fill" || value !== "-") patch({ [key]: value })
}

function layout(cameras: Camera[]) {
  const n = cameras.length
  return cameras.map((c, i) => {
    const columns = Math.ceil(Math.sqrt(n)),
      rows = Math.ceil(n / columns),
      row = Math.floor(i / columns)
    const span = Math.min(columns, n - row * columns)
    const rect: Camera["rect"] =
      n === 3
        ? i === 0
          ? [0, 0, 0.68, 1]
          : [0.68, (i - 1) / 2, 0.32, 0.5]
        : [(i % columns) / span, row / rows, 1 / span, 1 / rows]
    return { ...c, rect }
  })
}
function focus(all = false) {
  const entry = doc.index.get(selected)
  const bounds = !all && entry && !inspecting ? rendered.boxes.get(entry.part.id) : rendered.bounds
  if (!bounds) return
  const cameras = stage.frames.map(({ camera: c, el }) => {
    if (!all && c.id !== stage.active) return c
    const aspect =
      el.clientWidth && el.clientHeight
        ? el.clientWidth / el.clientHeight
        : (host.clientWidth * c.rect[2]) / (host.clientHeight * c.rect[3]) || 1
    return frameCamera(c, bounds, aspect)
  })
  if (all) stage.setCameras(cameras)
  else changeCameras(cameras)
}
// Solo belongs to this view, never to edits.json or the undo stack.
function showOnly(id?: string) {
  stage.flush()
  stage.parcel = undefined
  solo = id && id !== solo ? id : undefined
  const url = new URL(location.href)
  if (solo) url.searchParams.set("solo", solo)
  else url.searchParams.delete("solo")
  window.history.replaceState(null, "", url)
  rendered = isolate(doc, layer, solo)
  if (!solo) {
    stage.setCameras(doc.project.scene.cameras)
    soloPreview.dispose()
  }
  tool = "select"
  if (solo) {
    choose(solo)
    focus(true)
    props()
  } else update()
  rebuild()
}
function catalog() {
  return doc.instances.get("$root")?.definition.catalog ?? {}
}
function newSeed() {
  return crypto.getRandomValues(new Uint32Array(1))[0]
}
function addDesign(design: string, translate: Point, values?: Record<string, number>) {
  const id = "site-" + crypto.randomUUID().slice(0, 8)
  commit((draft) =>
    (draft.placements ??= []).push({ id, design, seed: newSeed(), params: values, transform: { translate } }),
  )
  if (!doc.index.has(id)) return
  search.value = ""
  choose(id)
}
function drawParcel(key: string) {
  byId("creation").hidePopover()
  const child = catalog()[key]
  if (!child?.parcel) return
  selectTool("select")
  const { min = 1, max = Infinity } = child.parcel
  stage.parcel = (a, b) => {
    warn("")
    update()
    const width = Math.abs(a[0] - b[0]),
      depth = Math.abs(a[2] - b[2])
    if (!width || !depth) return
    if (Math.min(width, depth) < min || Math.max(width, depth) > max)
      return warn(
        "所选 " + width + " × " + depth + "，" + child.name + " 的每条边应在 " + min + " 到 " + max + " 格之间",
      )
    addDesign(key, [(a[0] + b[0]) / 2, 0, (a[2] + b[2]) / 2], { width, depth })
  }
  warn("在任意视口拖出" + child.name + "的范围 · 地面 Y = 0 · 每边至少 " + min + " 格", true)
  update()
}
function action(key: string) {
  stage.flush()
  const p = doc.index.get(selected)?.part
  if (key.startsWith("unmark:")) return commit((draft) => draft.marks!.splice(Number(key.slice(7)), 1))
  if (key.startsWith("camera:")) return stage.activate(key.slice(7), true)
  if (key.startsWith("material:")) {
    if (isBrush(tool)) {
      material = key.slice(9)
      return selectTool("brush")
    }
    return patch({ fill: key.slice(9) })
  }
  if (solo && /^(draw|place|insert):/.test(key)) showOnly()
  if (key.startsWith("draw:")) return drawParcel(key.slice(5))
  if (key.startsWith("place:")) {
    byId("creation").hidePopover()
    const [x, , z] = stage.current().camera.target
    return addDesign(key.slice(6), [Math.round(x), 0, Math.round(z)])
  }
  if (key.startsWith("insert:")) {
    byId("creation").hidePopover()
    const part = insertPart(key.slice(7) as keyof typeof kinds, stage.current().camera)
    if (!doc.project.palette.porcelain) part.fill = Object.keys(doc.project.palette)[0]
    commit((draft) => (draft.added ??= []).push(part))
    search.value = ""
    return choose(part.id)
  }
  switch (key) {
    case "leave-solo":
      return showOnly()
    case "bind-java":
      if (trial) return warn("请在建筑工程中绑定方块。单独试验不会写入文件。")
      if (mode === "java" && !computing && java.ready) return void pickJava().catch((e) => warn(errorMessage(e)))
      bindingRequested = true
      if (mode !== "java") return action("java")
      if (!computing) rebuild(false)
      return
    case "java":
    case "voxel":
    case "model":
      if (mode === key) return
      if (key !== "java") bindingRequested = false
      if (mode === "java" || key === "java") {
        blocks = undefined
        fullFrame = undefined
        java.leave()
        if (!paused) warn("")
      }
      mode = key
      if (isBrush(tool)) tool = "select"
      update()
      rebuild(false)
      return
    case "select":
    case "pointTool":
    case "brush":
    case "erase":
    case "pick":
      return selectTool(key)
    case "undo":
      return undo()
    case "redo":
      return undo(true)
    case "inspect-branch": {
      const path = selected
      window.open("?" + new URLSearchParams({ subtree: path, mode }), "_blank", "noopener")
      return
    }
    case "parent": {
      const parent = doc.index.get(selected)?.parent
      if (parent) choose(parent.part.id)
      return
    }
    case "reseed":
      return patch({ seed: newSeed() })
    case "focus":
      return focus()
    case "remove":
      return commit((draft) => {
        draft.added = draft.added?.filter((p) => p.id !== selected)
        draft.placements = draft.placements?.filter((p) => p.id !== selected)
        const inside = (key: string) => key === selected || key.startsWith(selected + "/")
        for (const key of Object.keys(draft.changes ?? {})) if (inside(key)) delete draft.changes![key]
        for (const table of Object.values(draft.variants ?? {}))
          for (const key of Object.keys(table)) if (inside(key)) delete table[key]
        if (draft.marks) draft.marks = draft.marks.filter((m) => !m.owner || !inside(m.owner))
      })
    case "reset":
      return commit((draft) => {
        delete draft.changes?.[selected]
        delete changeTable(draft, doc.index.get(selected)?.variant)[selected]
      })
    case "add-point":
    case "remove-point": {
      if (!p || !("points" in p)) return
      const points = [...p.points],
        i = point < 0 ? points.length - 1 : point
      if (key === "remove-point") {
        points.splice(i, 1)
        point = Math.max(0, i - 1)
      } else {
        const a = points[i],
          b = points[i + 1] ?? (p.kind === "face" ? points[0] : undefined)
        point = i + 1
        points.splice(
          point,
          0,
          map3((j) => (b ? (a[j] + b[j]) / 2 : 2 * a[j] - points[i - 1][j])),
        )
      }
      return patch({ points })
    }
    case "maximize":
      return stage.maximize(stage.active)
    case "layout":
      stage.enlarged = ""
      changeCameras(layout(stage.cameras()))
      return
    case "new-camera": {
      const next = {
        ...stage.current().camera,
        id: "camera-" + crypto.randomUUID().slice(0, 8),
        name: "相机 " + (stage.frames.length + 1),
      }
      stage.enlarged = ""
      changeCameras(layout([...stage.cameras(), next]))
      return stage.activate(next.id, true)
    }
    case "remove-camera":
      return changeCameras(layout(stage.cameras().filter((c) => c.id !== stage.active)))
    case "export-schem":
      return void downloadSchem(doc.project.scene.title, { code, layer, solo }, download)
    case "export": {
      if (computing || !stage.scene) return warn("请等待构建完成")
      const png = stage.capture()
      if (png) download(png, doc.project.scene.title + "-" + stage.active + "-" + mode + ".png")
      return
    }
  }
}
function bind() {
  showProjects = bindProjectPicker(async () => {
    stage.flush()
    await latestSave
    if (dirty || paused) throw Error("当前工程有未保存的修改。请关闭此窗口，先下载或保存修改。")
    if (trial && history.length && !confirm("切换建筑将离开单独试验并丢弃试验中的修改。继续打开吗？"))
      throw Error("已取消，当前试验仍保留。")
  })
  function openPicker() {
    if (stage.parcel) selectTool("select")
    for (const popover of document.querySelectorAll<HTMLElement>(":popover-open")) popover.hidePopover()
    for (const modal of document.querySelectorAll<HTMLDialogElement>("dialog[open]:not(#project-picker)"))
      modal.close()
    showProjects()
  }
  byId("open-project").onclick = openPicker
  bindWorkbench(() => {
    if (!doc) return
    tree()
    revealSelected()
  })
  document.querySelectorAll<HTMLElement>("[data-symbol]").forEach((el) => {
    el.innerHTML = icon(symbols[el.dataset.symbol as SymbolName])
  })
  const layoutObserver = new ResizeObserver(() => {
    if (solo) stage.draw()
  })
  for (const id of ["left", "right", "dock"]) layoutObserver.observe(byId(id))
  byId("solo-bar").onclick = () => showOnly()
  byId("tree").onclick = (e) => {
    const el = e.target as Element,
      id = el.closest<HTMLElement>("[data-part]")?.dataset.part
    if (!id) return
    const key = el.closest<HTMLElement>("[data-action]")?.dataset.action
    if (key === "solo" || (key === "visible" && e.shiftKey)) {
      if (solo !== id) inspectSelection()
      return showOnly(id)
    }
    if (key === "toggle") {
      if (expanded.has(id)) expanded.delete(id)
      else expanded.add(id)
      tree()
    } else if (key === "visible") {
      const entry = doc.index.get(id)!
      commit((draft) => {
        for (let item: typeof entry | undefined = entry; item; item = item.parent) {
          const changes = changeTable(draft, item.variant)
          const k = item.part.id
          if (item === entry || item.part.hidden) changes[k] = { ...changes[k], hidden: !entry.hidden }
        }
      })
    } else {
      inspectSelection()
      if (doc.index.get(id)?.part.kind === "group") expanded.add(id)
      choose(id)
    }
  }
  byId("files").onclick = () => {
    if (doc) files()
  }
  search.oninput = () => {
    if (!doc) return
    byId("tree").scrollTop = 0
    tree()
  }
  new ResizeObserver(() => {
    if (doc && !byId("left").hidden) tree()
  }).observe(byId("tree"))
  bindCreationMenu(() => doc && catalog())
  for (const id of ["dock", "options", "tools", "views", "creation"])
    byId(id).onclick = (e) => {
      const cmd = (e.target as Element).closest<HTMLElement>("[data-action]")?.dataset.action
      if (!cmd || !doc) return
      if (id === "views" || (id === "tools" && !["maximize", "focus"].includes(cmd) && !cmd.startsWith("draw:")))
        inspectSelection()
      if (id === "options") byId("options").hidePopover()
      action(cmd)
    }
  for (const id of ["new-camera", "layout", "reset", "remove"])
    byId(id).onclick = () => {
      if (doc) action(id)
    }
  const guide = byId("guide") as HTMLDialogElement
  byId("help").onclick = () => {
    byId("options").hidePopover()
    guide.showModal()
  }
  guide.querySelector("button")!.onclick = () => guide.close()
  window.onkeydown = (e) => {
    if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === "o") {
      e.preventDefault()
      openPicker()
      return
    }
    if (document.querySelector("#project-picker[open],#java-picker[open]")) return
    if (
      !doc ||
      guide.open ||
      document.querySelector(":popover-open") ||
      (byId("workspace") as HTMLDialogElement).open ||
      (e.target as Element)?.matches("input,select,textarea")
    )
      return
    if (e.key === "Tab") {
      e.preventDefault()
      action(mode === "model" ? "voxel" : "model")
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
      e.preventDefault()
      undo(e.shiftKey)
    }
    if (e.key === "Escape") {
      if (solo && tool === "select" && !stage.parcel) showOnly()
      else selectTool("select")
    }
    if (!e.ctrlKey && !e.metaKey && e.key.toLowerCase() === "s" && selected && doc.index.has(selected))
      showOnly(selected)
    if (!e.ctrlKey && !e.metaKey && e.key.toLowerCase() === "f") focus()
  }
  window.onbeforeunload = (e) => {
    stage.flush()
    if (dirty || writing) {
      e.preventDefault()
      e.returnValue = true
    }
  }
}
try {
  if (rendering) document.body.classList.add("render")
  else bind()
  stage = new Stage(
    host,
    {
      clearSpace: (el) => (solo && !rendering ? clearSpace(el) : undefined),
      pick: onHit,
      handle,
      save: (list) => changeCameras(list, false),
      camera(_id, show) {
        if (show) {
          inspecting = true
          tool = "select"
          panel.scrollTop = 0
          update()
        } else {
          renderViews(stage)
          if (inspecting) props()
        }
      },
    },
    !!rendering,
  )
  await refresh()
  if (!rendering && !trial) window.setInterval(() => void refresh(), 1200)
} catch (e) {
  fail(e)
}
