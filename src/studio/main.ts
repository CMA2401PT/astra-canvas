import { frameBounds } from "../geometry/bounds.ts"
import { IDENTITY, map3, toLocal, type Point2 } from "../geometry/math.ts"
import { lake, mountain, plain, ridge, river, terrain, type TerrainFeature } from "../geometry/terrain.ts"
import { road, roadLink, type RoadPort } from "../scene/roads.ts"
import { namespace } from "../scene/assets.ts"
import { isBuilding, type Source } from "../scene/building.ts"
import {
  changeTable,
  changesAt,
  composeProject,
  isolate,
  makeMark,
  validateCameras,
  type Composition,
  type Layer,
} from "../scene/document.ts"
import type { Camera, Part, Point } from "../scene/types.ts"
import { locatePart, type Units } from "../workspace/sources.ts"
import { byId, downloadUrl, errorMessage } from "./dom.ts"
import { downloadSchem } from "./java/download.ts"
import { JavaStudio } from "./java/studio.ts"
import { showFiles } from "./panels/files.ts"
import { brushPanel, cameraPanel, features, insertPart, kinds, partPanel, type Tool } from "./panels/inspector.ts"
import { bindProjectPicker } from "./panels/project-picker.ts"
import { bindCreationMenu, isBrush, renderStats, renderTools, renderViews } from "./panels/toolbar.ts"
import { bindRenderControls } from "./panels/render-controls.ts"
import { renderTree } from "./panels/tree.ts"
import { bindWorkbench, clearSpace, inspectSelection } from "./panels/workbench.ts"
import { icon, symbols, type SymbolName } from "./symbols.ts"
import { SyncClient } from "./sync.ts"
import { frameCamera, localHandle, round, tileCameras, wholeHandle } from "./viewport/camera.ts"
import { buildModel, type Pick, type ViewScene } from "./viewport/graphics.ts"
import { VoxelPreview, type Frame } from "./viewport/preview.ts"
import type { R2RenderSettings } from "./viewport/r2-lighting.ts"
import { R2Viewport } from "./viewport/r2-stage.ts"
import { Stage, type ViewLayout } from "./viewport/stage.ts"
import { level, type Sketch } from "./viewport/sketch.ts"

type Mode = "model" | "voxel" | "java"
interface HistoryStep {
  layer: Layer
  cameraOnly: boolean
}
interface LocalView {
  cameras: Camera[]
  layout: ViewLayout
  variant?: string
}
interface CachedFrame extends Frame {
  project: Composition["project"]
  solo?: string
}

const newSeed = () => crypto.getRandomValues(new Uint32Array(1))[0]
const LOCAL_FRAME_LIMIT = 250_000
const LOCAL_VIEW_LIMIT = 32

function sameCamera(c: Camera, other: Camera) {
  return (
    c.id === other.id &&
    c.name === other.name &&
    c.fov === other.fov &&
    c.ortho === other.ortho &&
    c.fitAspect === other.fitAspect &&
    c.avoidPanels === other.avoidPanels &&
    c.eye.every((v, i) => v === other.eye[i]) &&
    c.target.every((v, i) => v === other.target[i]) &&
    c.rect.every((v, i) => v === other.rect[i])
  )
}

class StudioApp {
  private readonly params = new URLSearchParams(location.search)
  private readonly rendering = this.params.get("render")
  private readonly trial = this.params.get("subtree")
  private readonly host = byId("stage")
  private readonly panel = byId("properties")
  private readonly notice = byId("notice")
  private readonly search = byId<HTMLInputElement>("query")
  private readonly expanded = new Set<string>()
  private readonly history: HistoryStep[] = []
  private readonly redo: HistoryStep[] = []
  private readonly localViews = new Map<string, LocalView>()
  private fullLayout?: ViewLayout
  private readonly java = new JavaStudio()
  private readonly r2 = new R2Viewport()
  private readonly preview = new VoxelPreview(this.r2)
  // 单独显示单个部件时使用独立缓存，避免冲掉整座城市的网格。
  private readonly soloPreview = new VoxelPreview(this.r2)
  private readonly sync: SyncClient

  private stage!: Stage
  private showProjects!: ReturnType<typeof bindProjectPicker>
  private renderControls?: ReturnType<typeof bindRenderControls>
  private source?: Source
  private units!: Units
  private doc!: Composition
  private rendered!: Composition
  private solo?: string
  private layer: Layer = {}
  private fullFrame?: CachedFrame
  private localFrame?: CachedFrame

  private refreshing = false
  private selected = ""
  private point = -1
  private feature = 0
  private tool: Tool = "select"
  private inspecting = false
  private material = "gold"
  private attached = true
  private extrude = false
  private mode: Mode
  private bindingRequested = false
  private computing = false
  private request = 0
  private model?: ViewScene
  private blocks?: ViewScene
  private lastWarnings: string[] = []
  private count = 0
  private snooze = 0
  private coverSaved = false
  private revealSelected = () => {}

  constructor() {
    const initialMode = this.params.get("mode")
    this.mode = initialMode === "java" ? "java" : initialMode === "model" ? "model" : "voxel"
    if (this.rendering) {
      const tierParam = this.params.get("tier")
      const samplesParam = this.params.get("samples")
      const overrides: Partial<R2RenderSettings> = {}
      if (this.params.has("exposure")) overrides.exposureEV = Number(this.params.get("exposure"))
      if (this.params.has("direct")) overrides.directStrength = Number(this.params.get("direct"))
      if (this.params.has("sky")) overrides.skyStrength = Number(this.params.get("sky"))
      if (this.params.has("haze")) overrides.solarHaze = this.params.get("haze") === "1"
      if (this.params.has("air")) overrides.airOpacity = Number(this.params.get("air"))
      if (this.params.has("fog")) overrides.fogEnabled = this.params.get("fog") !== "0"
      if (this.params.has("autoSunColor")) overrides.autoSunColor = this.params.get("autoSunColor") === "1"
      if (this.params.has("sun")) {
        const [az, el] = this.params.get("sun")!.split(",").map(Number)
        if (Number.isFinite(az) && Number.isFinite(el)) {
          overrides.manualSun = true
          overrides.azimuth = az
          overrides.elevation = el
        }
      }
      if (this.params.has("backdrop")) {
        const b = this.params.get("backdrop")!
        if (b === "scene" || b === "sky" || b === "ink" || b === "paper") overrides.backdropMode = b
        else if (/^#[0-9a-fA-F]{6}$/.test(b)) {
          overrides.backdropMode = "custom"
          overrides.backdropColor = b
        }
      }
      const validTier =
        tierParam === "voxel" || tierParam === "basic" || tierParam === "shading" || tierParam === "accumulation"
          ? tierParam
          : undefined
      const samples = samplesParam ? Math.max(1, Math.min(256, Math.round(Number(samplesParam)))) : undefined
      this.r2.setHeadlessOptions({ tier: validTier, samples, overrides })
    }
    this.sync = new SyncClient({
      onStatus: () => this.renderSaveStatus(),
      onError: (message, backupLayer) => {
        this.warn(message, true)
        if (!backupLayer) return
        const backup = document.createElement("button")
        backup.textContent = "下载修改"
        backup.onclick = () =>
          downloadUrl(
            "data:application/json;charset=utf-8," + encodeURIComponent(JSON.stringify(backupLayer, null, 2)),
            "edits.local.json",
          )
        this.notice.append(backup)
      },
    })
  }

  async start() {
    window.addEventListener("pagehide", (event) => {
      if (!event.persisted) {
        this.renderControls?.dispose()
        this.preview.dispose()
        this.soloPreview.dispose()
        this.java.dispose()
        this.r2.dispose()
      }
    })
    this.r2.onRepaintNeeded = () => {
      if (this.stage) this.stage.draw()
    }
    if (this.rendering) document.body.classList.add("render")
    else this.bindEvents()

    this.stage = new Stage(
      this.host,
      {
        clearSpace: (el, camera) =>
          !this.rendering && (this.solo || camera.avoidPanels) ? clearSpace(el) : undefined,
        onViewMove: () => this.renderControls?.syncCamera(),
        contentSize: () => this.rendered.bounds.size,
        reframe: () => this.focus("content"),
        pick: (hit) => this.onHit(hit),
        handle: (i, world, done, selectOnly, port) => this.onHandle(i, world, done, selectOnly, port),
        fromPort: () => this.beginSketch("road"),
        finishSketch: () => this.finishSketch(),
        save: (list) => this.changeCameras(list, false),
        camera: (_id, show) => {
          if (show) {
            this.inspecting = true
            this.tool = "select"
            this.panel.scrollTop = 0
            this.update()
          } else {
            renderViews(this.stage)
            if (this.inspecting) this.renderProps()
          }
        },
      },
      Boolean(this.rendering),
    )

    await this.refresh()
    if (!this.rendering && !this.trial) {
      // Unchanged revisions cost only a conditional request. Keep background
      // tabs, Java binding checks and invalid scripts on the slower cadence.
      const poll = () => {
        const slow = document.hidden || this.mode === "java" || this.notice.dataset.loadError
        window.setTimeout(async () => {
          await this.refresh()
          poll()
        }, slow ? 1200 : 250)
      }
      poll()
      document.addEventListener("visibilitychange", () => {
        if (!document.hidden) void this.refresh()
      })
    }
  }

  private warn(message: string, sticky = false) {
    if (this.rendering) {
      document.body.dataset.result = message
      return
    }
    this.notice.hidden = !message
    this.notice.textContent = message
    clearTimeout(this.snooze)
    if (message && !sticky) this.snooze = window.setTimeout(() => (this.notice.hidden = true), 5500)
  }

  private fail(e: unknown) {
    byId("loading").hidden = true
    this.warn(errorMessage(e), true)
    console.error(e)
  }

  private renderSaveStatus() {
    byId("more").classList.toggle("paused", this.sync.paused)
    if (this.trial) {
      byId("save").textContent = "子树试验 · 修改不保存"
      return
    }
    byId("save").innerHTML = this.sync.paused
      ? "保存暂停"
      : this.sync.dirty || this.sync.writing
        ? "保存中…"
        : icon(symbols.check, 13) + "已同步"
  }

  private busy() {
    return (
      this.sync.dirty ||
      this.sync.writing ||
      Boolean(document.querySelector("#project-picker[open]")) ||
      this.stage.pending ||
      !!this.stage.sketch ||
      Boolean(document.activeElement?.matches("input:not(#query),select,textarea"))
    )
  }

  private async pickJava() {
    if ((await this.java.pick(this.rendered, this.units, this.selected, this.sync.code)) && this.mode === "java") {
      this.rebuild(false)
    }
  }

  private async refresh() {
    if (this.refreshing || this.busy() || document.querySelector("#java-picker[open]")) return
    this.refreshing = true
    const current = this.sync.revision
    try {
      const snapshot = await this.sync.fetchSnapshot()
      if (current !== this.sync.revision || this.busy()) return
      if (snapshot.revision === this.sync.revision && snapshot.code === this.sync.code) {
        const frame = this.request
        if (this.mode === "java" && !this.computing && (await this.java.changed()) && frame === this.request) {
          this.rebuild(false)
        }
        if (this.notice.dataset.loadError) {
          delete this.notice.dataset.loadError
          this.warn("")
        }
        return
      }
      const module = await import(new URL(snapshot.code + ".js", location.href).href)
      const next: Source = module.default
      const layer = this.trial ? { branch: { path: this.trial, context: snapshot.layer } } : snapshot.layer
      const composed = composeProject(next, layer)
      if (current !== this.sync.revision || this.busy()) return

      delete this.notice.dataset.loadError
      this.stage.parcel = undefined
      const first = !this.source
      if (!first && this.selected && !composed.index.has(this.selected)) {
        // 脚本可能删掉正在看的叶子，沿之前的实例树回到仍存在的父级。
        let entry = this.doc.index.get(this.selected)
        while (entry && !composed.index.has(entry.part.id)) entry = entry.parent
        this.selected = entry?.part.id ?? ""
        this.point = -1
        this.host.classList.toggle("selected", Boolean(this.selected))
      }
      this.source = next
      this.units = module.__astraUnits
      this.sync.accept(snapshot)
      if (first || this.filterChanged(composed.project.scene.filter)) {
        this.r2.setFilter(composed.project.scene.filter)
      }
      this.doc = composed
      this.layer = layer
      if (this.rendering) this.solo = snapshot.solo
      else if (first) this.solo = this.params.get("solo") ?? undefined
      if (this.solo && !this.doc.index.has(this.solo)) this.setSolo(undefined)
      this.rendered = isolate(this.doc, this.layer, this.solo)
      this.history.length = this.redo.length = 0

      if (first) {
        this.selected =
          (
            this.doc.index.get(this.solo ?? this.doc.project.scene.selection ?? "") ??
            [...this.doc.index.values()].find((e) => e.part.kind !== "group")
          )?.part.id ?? ""
        this.material = Object.hasOwn(this.doc.project.palette, "gold")
          ? "gold"
          : Object.keys(this.doc.project.palette)[0]
        this.expanded.add("$root")
        this.revealAncestors()
      }

      const title = this.doc.project.scene.title
      document.title = title + " · AstraCanvas"
      byId("title").textContent = title
      const cameras = this.doc.project.scene.cameras
      // 同一局部热更新时沿用眼下的取景，包括临时增加的视口和最大化状态。
      if (!this.solo || first) {
        this.stage.setCameras(
          this.rendering && this.rendering !== "all"
            ? cameras.filter((c) => c.id === this.rendering).map((c) => ({ ...c, rect: [0, 0, 1, 1] }))
            : cameras,
          this.fullLayout,
        )
        this.fullLayout = this.solo ? this.stage.viewLayout : undefined
        if (this.solo) this.focus("all")
      }
      this.warn("")
      this.update()
      if (first && this.solo) this.revealSelected()
      this.rebuild()
      if (!first) this.warn("已载入外部修改")
    } catch (e) {
      this.notice.dataset.loadError = "1"
      this.fail(e)
    } finally {
      this.refreshing = false
    }
  }

  private async display(scene: ViewScene, ticket = this.request) {
    this.stage.scene = scene
    await this.stage.paint()
    if (ticket !== this.request) return
    byId("loading").hidden = true
    const warnings = this.rendered.warnings.concat(this.mode !== "model" ? this.lastWarnings : [])
    document.body.dataset.warnings = warnings.join("\n")
    if (this.rendering && this.params.has("pick")) {
      const [u, v] = this.params.get("pick")!.split(",").map(Number)
      const hit = this.stage.sample(u, v)
      if (ticket !== this.request) return
      if (hit) {
        const i = hit.cell && this.rendered.marks.get(hit.cell.join(","))
        const id = hit.id || (i != null ? this.layer.marks?.[i].owner : undefined)
        const part = id && this.doc.index.get(id)
        document.body.dataset.pick = JSON.stringify({
          ...hit,
          ...(id && locatePart(this.doc, this.units, id)),
          id,
          mark: i,
          fill: part && part.fill,
          parent: part && part.parent?.part.id,
        })
      }
    }
    if (!this.rendering) {
      if (!this.sync.paused && !warnings.length && this.notice.dataset.buildError) {
        delete this.notice.dataset.buildError
        this.warn("")
      }
      if (warnings.length && !this.sync.paused) this.warn(warnings.slice(0, 4).join("\n"))
      this.renderStatsPanel()
      if (!this.coverSaved && !this.trial && !this.solo) {
        this.coverSaved = true
        const dataUrl = await this.stage.captureCover(640, 480)
        if (dataUrl) {
          void fetch("cover", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ dataUrl }),
          }).catch(() => {})
        }
      }
    }
    if (ticket !== this.request) return
    document.body.dataset.result = "ok"
  }

  private rebuild(invalidate = true) {
    const ticket = ++this.request
    this.computing = false
    // 只保留最近一个小局部。新脚本或内容修改都会创建新的 doc.project。
    if (!this.solo && this.localFrame && this.localFrame.project !== this.doc.project) {
      this.localFrame = undefined
      this.soloPreview.dispose()
    }
    if (invalidate) {
      this.model?.dispose()
      this.model = this.blocks = this.stage.scene = undefined
    }
    try {
      if (this.mode === "model") return void this.display((this.model ??= buildModel(this.rendered.project)), ticket).catch((e) => this.fail(e))
      if (this.mode === "java") this.blocks = undefined
      if (this.blocks) return void this.display(this.blocks, ticket).catch((e) => this.fail(e))
      byId("loading").hidden = false
      this.computing = true
      const cached = this.solo ? this.localFrame : this.fullFrame
      if (this.mode !== "java" && cached?.project === this.doc.project && cached.solo === this.solo) {
        this.blocks = cached.scene
        this.count = cached.count
        this.lastWarnings = cached.warnings
        this.computing = false
        document.body.dataset.stats = JSON.stringify({ ...cached.stats, recomputed: 0, changed: 0, meshed: 0 })
        return void this.display(this.blocks, ticket).catch((e) => this.fail(e))
      }
      const cache = this.solo ? this.soloPreview : this.preview
      if (this.solo) this.localFrame = undefined
      else this.fullFrame = undefined
      const prepare =
        this.mode === "java"
          ? this.java.prepare(this.rendered, this.units, this.layer, this.solo, () => ticket === this.request)
          : Promise.resolve(undefined)
      prepare
        .then((projection) =>
          ticket === this.request
            ? cache.update(this.sync.code, this.rendered.project, this.layer, this.solo, projection)
            : undefined,
        )
        .then((frame) => {
          if (ticket !== this.request || !frame) return
          this.computing = false
          this.count = frame.count
          this.lastWarnings = frame.warnings
          document.body.dataset.stats = JSON.stringify(frame.stats)
          if (this.mode === "java") {
            this.java.progress(true)
            const rows = this.java.rows
            const total = rows.reduce((n, r) => n + r.count, 0)
            const missing = total - this.count
            const stats = { ...frame.stats, bound: this.count, unbound: missing, materials: rows.length }
            document.body.dataset.stats = JSON.stringify(stats)
            if (missing) {
              this.lastWarnings = [
                ...this.lastWarnings,
                missing.toLocaleString() +
                  " 格未绑定，已留空。" +
                  (this.rendering ? "" : "点底部「绑定」选择 Java 方块。"),
              ]
            }
            if (!this.sync.paused && !this.rendering) this.warn("")
            return this.display(frame.scene, ticket).then(() => {
              if (ticket !== this.request) return
              if (this.bindingRequested) {
                this.bindingRequested = false
                void this.pickJava().catch((e) => this.warn(errorMessage(e)))
              }
            })
          } else {
            const cached = { ...frame, project: this.doc.project, solo: this.solo }
            if (!this.solo) this.fullFrame = cached
            else if (frame.count <= LOCAL_FRAME_LIMIT) this.localFrame = cached
            this.blocks = frame.scene
            return this.display(this.blocks, ticket)
          }
        })
        .catch((e) => {
          if (ticket !== this.request) return
          this.computing = false
          this.bindingRequested = false
          this.notice.dataset.buildError = "1"
          this.fail(e)
        })
    } catch (e) {
      this.fail(e)
    }
  }

  private initialCameras() {
    // 单独试验时，当前根定义是子建筑，入口文件仍指向父工程。
    const source = this.source!
    const cameras = isBuilding(source)
      ? this.doc.instances.get("$root")?.definition.cameras
      : source.scene.cameras
    return cameras?.length ? cameras : [frameBounds(this.doc.bounds)]
  }

  // 只在作品的滤镜变化时覆盖预览，保留热更新和其他手修操作期间的临时调色。
  private filterChanged(next: Layer["filter"]) {
    return JSON.stringify(next) !== JSON.stringify(this.doc.project.scene.filter)
  }

  private install(next: Layer, cameraOnly = false, syncCameras = false, saved = false) {
    if (cameraOnly) {
      // 首次移动相机前修改层可能没有 cameras，撤销时直接取预设。
      const cameras = next.cameras ?? this.initialCameras()
      validateCameras(cameras)
      this.doc.project.scene.cameras = structuredClone(cameras)
    } else {
      const composed = composeProject(this.source!, next)
      if (this.filterChanged(composed.project.scene.filter)) this.r2.setFilter(composed.project.scene.filter)
      this.doc = composed
      if (this.solo && !this.doc.index.has(this.solo)) {
        this.setSolo(undefined)
        syncCameras = true
      }
      this.rendered = isolate(this.doc, next, this.solo)
    }
    this.layer = next
    if (syncCameras && !this.solo) {
      this.stage.setCameras(this.doc.project.scene.cameras, this.fullLayout)
      this.fullLayout = undefined
    }
    this.update()
    if (!cameraOnly) this.rebuild()
    if (!saved && !this.trial) this.sync.markDirty(() => this.layer)
  }

  private commit(fn: (draft: Layer) => void, cameraOnly = false, sync = false) {
    const prev = this.layer
    // 相机操作只替换 cameras，避免复制大型工程的全部手修记录。
    const next = cameraOnly ? { ...prev } : structuredClone(prev)
    try {
      fn(next)
      if (!cameraOnly && JSON.stringify(next) === JSON.stringify(prev)) return
      this.install(next, cameraOnly, sync)
      this.history.push({ layer: prev, cameraOnly })
      if (this.history.length > 80) this.history.shift()
      this.redo.length = 0
      this.renderActions()
    } catch (e) {
      this.warn(errorMessage(e))
      this.renderProps()
    }
  }

  private patch(values: Partial<Part>) {
    if (!this.selected) return
    this.commit((draft) => {
      const changes = changeTable(draft, this.doc.index.get(this.selected)?.variant)
      const prev = changes[this.selected]
      if ("controls" in values)
        values.controls = { ...(prev && "controls" in prev ? prev.controls : {}), ...values.controls }
      if (values.transform) values.transform = { ...prev?.transform, ...values.transform }
      if (values.params) values.params = { ...prev?.params, ...values.params }
      changes[this.selected] = { ...prev, ...values } as Partial<Part>
    })
  }

  private changeCameras(list: Camera[], sync = true) {
    if (this.solo) {
      validateCameras(list)
      if (sync) this.stage.setCameras(list)
      this.update()
      return
    }
    const current = this.doc.project.scene.cameras
    if (current.length === list.length && current.every((c, i) => sameCamera(c, list[i]))) return
    this.commit((draft) => (draft.cameras = structuredClone(list)), true, sync)
  }

  private undo(reverse = false) {
    this.stage.flush()
    const from = reverse ? this.redo : this.history
    const to = reverse ? this.history : this.redo
    const last = from.pop()
    if (!last) return
    to.push({ layer: this.layer, cameraOnly: last.cameraOnly })
    // A menu import survives undoing the placement, so redo can use the same definition.
    this.install({ ...last.layer, imports: this.layer.imports }, last.cameraOnly, true)
  }

  private revealAncestors() {
    for (let e = this.doc.index.get(this.selected)?.parent; e; e = e.parent) this.expanded.add(e.part.id)
  }

  private choose(id: string) {
    this.stage.sketch = undefined
    this.feature = 0
    this.host.classList.toggle("selected", Boolean(id))
    this.selected = id
    this.inspecting = false
    if (isBrush(this.tool)) this.tool = "select"
    this.revealAncestors()
    this.point = -1
    this.panel.scrollTop = 0
    this.update()
    this.revealSelected()
  }

  private selectTool(next: Tool) {
    this.stage.sketch = undefined
    if (this.stage.parcel) {
      this.stage.parcel = undefined
      this.warn("")
    }
    this.tool = next
    this.inspecting = false
    if (isBrush(this.tool) && this.mode !== "voxel") {
      if (this.mode === "java") {
        this.java.leave()
        this.bindingRequested = false
        if (!this.sync.paused) this.warn("")
      }
      this.mode = "voxel"
      this.rebuild(false)
    }
    this.update()
  }

  private onHit(hit?: Pick) {
    if (!hit) {
      if (!isBrush(this.tool)) this.choose("")
      return
    }
    const cell = hit.cell
    const previous = cell && this.rendered.marks.get(cell.join(","))
    const owner = hit.id || (previous != null ? this.layer.marks?.[previous].owner : undefined)
    const original =
      this.mode === "java" && cell ? (this.solo ? this.soloPreview : this.preview).materialAt(cell) : hit.material
    if (original && owner) this.java.hit(owner, original)
    byId("location").textContent = [owner, hit.material, cell?.join("  ")].filter(Boolean).join("  ·  ")
    if (!isBrush(this.tool)) return this.choose(owner ?? "")
    if (!cell || this.computing) return
    if (this.tool === "pick") {
      this.material = hit.material!
      return this.selectTool("brush")
    }
    const n = hit.normal.toArray()
    const axis = n.map(Math.abs).indexOf(Math.max(...n.map(Math.abs)))
    const dest =
      this.extrude && this.tool === "brush"
        ? map3((i) => cell[i] + (i === axis ? Math.sign(n[i]) : 0))
        : cell
    const mark = makeMark(
      this.tool === "erase" ? "air" : this.material,
      dest,
      this.attached && owner ? this.doc.index.get(owner) : undefined,
    )
    if (this.solo && !mark.owner) mark.scope = this.solo
    const existing = this.rendered.marks.get(dest.join(","))
    this.commit((draft) => {
      const marks = (draft.marks ??= [])
      if (existing != null) marks.splice(existing, 1)
      marks.push(mark)
    })
  }

  private onHandle(i: number, world: Point, done: boolean, selectOnly = false, port?: RoadPort) {
    const entry = this.doc.index.get(this.selected)
    if (!entry) return
    this.point = wholeHandle(entry.part) ? -1 : i
    byId("location").textContent = "XYZ  " + world.join("  ")
    if (selectOnly) return this.renderProps()
    const p = entry.part
    const value = localHandle(entry, world)
    if (p.kind === "terrain") {
      if (done) this.moveOutline(i, [value[0], value[2]])
      return
    }
    if (p.kind === "road") {
      const points = p.points.map((v, j) => (j === i ? value : v))
      const end = i === 0 ? "start" : i === points.length - 1 ? "end" : undefined
      const link = end ? { [end]: port ? roadLink(port) : null } : {}
      if (done) {
        this.patch({ points, ...link })
        if (this.doc.index.get(p.id) === entry) this.stage.scene?.preview?.(p)
      } else if (this.mode === "model") {
        try {
          this.stage.scene?.preview?.({ ...p, points, ...link })
        } catch {
          // A drag may temporarily collapse a segment. Keep the last valid preview until release.
        }
      }
      return
    }
    if (!done) {
      if (p.kind !== "group" && !wholeHandle(p) && this.mode === "model") {
        this.stage.scene?.preview?.(
          "points" in p ? { ...p, points: p.points.map((v, j) => (j === i ? value : v)) } : { ...p, center: value },
        )
      }
      return
    }
    if (p.kind === "group" || wholeHandle(p)) this.patch({ transform: { translate: value } })
    else if ("points" in p) this.patch({ points: p.points.map((v, j) => (j === i ? value : v)) })
    else this.patch({ center: value })
    this.stage.select(this.rendered.index.get(this.selected), i, this.feature, this.rendered.index)
  }

  private renderTreePanel() {
    this.revealSelected = renderTree({
      doc: this.doc,
      rendered: this.rendered,
      solo: this.solo,
      selected: this.inspecting ? undefined : this.selected,
      filter: this.search.value,
      expanded: this.expanded,
    })
  }

  private openFiles(path?: string) {
    void showFiles(
      this.doc,
      this.units,
      path,
      (id, only) => {
        this.search.value = ""
        if (only && this.solo !== id) this.showOnly(id)
        else {
          if (!only && this.solo) this.showOnly()
          this.choose(id)
        }
      },
      this.showProjects,
    ).catch((e) => this.warn(errorMessage(e)))
  }

  private renderProps() {
    const entry = this.doc.index.get(this.selected)
    if (entry?.part.kind === "terrain" && !entry.part.features[this.feature]) this.feature = 0
    const part = entry?.part
    const points =
      part?.kind === "terrain"
        ? part.features[this.feature].points
        : part && "points" in part
          ? part.points
          : undefined
    if (points && this.point >= points.length) this.point = -1
    this.stage.pointTool = this.tool === "pointTool"
    this.stage.select(
      this.inspecting || isBrush(this.tool) ? undefined : this.rendered.index.get(this.selected),
      this.point,
      this.feature,
      this.rendered.index,
    )
    if (byId("right").hidden) return
    const events = {
      action: (key: string) => this.dispatchAction(key),
      change: (key: string, value: unknown) => this.onPropertyChange(key, value),
    }
    if (this.inspecting) {
      cameraPanel(this.panel, events, this.stage.current().camera, this.stage.frames.length > 1)
    } else if (isBrush(this.tool)) {
      brushPanel(
        this.panel,
        events,
        this.doc.project,
        this.tool,
        this.material,
        this.attached,
        this.extrude,
        this.layer.marks ?? [],
      )
    } else if (entry) {
      const location = locatePart(this.doc, this.units, this.selected)
      const def = location && this.doc.instances.get(location.instance)?.definition
      partPanel(this.panel, events, {
        project: this.doc.project,
        entry,
        selectedPoint: this.point,
        feature: this.feature,
        buildingName: this.doc.instances.get(this.selected)?.definition.name,
        dimensions: (this.rendered.boxes.get(this.selected) ?? this.doc.boxes.get(this.selected))?.size,
        owner: def && namespace(def),
        sourcePath: location?.file,
        allowTrial: !this.trial,
      })
    } else {
      this.panel.innerHTML =
        '<div class="block">从视口或场景树选择一个部件。<p class="fine">点击场景上方的 ＋ 新建几何体。</p></div>'
    }
    byId("remove").hidden =
      this.inspecting ||
      isBrush(this.tool) ||
      !(
        this.layer.added?.some((p) => p.id === this.selected) ||
        this.layer.placements?.some((p) => p.id === this.selected)
      )
    byId("reset").hidden = this.inspecting || isBrush(this.tool) || !entry || !changesAt(this.layer, entry)
  }

  private renderActions() {
    const buttons = byId("actions").querySelectorAll("button")
    buttons[0].disabled = !this.history.length
    buttons[1].disabled = !this.redo.length
  }

  private renderStatsPanel() {
    renderStats({
      stage: this.stage,
      mode: this.mode,
      tool: this.tool,
      parts: this.rendered.index.size,
      count: this.count,
    })
  }

  private update() {
    if (this.rendering) return
    document.body.dataset.solo = this.solo ?? ""
    if (!byId("left").hidden) this.renderTreePanel()
    renderViews(this.stage)
    this.renderProps()
    this.renderActions()
    this.renderStatsPanel()
    this.renderSaveStatus()
    this.java.progress(this.mode === "java")
    this.renderToolsPanel()
  }

  private renderToolsPanel() {
    this.renderControls?.sync()
    renderTools({
      stage: this.stage,
      mode: this.mode,
      tool: this.tool,
      solo: this.solo,
      trial: this.trial,
      catalog: this.catalog(),
    })
    this.host.classList.toggle("marking", isBrush(this.tool))
    this.host.classList.toggle("sketching", !!this.stage.sketch)
    this.host.classList.toggle("pointTool", this.tool === "pointTool")
  }

  private onPropertyChange(key: string, value: unknown) {
    if (this.stage.sketch) this.selectTool("select")
    if (this.inspecting) {
      const list = structuredClone(this.stage.cameras())
      const c = list.find((item) => item.id === this.stage.active)!
      if (key === "projection") {
        if (value === "ortho")
          c.ortho = round(
            2 * Math.hypot(...map3((i) => c.eye[i] - c.target[i])) * Math.tan((c.fov * Math.PI) / 360),
          )
        else delete c.ortho
      } else if (key.startsWith("rect.")) {
        const i = Number(key.slice(5))
        c.rect[i] = Number(value) / 100
        for (const j of [0, 1]) {
          if (c.rect[j] + c.rect[j + 2] > 1) {
            if (i === j) c.rect[j + 2] = 1 - c.rect[j]
            else c.rect[j] = 1 - c.rect[j + 2]
          }
        }
      } else Object.assign(c, { [key]: value })
      return this.changeCameras(list)
    }
    if (key === "attached") {
      this.attached = value === "part"
      return
    }
    if (key === "extrude") {
      this.extrude = value === "add"
      return
    }
    const p = this.doc.index.get(this.selected)?.part
    if (!p) return
    if (key === "feature") {
      this.feature = Number(value)
      this.point = -1
      this.renderProps()
    } else if (p.kind === "terrain" && key.startsWith("feature.")) {
      const attr = key.slice(8)
      this.editFeature({
        ...p.features[this.feature],
        [attr]: attr === "smooth" ? value === "yes" : Number(value),
      })
    } else if (key.startsWith("outline.")) this.moveOutline(Number(key.slice(8)), value as Point2)
    else if (key.startsWith("controls.")) this.patch({ controls: { [key.slice(9)]: Number(value) } })
    else if (key.startsWith("params.")) this.patch({ params: { [key.slice(7)]: Number(value) } })
    else if (key.startsWith("points.") && "points" in p) {
      this.point = Number(key.slice(7))
      this.patch({ points: p.points.map((v, i) => (i === this.point ? (value as Point) : v)) })
    } else if (["translate", "rotate", "scale"].includes(key)) this.patch({ transform: { [key]: value } })
    else if (key === "sampling" && value === "fraction") this.patch({ sampling: 0.5 })
    else if (key === "smooth") this.patch({ smooth: value === "yes" })
    else if (key === "fraction") this.patch({ sampling: Number(value) })
    else if (key !== "fill" || value !== "-") this.patch({ [key]: value })
  }

  private home() {
    if (!this.source) return
    this.stage.flush()
    if (this.solo) this.showOnly()
    const active = this.stage.active
    const initial = this.initialCameras().find((c) => c.id === active) ?? {
      ...frameBounds(this.doc.bounds),
      fitAspect: 1,
      avoidPanels: true,
    }
    // 恢复预设镜头。自行添加的视口按全图取景，保留名称、画框和其他机位。
    this.changeCameras(
      this.stage.cameras().map((c) =>
        c.id === active ? { ...initial, id: c.id, name: c.name, rect: c.rect } : c,
      ),
    )
  }

  private focus(scope: "selection" | "content" | "all" = "selection") {
    const all = scope === "all"
    if (!all) this.stage.flush()
    const entry = this.doc.index.get(this.selected)
    const bounds =
      scope === "selection" && entry && !this.inspecting
        ? this.rendered.boxes.get(entry.part.id)
        : this.rendered.bounds
    if (!bounds) return
    const cameras = this.stage.frames.map(({ camera: c, el }) => {
      if (!all && c.id !== this.stage.active) return c
      const aspect =
        el.clientWidth && el.clientHeight
          ? el.clientWidth / el.clientHeight
          : (this.host.clientWidth * c.rect[2]) / (this.host.clientHeight * c.rect[3]) || 1
      return frameCamera(c, bounds, aspect)
    })
    if (all) this.stage.setCameras(cameras)
    else this.changeCameras(cameras)
  }

  private setSolo(id?: string) {
    if (!id && !this.localFrame) this.soloPreview.dispose()
    this.solo = id
    const url = new URL(location.href)
    if (this.solo) url.searchParams.set("solo", this.solo)
    else url.searchParams.delete("solo")
    window.history.replaceState(null, "", url)
  }

  // 只显示的取景独立于全图，只保存在当前标签页，不写入修改层或撤销栈。
  private showOnly(id?: string) {
    this.stage.flush()
    this.stage.parcel = undefined
    if (this.solo) {
      this.localViews.delete(this.solo)
      this.localViews.set(this.solo, {
        cameras: structuredClone(this.stage.cameras()),
        layout: this.stage.viewLayout,
        variant: this.doc.index.get(this.solo)?.variant,
      })
      if (this.localViews.size > LOCAL_VIEW_LIMIT) this.localViews.delete(this.localViews.keys().next().value!)
    } else this.fullLayout = this.stage.viewLayout
    this.setSolo(id && id !== this.solo ? id : undefined)
    this.rendered = isolate(this.doc, this.layer, this.solo)
    this.tool = "select"
    if (this.solo) {
      const saved = this.localViews.get(this.solo)
      if (saved && saved.variant === this.doc.index.get(this.solo)?.variant)
        this.stage.setCameras(saved.cameras, saved.layout)
      else this.focus("all")
      this.choose(this.solo)
    } else {
      this.stage.setCameras(this.doc.project.scene.cameras, this.fullLayout)
      this.fullLayout = undefined
      this.update()
    }
    this.rebuild()
  }

  private catalog() {
    return this.doc.instances.get("$root")?.definition.catalog ?? {}
  }

  private async placeShared(design: string) {
    if (this.trial || !this.source || !isBuilding(this.source)) throw Error("请先打开可组合的作品")
    if (this.solo) this.showOnly()
    const [x, , z] = this.stage.current().camera.target
    const translate: Point = [Math.round(x), 0, Math.round(z)]
    if (Object.hasOwn(this.catalog(), design)) return this.addDesign(design, translate)
    const id = "site-" + crypto.randomUUID().slice(0, 8)
    const layer: Layer = {
      ...this.layer,
      imports: [...(this.layer.imports ?? []), design],
      placements: [...(this.layer.placements ?? []), { id, design, seed: newSeed(), transform: { translate } }],
    }
    // First use changes the module graph. Compile and save the instance together, under the usual revision lock.
    const response = await this.sync.save(layer, this.sync.revision)
    const snapshot = await response.json()
    if (!response.ok) throw Error(snapshot.error ?? "无法引入素材")
    const module = await import(new URL(snapshot.code + ".js", location.href).href)
    this.source = module.default
    this.units = module.__astraUnits
    this.sync.accept(snapshot)
    this.history.push({ layer: this.layer, cameraOnly: false })
    if (this.history.length > 80) this.history.shift()
    this.redo.length = 0
    this.install(snapshot.layer, false, false, true)
    this.search.value = ""
    this.choose(id)
  }

  private addDesign(design: string, translate: Point, values?: Record<string, number>) {
    const id = "site-" + crypto.randomUUID().slice(0, 8)
    this.commit((draft) =>
      (draft.placements ??= []).push({ id, design, seed: newSeed(), params: values, transform: { translate } }),
    )
    if (!this.doc.index.has(id)) return
    this.search.value = ""
    this.choose(id)
  }

  private drawParcel(key: string) {
    byId("creation").hidePopover()
    const child = this.catalog()[key]
    if (!child?.parcel) return
    this.selectTool("select")
    const { min = 1, max = Infinity } = child.parcel
    this.stage.parcel = (a, b) => {
      this.warn("")
      this.update()
      const width = Math.abs(a[0] - b[0]),
        depth = Math.abs(a[2] - b[2])
      if (!width || !depth) return
      if (Math.min(width, depth) < min || Math.max(width, depth) > max) {
        return this.warn(
          "所选 " + width + " × " + depth + "，" + child.name + " 的每条边应在 " + min + " 到 " + max + " 格之间",
        )
      }
      this.addDesign(key, [(a[0] + b[0]) / 2, 0, (a[2] + b[2]) / 2], { width, depth })
    }
    this.warn("在任意视口拖出" + child.name + "的范围 · 地面 Y = 0 · 每边至少 " + min + " 格", true)
    this.update()
  }

  private switchMode(next: Mode) {
    if (this.mode === next) return
    if (next !== "java") this.bindingRequested = false
    if (this.mode === "java" || next === "java") {
      this.blocks = undefined
      this.fullFrame = undefined
      this.java.leave()
      if (!this.sync.paused) this.warn("")
    }
    this.mode = next
    if (isBrush(this.tool)) this.tool = "select"
    this.update()
    this.rebuild(false)
  }

  private beginSketch(kind: "road" | "terrain" | keyof typeof features) {
    this.selectTool("select")
    const parent = kind !== "terrain" && kind !== "road" ? this.doc.index.get(this.selected) : undefined
    const land = parent?.part.kind === "terrain" ? parent.part : undefined
    const pose = parent?.pose ?? IDENTITY
    const y = kind === "road" ? 1 : (land?.features[this.feature].y ?? 0)
    const sketch: Sketch = {
      label: kind === "road" ? kinds.road : kind === "terrain" ? features.plain : features[kind],
      closed: kind !== "river" && kind !== "ridge" && kind !== "road",
      road: kind === "road",
      plane: level(pose, y),
      points: [],
      finish: () => {
        const id = kind + "-" + crypto.randomUUID().slice(0, 8)
        if (kind === "road") {
          if (this.solo) this.showOnly()
          const points: (Point | RoadPort)[] = [...sketch.points]
          if (sketch.start) points[0] = sketch.start
          if (sketch.end) points[points.length - 1] = sketch.end
          this.addPart(road(id, points, { name: kinds.road }))
        } else {
          const outline = sketch.points.map((world): Point2 => {
            const [x, , z] = toLocal(pose, world)
            return [round(x), round(z)]
          })
          if (kind === "terrain") {
            this.addPart(terrain(id, [plain(outline)], { name: kinds.terrain }))
          } else if (land) {
            const shape = { plain, mountain, ridge, lake, river }[kind](outline, { y })
            this.feature = land.features.length
            this.point = -1
            this.patch({ features: [...land.features, shape] })
          }
        }
      },
    }
    this.stage.sketch = sketch
    this.update()
  }

  private finishSketch() {
    const sketch = this.stage.sketch
    if (!sketch) return
    if (sketch.points.length < (sketch.closed ? 3 : 2))
      return this.warn(sketch.label + (sketch.closed ? "至少需要三个点" : "至少需要两个点"))
    this.stage.sketch = undefined
    this.warn("")
    const before = this.layer
    sketch.finish()
    // Keep a rejected sketch editable instead of discarding all the user's points.
    if (before === this.layer) {
      if (sketch.end) sketch.points.pop()
      sketch.end = undefined
      this.stage.sketch = sketch
    }
    this.update()
  }

  private addPart(part: Part) {
    const { palette, fills } = this.doc.project
    if (part.fill && !palette[part.fill] && !fills[part.fill]) part.fill = Object.keys(palette)[0]
    this.commit((draft) => (draft.added ??= []).push(part))
    if (!this.doc.index.has(part.id)) return
    this.search.value = ""
    if (part.kind === "terrain" || part.kind === "junction" || part.kind === "road") inspectSelection()
    this.choose(part.id)
  }

  private editFeature(feature: TerrainFeature) {
    const p = this.doc.index.get(this.selected)?.part
    if (p?.kind !== "terrain") return
    this.patch({ features: p.features.map((v, i) => (i === this.feature ? feature : v)) })
  }

  private moveOutline(i: number, value: Point2) {
    const p = this.doc.index.get(this.selected)?.part
    if (p?.kind !== "terrain") return
    const f = p.features[this.feature]
    this.point = i
    this.editFeature({ ...f, points: f.points.map((v, j) => (j === i ? value : v)) })
  }

  private editVertices(addPoint: boolean) {
    const p = this.doc.index.get(this.selected)?.part
    if (p?.kind === "terrain") {
      const f = p.features[this.feature],
        points = [...f.points]
      const i = this.point < 0 ? points.length - 1 : this.point
      if (addPoint) {
        const a = points[i],
          b = points[i + 1] ?? ((f.kind === "river" || f.kind === "ridge") ? undefined : points[0])
        this.point = i + 1
        points.splice(
          i + 1,
          0,
          b ? [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] : [2 * a[0] - points[i - 1][0], 2 * a[1] - points[i - 1][1]],
        )
      } else {
        points.splice(i, 1)
        this.point = Math.max(0, i - 1)
      }
      return this.editFeature({ ...f, points })
    }
    if (!p || !("points" in p)) return
    const points = [...p.points]
    let i = this.point < 0 ? points.length - 1 : this.point
    if (p.kind === "road") {
      // Keep a connected socket at the endpoint, inserting/removing the adjacent bend.
      if (addPoint && this.point < 0) i = Math.floor((points.length - 2) / 2)
      if (i === points.length - 1 && p.end) i--
      if (!addPoint && !i && p.start) i++
    }
    if (!addPoint) {
      points.splice(i, 1)
      this.point = Math.max(0, i - 1)
    } else {
      const a = points[i]
      const b = points[i + 1] ?? (p.kind === "face" ? points[0] : undefined)
      this.point = i + 1
      points.splice(
        this.point,
        0,
        map3((j) => (b ? (a[j] + b[j]) / 2 : 2 * a[j] - points[i - 1][j])),
      )
    }
    this.patch({ points })
  }

  private dispatchAction(key: string) {
    this.stage.flush()
    if (key === "finish-sketch") return this.finishSketch()
    if (this.stage.sketch) {
      this.stage.sketch = undefined
      this.update()
    }
    if (key.startsWith("sketch:")) return this.beginSketch(key.slice(7) as keyof typeof features)
    if (key === "remove-feature") {
      const p = this.doc.index.get(this.selected)?.part
      if (p?.kind !== "terrain") return
      const features = p.features.filter((_, i) => i !== this.feature)
      this.feature = Math.max(0, this.feature - 1)
      this.point = -1
      return this.patch({ features })
    }
    if (key === "detach-start" || key === "detach-end") {
      const p = this.doc.index.get(this.selected)?.part
      if (p?.kind === "road") this.patch({ points: p.points, [key.slice(7)]: null })
      return
    }
    if (key.startsWith("open-source:")) return this.openFiles(key.slice(12))
    if (key === "library") return this.openPicker(true)
    if (key.startsWith("unmark:"))
      return this.commit((draft) => draft.marks!.splice(Number(key.slice(7)), 1))
    if (key.startsWith("camera:")) return this.stage.activate(key.slice(7), true)
    if (key.startsWith("material:")) {
      if (isBrush(this.tool)) {
        this.material = key.slice(9)
        return this.selectTool("brush")
      }
      return this.patch({ fill: key.slice(9) })
    }
    if (this.solo && /^(draw|place|insert):/.test(key)) this.showOnly()
    if (key.startsWith("draw:")) return this.drawParcel(key.slice(5))
    if (key.startsWith("place:")) {
      byId("creation").hidePopover()
      const [x, , z] = this.stage.current().camera.target
      return this.addDesign(key.slice(6), [Math.round(x), 0, Math.round(z)])
    }
    if (key.startsWith("insert:")) {
      byId("creation").hidePopover()
      const kind = key.slice(7) as keyof typeof kinds
      if (kind === "road" || kind === "terrain") return this.beginSketch(kind)
      return this.addPart(insertPart(kind, this.stage.current().camera))
    }

    switch (key) {
      case "leave-solo":
        return this.showOnly()
      case "bind-java":
        if (this.trial) return this.warn("请在建筑工程中绑定方块。单独试验不会写入文件。")
        if (this.mode === "java" && !this.computing && this.java.ready)
          return void this.pickJava().catch((e) => this.warn(errorMessage(e)))
        this.bindingRequested = true
        if (this.mode !== "java") return this.switchMode("java")
        if (!this.computing) this.rebuild(false)
        return
      case "java":
      case "voxel":
      case "model":
        return this.switchMode(key)
      case "select":
      case "pointTool":
      case "brush":
      case "erase":
      case "pick":
        return this.selectTool(key)
      case "undo":
        return this.undo()
      case "redo":
        return this.undo(true)
      case "inspect-branch":
        window.open("?" + new URLSearchParams({ subtree: this.selected, mode: this.mode }), "_blank", "noopener")
        return
      case "parent": {
        const parent = this.doc.index.get(this.selected)?.parent
        if (parent) this.choose(parent.part.id)
        return
      }
      case "reseed":
        return this.patch({ seed: newSeed() })
      case "focus":
        return this.focus()
      case "home":
        return this.home()
      case "remove":
        return this.commit((draft) => {
          draft.added = draft.added?.filter((p) => p.id !== this.selected)
          draft.placements = draft.placements?.filter((p) => p.id !== this.selected)
          const inside = (id: string) => id === this.selected || id.startsWith(this.selected + "/")
          // A deleted junction leaves its roads at their last resolved positions.
          for (const { part, variant } of this.doc.index.values()) {
            if (part.kind !== "road" || inside(part.id)) continue
            const start = part.start && inside(part.start.junction)
            const end = part.end && inside(part.end.junction)
            if (!start && !end) continue
            const table = changeTable(draft, variant)
            table[part.id] = {
              ...table[part.id],
              points: part.points,
              ...(start && { start: null }),
              ...(end && { end: null }),
            }
          }
          for (const id of Object.keys(draft.changes ?? {})) if (inside(id)) delete draft.changes![id]
          for (const table of Object.values(draft.variants ?? {}))
            for (const id of Object.keys(table)) if (inside(id)) delete table[id]
          if (draft.marks) draft.marks = draft.marks.filter((m) => !m.owner || !inside(m.owner))
        })
      case "reset":
        return this.commit((draft) => {
          delete draft.changes?.[this.selected]
          delete changeTable(draft, this.doc.index.get(this.selected)?.variant)[this.selected]
        })
      case "add-point":
      case "remove-point":
        return this.editVertices(key === "add-point")
      case "maximize":
        return this.stage.maximize(this.stage.active)
      case "layout":
        this.stage.enlarged = ""
        return this.changeCameras(tileCameras(this.stage.cameras()))
      case "new-camera": {
        const next = {
          ...this.stage.current().camera,
          id: "camera-" + crypto.randomUUID().slice(0, 8),
          name: "相机 " + (this.stage.frames.length + 1),
        }
        this.stage.enlarged = ""
        this.changeCameras(tileCameras([...this.stage.cameras(), next]))
        return this.stage.activate(next.id, true)
      }
      case "remove-camera":
        return this.changeCameras(tileCameras(this.stage.cameras().filter((c) => c.id !== this.stage.active)))
      case "export-schem":
        return void downloadSchem(
          this.doc.project.scene.title,
          { code: this.sync.code, layer: this.layer, solo: this.solo },
          downloadUrl,
        )
      case "export": {
        if (this.computing || !this.stage.scene) return this.warn("请等待构建完成")
        void this.stage.capture().then((png) => {
          if (png)
            downloadUrl(png, this.doc.project.scene.title + "-" + this.stage.active + "-" + this.mode + ".png")
        })
        return
      }
    }
  }

  private openPicker(library = false) {
    if (this.stage.parcel || this.stage.sketch) this.selectTool("select")
    for (const popover of document.querySelectorAll<HTMLElement>(":popover-open")) popover.hidePopover()
    for (const modal of document.querySelectorAll<HTMLDialogElement>("dialog[open]:not(#project-picker)"))
      modal.close()
    this.showProjects("", library)
  }

  private onKeyDown(e: KeyboardEvent, guide: HTMLDialogElement) {
    if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === "o") {
      e.preventDefault()
      this.openPicker()
      return
    }
    if (document.querySelector("#project-picker[open],#java-picker[open]")) return
    if (
      !this.source ||
      this.stage.dragging ||
      guide.open ||
      document.querySelector(":popover-open") ||
      byId<HTMLDialogElement>("workspace").open ||
      (e.target as Element)?.matches("input,select,textarea")
    )
      return
    if (this.stage.sketch) {
      e.preventDefault()
      if (e.key === "Enter") return this.finishSketch()
      if (e.key === "Escape") return this.selectTool("select")
      if (e.key === "Backspace" || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z")) {
        const sketch = this.stage.sketch
        sketch.points.pop()
        if (!sketch.points.length && sketch.start) {
          sketch.start = undefined
          sketch.plane = level(IDENTITY, 1)
        }
        this.stage.draw()
      }
      return
    }
    if (e.key === "Tab") {
      e.preventDefault()
      this.switchMode(this.mode === "model" ? "voxel" : "model")
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
      e.preventDefault()
      this.undo(e.shiftKey)
    }
    if (e.key === "Escape") {
      if (this.r2.isCapturing) {
        this.r2.cancelPhotoCapture()
        return
      }
      if (this.solo && this.tool === "select" && !this.stage.parcel) this.showOnly()
      else this.selectTool("select")
    }
    if (!e.ctrlKey && !e.metaKey && e.key.toLowerCase() === "s" && this.selected && this.doc.index.has(this.selected))
      this.showOnly(this.selected)
    if (!e.ctrlKey && !e.metaKey && e.key.toLowerCase() === "f") this.focus()
    if (!e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && e.key === "Home") {
      e.preventDefault()
      this.home()
    }
  }

  private bindEvents() {
    this.showProjects = bindProjectPicker(async () => {
      this.stage.flush()
      await this.sync.latestSave
      if (this.sync.dirty || this.sync.paused)
        throw Error("当前工程有未保存的修改。请关闭此窗口，先下载或保存修改。")
      if (
        this.trial &&
        this.history.length &&
        !confirm("切换建筑将离开单独试验并丢弃试验中的修改。继续打开吗？")
      )
        throw Error("已取消，当前试验仍保留。")
    }, () => !this.trial && !!this.source && isBuilding(this.source), (path) => this.placeShared(path))
    byId("open-project").onclick = () => this.openPicker()
    this.renderControls = bindRenderControls({
      viewport: this.r2,
      getMode: () => this.mode,
      getEnvironment: () => this.rendered?.project.scene.environment,
      getTitle: () => this.rendered?.project.scene.title ?? "astra",
      getActiveCamera: () => (this.stage?.frames.length ? this.stage.current()?.camera : undefined),
      getViewportSize: () => ({
        width: this.stage?.current()?.el.clientWidth || this.host.clientWidth,
        height: this.stage?.current()?.el.clientHeight || this.host.clientHeight,
      }),
      onCameraChange: (next, commit) => {
        if (!this.stage?.frames.length) return
        const list = this.stage.cameras().map((c) => (c.id === next.id ? next : c))
        if (commit) {
          this.changeCameras(list, true)
        } else {
          const frame = this.stage.current()
          if (frame && frame.camera.id === next.id) {
            frame.camera = next
            this.stage.draw()
          }
        }
      },
      onSpeedChange: (speed) => {
        if (this.stage) this.stage.flySpeed = speed
      },
      onSaveFilter: this.trial ? undefined : (filter) => {
        this.commit((draft) => { draft.filter = filter })
      },
      onSettingsChanged: () => {
        if (this.stage) this.stage.draw()
      },
    })
    bindWorkbench(() => {
      if (!this.source) return
      if (!byId("left").hidden) {
        this.renderTreePanel()
        this.revealSelected()
      }
      if (this.solo || this.rendered?.project.scene.cameras.some((c) => c.avoidPanels)) void this.stage.paint()
    })
    document.querySelectorAll<HTMLElement>("[data-symbol]").forEach((el) => {
      el.innerHTML = icon(symbols[el.dataset.symbol as SymbolName])
    })
    const layoutObserver = new ResizeObserver(() => {
      if (this.solo || this.rendered?.project.scene.cameras.some((c) => c.avoidPanels)) void this.stage.paint()
    })
    for (const id of ["left", "right", "dock"]) layoutObserver.observe(byId(id))
    byId("solo-bar").onclick = () => this.showOnly()
    byId("tree").onclick = (e) => {
      const el = e.target as Element
      const id = el.closest<HTMLElement>("[data-part]")?.dataset.part
      if (!id) return
      const key = el.closest<HTMLElement>("[data-action]")?.dataset.action
      if (key === "solo" || (key === "visible" && e.shiftKey)) {
        if (this.solo !== id) inspectSelection()
        return this.showOnly(id)
      }
      if (key === "toggle") {
        if (this.expanded.has(id)) this.expanded.delete(id)
        else this.expanded.add(id)
        this.renderTreePanel()
      } else if (key === "visible") {
        const entry = this.doc.index.get(id)!
        this.commit((draft) => {
          for (let item: typeof entry | undefined = entry; item; item = item.parent) {
            const changes = changeTable(draft, item.variant)
            const k = item.part.id
            if (item === entry || item.part.hidden) changes[k] = { ...changes[k], hidden: !entry.hidden }
          }
        })
      } else {
        inspectSelection()
        if (this.doc.index.get(id)?.part.kind === "group") this.expanded.add(id)
        this.choose(id)
      }
    }
    byId("files").onclick = () => {
      if (this.source) this.openFiles()
    }
    this.search.oninput = () => {
      if (!this.source) return
      byId("tree").scrollTop = 0
      this.renderTreePanel()
    }
    new ResizeObserver(() => {
      if (this.source && !byId("left").hidden) this.renderTreePanel()
    }).observe(byId("tree"))
    bindCreationMenu(() => this.source && this.catalog())
    for (const id of ["dock", "options", "tools", "views", "creation"]) {
      byId(id).onclick = (e) => {
        const cmd = (e.target as Element).closest<HTMLElement>("[data-action]")?.dataset.action
        if (!cmd || !this.source) return
        if (id === "views" || (id === "tools" && !["maximize", "focus"].includes(cmd) && !cmd.startsWith("draw:")))
          inspectSelection()
        if (id === "options") byId("options").hidePopover()
        this.dispatchAction(cmd)
      }
    }
    for (const id of ["new-camera", "layout", "reset", "remove"]) {
      byId(id).onclick = () => {
        if (this.source) this.dispatchAction(id)
      }
    }
    const guide = byId<HTMLDialogElement>("guide")
    byId("help").onclick = () => {
      byId("options").hidePopover()
      guide.showModal()
    }
    guide.querySelector("button")!.onclick = () => guide.close()
    window.onkeydown = (e) => this.onKeyDown(e, guide)
    window.onbeforeunload = (e) => {
      this.stage.flush()
      if (this.sync.dirty || this.sync.writing) {
        e.preventDefault()
        e.returnValue = true
      }
    }
  }
}

try {
  await new StudioApp().start()
} catch (e) {
  byId("loading").hidden = true
  const notice = byId("notice")
  notice.hidden = false
  notice.textContent = errorMessage(e)
  console.error(e)
}
