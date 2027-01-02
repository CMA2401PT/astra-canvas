import * as T from "three"
import type { Camera, Point } from "../../scene/types.ts"
import type { Pick, ViewScene } from "./graphics.ts"
import type { Entry } from "../../scene/document.ts"
import { IDENTITY, ORIGIN, toLocal } from "../../geometry/math.ts"
import { junctionPort, sides, type RoadPort } from "../../scene/roads.ts"
import { level, nearestPort, onPlane, portMarkup, guideMarkup, guides, preview, type Sketch } from "./sketch.ts"
import { frameView, handles, pos, tuple, view, zoomCamera, zoomLimit, type ClearSpace } from "./camera.ts"
import { onGround, parcelMarkup } from "./parcel.ts"
import { icon, escapeText, symbols } from "../symbols.ts"

export { frameCamera, frameView, handles, localHandle, round, tileCameras, view, wholeHandle } from "./camera.ts"

const limited = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v))
function camerasOverlap(cameras: readonly Camera[]): boolean {
  for (let i = 0; i < cameras.length; i++) {
    const [ax, ay, aw, ah] = cameras[i].rect
    for (let j = i + 1; j < cameras.length; j++) {
      const [bx, by, bw, bh] = cameras[j].rect
      if (Math.min(ax + aw, bx + bw) - Math.max(ax, bx) > 1e-4 && Math.min(ay + ah, by + bh) - Math.max(ay, by) > 1e-4)
        return true
    }
  }
  return false
}
interface Events {
  contentSize(): Point
  reframe(): void
  clearSpace?(frame: HTMLElement, camera: Camera): ClearSpace | undefined
  onViewMove?(): void
  pick(hit?: Pick): void
  camera(id: string, show: boolean): void
  save(cameras: Camera[]): void
  handle(i: number, world: Point, commit: boolean, selectOnly?: boolean, port?: RoadPort): void
  fromPort(): void
  finishSketch(): void
}
interface Frame {
  el: HTMLElement
  reframe: HTMLButtonElement
  camera: Camera
  markup?: string
  overlay: HTMLElement
  ghost?: SVGSVGElement
}
export interface ViewLayout {
  active: string
  enlarged: string
}
type Parcel = (origin: Point, end: Point) => void
interface Draft {
  frame: Frame
  pointerId: number
  origin: Point
  end?: Point
}
export class Stage {
  renderer: T.WebGLRenderer
  host: HTMLElement
  events: Events
  frames: Frame[] = []
  active = ""
  enlarged = ""
  scene?: ViewScene
  entry?: Entry
  dots: Point[] = []
  selected = -1
  rendering: boolean
  pointTool = false
  dragging = false
  flySpeed: "auto" | number = "auto"
  sketch?: Sketch
  private ports: RoadPort[] = []
  private target?: RoadPort
  private feature = 0
  private action?: Parcel
  private draft?: Draft
  private timer = 0
  private request = 0
  private painted?: string
  private moved = false
  private canvas: HTMLCanvasElement
  private paintInFlight?: Promise<void>
  private repaintQueued = false
  private rmbFrame?: Frame
  private rmbLook = false
  private flyKeys = new Set<string>()
  private flyShift = false
  private flyRaf = 0
  private flyLast = 0
  private flyMoved = false
  get pending() {
    return this.moved || this.dragging || this.flyRaf !== 0
  }
  constructor(host: HTMLElement, events: Events, rendering: boolean) {
    this.host = host
    this.events = events
    this.rendering = rendering
    this.renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = T.PCFShadowMap
    this.renderer.setPixelRatio(rendering ? 1 : Math.min(devicePixelRatio, 3))
    this.renderer.setClearColor(0x122a50)
    this.renderer.domElement.addEventListener("webglcontextrestored", () => {
      this.painted = undefined
      this.draw()
    })
    this.canvas = this.renderer.domElement
    host.prepend(this.canvas)
    new ResizeObserver(() => this.draw()).observe(host)
    if (!rendering) {
      window.addEventListener("keydown", this.onFlyKeyDown, true)
      window.addEventListener("keyup", this.onFlyKeyUp, true)
      window.addEventListener("blur", this.stopFly)
    }
  }
  get parcel() {
    return this.action
  }
  set parcel(action: Parcel | undefined) {
    if (action === this.action) return
    this.releaseParcel()
    this.action = action
    if (action) window.addEventListener("keydown", this.escapeParcel, true)
    else window.removeEventListener("keydown", this.escapeParcel, true)
    this.frames.forEach((f) => this.parcelCursor(f))
    this.draw()
  }
  private parcelCursor(f: Frame) {
    f.el.style.cursor = this.action ? "crosshair" : ""
    f.overlay.hidden = !!this.action
  }
  private escapeParcel = (e: KeyboardEvent) => {
    if (e.key !== "Escape") return
    e.preventDefault()
    e.stopPropagation()
    this.finishParcel()
  }
  cameras() {
    return this.frames.map((f) => f.camera)
  }
  get viewLayout(): ViewLayout {
    return { active: this.active, enlarged: this.enlarged }
  }
  current() {
    return this.frames.find((f) => f.camera.id === this.active) ?? this.frames[0]
  }
  setCameras(cameras: Camera[], layout = this.viewLayout) {
    if (this.draft) this.finishParcel()
    clearTimeout(this.timer)
    this.moved = false
    // 移除正在捕获指针的画框后，它将收不到 pointerup。
    this.dragging = false
    for (const { el } of this.frames) {
      el.onpointermove = el.onpointerup = el.onpointercancel = el.onlostpointercapture = null
      el.remove()
    }
    this.active = cameras.some((c) => c.id === layout.active) ? layout.active : cameras[0].id
    if (cameras.some((c) => c.id === layout.enlarged)) {
      this.enlarged = layout.enlarged
    } else if (camerasOverlap(cameras)) {
      this.enlarged = this.active
    } else {
      this.enlarged = ""
    }
    this.frames = structuredClone(cameras).map((camera) => {
      const el = document.createElement("section")
      el.className = "frame"
      el.innerHTML =
        '<div class="view-edge"><button class="tag" title="拖动调整画框位置">' +
        icon(symbols.move, 13) +
        escapeText(camera.name) +
        "</button>" +
        '<button class="expand" title="最大化或还原">' +
        icon(symbols.expand, 15) +
        '</button></div><div class="handles"></div><div class="grip" title="拖动调整大小"></div>' +
        '<button class="reframe" hidden title="保留观察方向，对准当前显示范围">' +
        icon(symbols.focus, 16) +
        "找回作品</button>"
      this.host.append(el)
      const reframe = el.querySelector<HTMLButtonElement>(".reframe")!
      reframe.onpointerdown = (e) => e.stopPropagation()
      reframe.onclick = () => {
        this.activate(camera.id, false)
        this.events.reframe()
      }
      const frame = { el, camera, reframe, overlay: el.querySelector<HTMLElement>(".handles")! }
      this.parcelCursor(frame)
      el.onpointerdown = (e) => this.begin(frame, e)
      el.addEventListener("pointermove", (e) => {
        if (this.sketch && !this.dragging) this.sketchAt(frame, e, this.sketch)
      })
      el.ondblclick = (e) => {
        if (this.sketch) this.events.finishSketch()
        else if (e.target === el) this.maximize(camera.id)
      }
      el.addEventListener("wheel", (e) => this.wheel(frame, e), { passive: false })
      el.oncontextmenu = (e) => e.preventDefault()
      return frame
    })
    this.layout()
  }
  maximize(id: string) {
    this.enlarged = this.enlarged === id ? "" : id
    this.activate(id, false)
    this.layout()
  }
  activate(id: string, show: boolean) {
    this.active = id
    if (this.enlarged) this.enlarged = id
    this.events.camera(id, show)
    this.layout()
  }
  private layout() {
    for (const { el, camera: c } of this.frames) {
      const [x, y, w, h] = this.enlarged ? [0, 0, 1, 1] : c.rect
      const pad = this.enlarged || (this.frames.length === 1 && w === 1 && h === 1) ? 0 : 1.5
      el.hidden = !!this.enlarged && c.id !== this.enlarged
      el.classList.toggle("active", c.id === this.active)
      el.classList.toggle("full", !!this.enlarged)
      Object.assign(el.style, {
        left: "calc(" + 100 * x + "% + " + pad + "px)",
        top: "calc(" + 100 * y + "% + " + pad + "px)",
        width: "calc(" + 100 * w + "% - " + 2 * pad + "px)",
        height: "calc(" + 100 * h + "% - " + 2 * pad + "px)",
      })
    }
    this.draw()
  }
  select(entry?: Entry, i = -1, feature = 0, index?: Map<string, Entry>) {
    this.entry = entry
    this.dots = entry && !entry.hidden ? handles(entry, feature) : []
    const part = entry?.part
    this.feature = feature
    this.ports = []
    this.target = undefined
    if (index && (this.sketch?.road || (this.dots.length && (part?.kind === "road" || part?.kind === "junction"))))
      for (const { part, hidden, pose } of index.values()) {
        if (hidden || part.kind !== "junction") continue
        for (const side of sides) this.ports.push(junctionPort(part, side, pose))
      }
    this.selected = i
    this.draw()
  }
  draw() {
    if (!this.request) this.request = requestAnimationFrame(() => void this.paint())
  }
  private ensureCanvas() {
    const wanted = this.scene?.kind === "r2" ? this.scene.r2.canvas : this.renderer.domElement
    if (wanted !== this.canvas) {
      this.canvas.replaceWith(wanted)
      this.canvas = wanted
      this.painted = undefined
    }
  }
  private projection(f: Frame) {
    return frameView(f.camera, f.el.clientWidth, f.el.clientHeight, this.events.clearSpace?.(f.el, f.camera))
  }
  private updateFrameOverlays(
    scene: ViewScene,
    views: Array<{ f: Frame; w: number; h: number; cam: T.Camera }>,
  ) {
    for (const { f, w, h, cam } of views) {
      const clip = new T.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)
      const visible = new T.Frustum().setFromProjectionMatrix(clip).intersectsBox(scene.bounds)
      const span = f.camera.ortho ?? cam.userData.focusDistance
      f.reframe.hidden =
        !!this.action || (visible && span <= 8 * zoomLimit(f.camera, cam, this.events.contentSize()))
      const dots = this.sketch ? [] : this.dots.map((p) => pos(p).project(cam))
      if (this.draft) this.paintParcel(f, cam)
      const p = this.entry?.part
      let guide
      if (this.sketch) guide = preview(this.sketch, this.target)
      else if (this.entry) guide = guides(this.entry, this.dots, this.feature, this.dragging)
      let tip = " · 拖动平移，滚轮调深度"
      if (p?.kind === "terrain") tip = " · 拖动调整轮廓"
      else if (p?.kind === "road" || p?.kind === "junction") tip = " · 拖动平移，滚轮调高度"
      const portsMarkup =
        this.sketch && !this.sketch.road
          ? ""
          : portMarkup(this.ports, cam, !this.sketch && p?.kind === "junction" ? p.id : undefined, this.target)
      const dotsMarkup = dots
        .map((pt, i) => {
          if (Math.abs(pt.z) > 1 || Math.abs(pt.x) > 1 || Math.abs(pt.y) > 1) return ""
          const cls = i === this.selected ? "dot chosen" : "dot "
          return (
            `<i class="${cls}" data-dot="${i}" title="控制点 ${i + 1}${tip}" ` +
            `style="left:${(pt.x + 1) * 50}%;top:${(1 - pt.y) * 50}%"></i>`
          )
        })
        .join("")
      const markup = portsMarkup + (guide ? guideMarkup(guide, cam, w, h, this.sketch?.points) : "") + dotsMarkup
      if (f.markup !== markup) {
        f.overlay.innerHTML = markup
        f.markup = markup
      }
    }
  }
  async paint(): Promise<void> {
    cancelAnimationFrame(this.request)
    this.request = 0
    const { renderer: r, scene, host } = this
    if (!scene) return
    this.ensureCanvas()
    const W = host.clientWidth,
      H = host.clientHeight
    if (!W || !H) return
    const views = this.frames.flatMap((f) => {
      const { el } = f
      if (el.hidden || !el.clientWidth || !el.clientHeight) return []
      const space = this.events.clearSpace?.(el, f.camera)
      return [
        {
          f,
          w: el.clientWidth,
          h: el.clientHeight,
          x: el.offsetLeft,
          y: H - el.offsetTop - el.clientHeight,
          top: el.offsetTop,
          space,
          cam: frameView(f.camera, el.clientWidth, el.clientHeight, space),
        },
      ]
    })

    // 先同步更新 DOM 覆盖层（控制点、找回作品按钮、绘制引导），保证交互状态零延迟。
    if (!this.rendering) this.updateFrameOverlays(scene, views)

    if (scene.kind === "r2") {
      const dpr = this.rendering ? 1 : Math.min(devicePixelRatio, 3)
      const key = JSON.stringify([
        "r2",
        scene.r2.id,
        scene.r2.settingsVersion,
        W,
        H,
        dpr,
        views.map(({ w, h, x, top, cam }) => [w, h, x, top, cam.matrixWorld.elements, cam.projectionMatrix.elements]),
      ])
      if (key === this.painted) {
        if (this.paintInFlight) await this.paintInFlight
        return
      }
      if (this.paintInFlight) {
        this.repaintQueued = true
        await this.paintInFlight
        return
      }
      this.painted = key
      const r2Views = views.map(({ f, w, h, x, top, space }) => ({
        camera: f.camera,
        space,
        x,
        y: top,
        w,
        h,
      }))
      const job = scene.r2
        .render(W, H, dpr, r2Views)
        .catch((e) => {
          this.painted = undefined
          throw e
        })
        .finally(() => {
          if (this.paintInFlight === job) this.paintInFlight = undefined
          if (this.repaintQueued) {
            this.repaintQueued = false
            this.draw()
          }
        })
      this.paintInFlight = job
      await job
      return
    }

    const size = r.getSize(new T.Vector2())
    if (W !== size.x || H !== size.y) {
      r.setSize(W, H, false)
      this.painted = undefined
    }
    const key = scene.preview
      ? undefined
      : JSON.stringify([
          scene.scene.id,
          W,
          H,
          views.map(({ w, h, x, y, cam }) => [w, h, x, y, cam.matrixWorld.elements, cam.projectionMatrix.elements]),
        ])
    const redraw = !key || key !== this.painted
    if (redraw) {
      this.painted = undefined
      r.setScissorTest(false)
      r.setViewport(0, 0, W, H)
      r.clear()
      r.setScissorTest(true)
      for (const { w, h, x, y, cam } of views) {
        r.setViewport(x, y, w, h)
        r.setScissor(x, y, w, h)
        r.render(scene.scene, cam)
      }
      r.setScissorTest(false)
      this.painted = key
    }
  }
  sample(u: number, v: number) {
    const clientX = u * this.host.clientWidth,
      clientY = v * this.host.clientHeight
    for (const f of [...this.frames].reverse()) {
      const box = f.el.getBoundingClientRect()
      if (f.el.hidden || clientX < box.left || clientX >= box.right || clientY < box.top || clientY >= box.bottom)
        continue
      const hit = this.hit(f, { clientX, clientY })
      if (hit) return { camera: f.camera.id, ...hit, point: tuple(hit.point), normal: tuple(hit.normal) }
      break
    }
    return null
  }
  async capture() {
    // Render the active view alone, even if another floating view covers part of it.
    const frame = this.current(),
      w = frame.el.clientWidth,
      h = frame.el.clientHeight
    if (!this.scene || !w || !h) return
    if (this.scene.kind === "r2") {
      return this.scene.r2.capture(frame.camera, w, h, "image/png")
    }
    this.painted = undefined
    const renderer = this.renderer
    renderer.setSize(w, h, false)
    renderer.setScissorTest(false)
    renderer.render(this.scene.scene, view(frame.camera, w / h))
    const png = renderer.domElement.toDataURL("image/png")
    await this.paint()
    return png
  }
  async captureCover(width = 640, height = 480) {
    const frame = this.frames[0] ?? this.current()
    if (!this.scene || !frame) return
    if (this.scene.kind === "r2") {
      return this.scene.r2.capture(frame.camera, width, height, "image/jpeg", 0.88)
    }
    this.painted = undefined
    const renderer = this.renderer
    const prevRatio = renderer.getPixelRatio()
    renderer.setPixelRatio(1)
    renderer.setSize(width, height, false)
    renderer.setScissorTest(false)
    renderer.render(this.scene.scene, view(frame.camera, width / height))
    const jpeg = renderer.domElement.toDataURL("image/jpeg", 0.88)
    renderer.setPixelRatio(prevRatio)
    await this.paint()
    return jpeg
  }
  private rayAt(f: Frame, e: { clientX: number; clientY: number }) {
    const box = f.el.getBoundingClientRect()
    const ndc = new T.Vector2(
      ((e.clientX - box.left) * 2) / box.width - 1,
      1 - ((e.clientY - box.top) * 2) / box.height,
    )
    const ray = new T.Raycaster()
    ray.setFromCamera(ndc, this.projection(f))
    return ray
  }
  private hit(f: Frame, e: { clientX: number; clientY: number }) {
    if (!this.scene) return undefined
    if (this.scene.kind === "r2") {
      const box = f.el.getBoundingClientRect()
      return this.scene.r2.pick(
        f.camera,
        box.width,
        box.height,
        e.clientX - box.left,
        e.clientY - box.top,
        this.events.clearSpace?.(f.el, f.camera),
      )
    }
    return this.scene.pick(this.rayAt(f, e))
  }
  private sketchAt(f: Frame, e: PointerEvent, sketch: Sketch) {
    this.target = sketch.road
      ? nearestPort(this.ports, this.projection(f), f.el.getBoundingClientRect(), e)
      : undefined
    sketch.cursor = this.target?.point ?? onPlane(this.rayAt(f, e).ray, sketch.plane, e.ctrlKey)
    this.draw()
    return sketch.cursor
  }
  private beginSketch(f: Frame, e: PointerEvent, sketch: Sketch) {
    if (sketch.closed && sketch.points.length >= 3) {
      const p = pos(sketch.points[0]).project(this.projection(f))
      const box = f.el.getBoundingClientRect()
      const dx = box.left + ((1 + p.x) * box.width) / 2 - e.clientX
      const dy = box.top + ((1 - p.y) * box.height) / 2 - e.clientY
      if (Math.hypot(dx, dy) <= 9) return this.events.finishSketch()
    }
    const push = (event: PointerEvent) => {
      const p = this.sketchAt(f, event, sketch)
      if (!p || sketch.points.at(-1)?.every((v, i) => v === p[i])) return false
      if (!sketch.points.length && this.target) {
        sketch.start = this.target
        sketch.plane = level(IDENTITY, p[1])
      } else if (this.target) sketch.end = this.target
      sketch.points.push(p)
      return true
    }
    if (!push(e)) return
    if (sketch.end) return this.events.finishSketch()
    this.dragging = true
    f.el.setPointerCapture(e.pointerId)
    f.el.onpointermove = (ev) => {
      if (ev.pointerId === e.pointerId) this.sketchAt(f, ev, sketch)
    }
    f.el.onpointerup =
      f.el.onpointercancel =
      f.el.onlostpointercapture =
        (ev) => {
          if (ev.pointerId !== e.pointerId) return
          f.el.onpointermove = f.el.onpointerup = f.el.onpointercancel = f.el.onlostpointercapture = null
          this.dragging = false
          if (ev.type !== "pointerup") sketch.points.pop()
          else if (Math.hypot(ev.clientX - e.clientX, ev.clientY - e.clientY) > 5 && push(ev) && !sketch.closed)
            this.events.finishSketch()
          this.draw()
        }
  }
  private paintParcel(f: Frame, camera: T.Camera) {
    if (f.el.hidden || !this.draft) return
    if (!this.draft.end) {
      f.ghost?.replaceChildren()
      return
    }
    if (!f.ghost) {
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg")
      svg.setAttribute("class", "parcel")
      svg.style.cssText = "pointer-events:none;position:absolute;inset:0;width:100%;height:100%"
      f.el.prepend(svg)
      f.ghost = svg
    }
    f.ghost.innerHTML = parcelMarkup(camera, f.el.clientWidth, f.el.clientHeight, this.draft.origin, this.draft.end)
  }
  private beginParcel(f: Frame, e: PointerEvent) {
    const groundAt = (ev: PointerEvent) => {
      const ray = this.rayAt(f, ev)
      return onGround(ray.ray, ray.camera!)
    }
    const origin = groundAt(e)
    if (!origin) return this.finishParcel()
    const draft: Draft = { frame: f, pointerId: e.pointerId, origin }
    this.draft = draft
    this.dragging = true
    f.el.setPointerCapture(e.pointerId)
    const move = (ev: PointerEvent) => {
      if (ev.pointerId !== draft.pointerId) return
      draft.end = groundAt(ev)
      // 拖动时只更新 SVG。昂贵的三维场景和体素缓存均无需刷新。
      for (const frame of this.frames) {
        if (frame.el.clientHeight) this.paintParcel(frame, this.projection(frame))
      }
    }
    f.el.onpointermove = move
    f.el.onpointerup = (ev) => {
      if (ev.pointerId !== draft.pointerId) return
      this.finishParcel(groundAt(ev))
    }
    f.el.onpointercancel = f.el.onlostpointercapture = (ev) => {
      if (ev.pointerId === draft.pointerId) this.finishParcel()
    }
    move(e)
  }
  private finishParcel(end?: Point) {
    const callback = this.action,
      origin = this.draft?.origin
    this.parcel = undefined
    if (origin && end && origin[0] !== end[0] && origin[2] !== end[2]) callback?.(origin, end)
    else callback?.(ORIGIN, ORIGIN)
  }
  private releaseParcel() {
    if (!this.draft) return
    const {
      frame: { el },
      pointerId,
    } = this.draft
    el.onpointermove = el.onpointerup = el.onpointercancel = el.onlostpointercapture = null
    if (el.hasPointerCapture(pointerId)) el.releasePointerCapture(pointerId)
    this.draft = undefined
    this.dragging = false
    for (const frame of this.frames) {
      frame.ghost?.remove()
      frame.ghost = undefined
    }
  }
  flush() {
    clearTimeout(this.timer)
    if (this.moved) {
      this.moved = false
      this.events.save(this.cameras())
    }
  }
  private begin(f: Frame, e: PointerEvent) {
    if (this.dragging || this.rendering) return
    // preventDefault 会让焦点停在搜索框，后续 F / S 等快捷键就会变成输入。
    this.host.focus({ preventScroll: true })
    if (!f.el.isConnected) return
    const t = e.target as HTMLElement
    if (t.closest(".expand")) return this.maximize(f.camera.id)
    const tag = !!t.closest(".tag"),
      resize = t.classList.contains("grip")
    e.preventDefault()
    this.activate(f.camera.id, tag)
    if (this.action && !tag && !resize && e.button === 0 && !e.shiftKey) return this.beginParcel(f, e)
    if (!tag && !resize && e.button === 0 && !e.altKey && !e.shiftKey) {
      if (!this.sketch && t.dataset.port != null) this.events.fromPort()
      if (this.sketch) return this.beginSketch(f, e, this.sketch)
    }
    // A navigation gesture that starts over a handle must not edit the model.
    const idx = e.button === 0 && !e.altKey && t.dataset.dot != null ? Number(t.dataset.dot) : -1
    const c = f.camera,
      eye = pos(c.eye),
      target = pos(c.target),
      original = [...c.rect]
    const cam = this.projection(f)
    const anchor = idx < 0 ? target : pos(this.dots[idx])
    const entry = this.entry,
      kind = entry?.part.kind
    const flat =
      idx >= 0 && entry && (kind === "road" || kind === "junction" || kind === "terrain")
        ? level(entry.pose, toLocal(entry.pose, this.dots[idx])[1])
        : undefined
    const endpoint = kind === "road" && (idx === 0 || idx === this.dots.length - 1)
    const depth = c.ortho ? 1 : -anchor.clone().applyMatrix4(cam.matrixWorldInverse).z
    const units = (2 * depth) / (cam.projectionMatrix.elements[5] * f.el.clientHeight)
    this.dragging = true
    const rmbGesture = !tag && !resize && idx < 0 && e.button === 2
    if (rmbGesture) {
      this.rmbFrame = f
      this.rmbLook = false
    }
    f.el.setPointerCapture(e.pointerId)
    let moved = false
    let prevX = e.clientX
    let prevY = e.clientY
    f.el.onpointermove = (ev) => {
      if (ev.pointerId !== e.pointerId) return
      const dx = ev.clientX - e.clientX,
        dy = ev.clientY - e.clientY
      const stepDx = ev.clientX - prevX,
        stepDy = ev.clientY - prevY
      prevX = ev.clientX
      prevY = ev.clientY
      if (!moved && Math.hypot(dx, dy) < 2) return
      moved = true
      if (tag || resize) {
        if (this.enlarged) return
        const [x, y, W, H] = original,
          u = dx / this.host.clientWidth,
          v = dy / this.host.clientHeight
        c.rect = resize
          ? [x, y, limited(W + u, Math.min(0.14, 1 - x), 1 - x), limited(H + v, Math.min(0.14, 1 - y), 1 - y)]
          : [limited(x + u, 0, 1 - W), limited(y + v, 0, 1 - H), W, H]
        this.layout()
      } else if (rmbGesture && this.rmbLook) {
        // 第一人称漫游视角：绕眼睛原地转向（保持观察距离不变）。
        const curEye = pos(c.eye)
        const dir = pos(c.target).sub(curEye)
        const dist = Math.max(0.5, dir.length())
        dir.divideScalar(dist)
        const yaw = Math.atan2(dir.x, -dir.z) - stepDx * 0.0045
        const pitch = limited(Math.asin(limited(dir.y, -1, 1)) - stepDy * 0.0045, -1.52, 1.52)
        const nextDir = new T.Vector3(
          Math.sin(yaw) * Math.cos(pitch),
          Math.sin(pitch),
          -Math.cos(yaw) * Math.cos(pitch),
        )
        c.target = tuple(curEye.addScaledVector(nextDir, dist))
      } else if (idx >= 0 || e.button !== 0 || e.shiftKey) {
        const delta = new T.Vector3(dx, -dy, 0).multiplyScalar(units).applyQuaternion(cam.quaternion)
        if (idx >= 0) {
          this.target = endpoint ? nearestPort(this.ports, cam, f.el.getBoundingClientRect(), ev) : undefined
          const next = flat ? onPlane(this.rayAt(f, ev).ray, flat, ev.ctrlKey) : undefined
          const fallback = anchor.clone().add(delta)
          if (ev.ctrlKey) fallback.round()
          if (flat) flat.projectPoint(fallback, fallback)
          this.selected = idx
          this.dots[idx] = this.target?.point ?? next ?? tuple(fallback)
          this.events.handle(idx, this.dots[idx], false, false, this.target)
        } else {
          c.eye = tuple(eye.clone().sub(delta))
          c.target = tuple(target.clone().sub(delta))
        }
      } else {
        const sph = new T.Spherical().setFromVector3(eye.clone().sub(target))
        sph.theta -= dx * 0.008
        sph.phi -= dy * 0.008
        sph.makeSafe()
        c.eye = tuple(new T.Vector3().setFromSpherical(sph).add(target))
      }
      this.events.onViewMove?.()
      this.draw()
    }
    f.el.onpointerup =
      f.el.onpointercancel =
      f.el.onlostpointercapture =
        (ev) => {
          if (ev.pointerId !== e.pointerId) return
          f.el.onpointermove = f.el.onpointerup = f.el.onpointercancel = f.el.onlostpointercapture = null
          this.dragging = false
          const wasFly = this.rmbLook
          if (rmbGesture) {
            this.rmbFrame = undefined
            this.rmbLook = false
            for (const k of ["w", "a", "s", "d", "q", "e"]) this.flyKeys.delete(k)
          }
          if (!moved && !wasFly && ev.type !== "pointerup") return
          if (idx >= 0) {
            this.selected = idx
            this.events.handle(idx, this.dots[idx], true, !moved, this.target)
            this.target = undefined
          } else if (moved || wasFly) {
            this.moved = true
            this.flush()
          } else if (!tag && !resize && e.button === 0) this.events.pick(this.hit(f, ev))
        }
  }
  private onFlyKeyDown = (e: KeyboardEvent) => {
    if (this.rendering || !this.frames.length) return
    if (e.ctrlKey || e.metaKey || e.altKey) return
    const target = e.target as Element | null
    if (target?.matches("input,select,textarea")) return
    if (document.querySelector("dialog[open],:popover-open")) return
    if (this.sketch || this.action) return
    const key = e.key.toLowerCase()
    const isWasd = key === "w" || key === "a" || key === "s" || key === "d" || key === "q" || key === "e"
    const isArrow =
      key === "arrowup" ||
      key === "arrowdown" ||
      key === "arrowleft" ||
      key === "arrowright" ||
      key === "pageup" ||
      key === "pagedown"
    if (isWasd) {
      if (!this.rmbFrame) return
      this.rmbLook = true
    } else if (!isArrow) {
      if (e.key === "Shift") this.flyShift = true
      return
    }
    e.preventDefault()
    e.stopPropagation()
    this.flyShift = e.shiftKey
    this.flyKeys.add(key)
    this.startFly()
  }
  private onFlyKeyUp = (e: KeyboardEvent) => {
    if (e.key === "Shift") this.flyShift = false
    const key = e.key.toLowerCase()
    if (!this.flyKeys.delete(key)) return
    if (!this.flyKeys.size) this.stopFly()
  }
  private startFly() {
    if (this.flyRaf) return
    this.flyLast = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(0.1, Math.max(0.001, (now - this.flyLast) / 1000))
      this.flyLast = now
      const frame = this.rmbFrame ?? this.current()
      if (!frame || !this.flyKeys.size) {
        this.stopFly()
        return
      }
      const c = frame.camera
      const eye = pos(c.eye)
      const target = pos(c.target)
      const forward = target.clone().sub(eye)
      const dist = Math.max(1, forward.length())
      forward.divideScalar(dist)
      const worldUp = new T.Vector3(0, 1, 0)
      const right = new T.Vector3().crossVectors(forward, worldUp)
      if (right.lengthSq() < 1e-6) right.set(1, 0, 0)
      else right.normalize()
      const move = new T.Vector3()
      if (this.flyKeys.has("w") || this.flyKeys.has("arrowup")) move.add(forward)
      if (this.flyKeys.has("s") || this.flyKeys.has("arrowdown")) move.sub(forward)
      if (this.flyKeys.has("d") || this.flyKeys.has("arrowright")) move.add(right)
      if (this.flyKeys.has("a") || this.flyKeys.has("arrowleft")) move.sub(right)
      if (this.flyKeys.has("e") || this.flyKeys.has("pageup")) move.add(worldUp)
      if (this.flyKeys.has("q") || this.flyKeys.has("pagedown")) move.sub(worldUp)
      if (move.lengthSq() > 0) {
        const base =
          this.flySpeed === "auto" ? Math.max(12, Math.min(400, (c.ortho ?? dist) * 0.65)) : this.flySpeed
        const speed = base * (this.flyShift ? 3 : 1)
        move.normalize().multiplyScalar(speed * dt)
        c.eye = tuple(eye.add(move))
        c.target = tuple(target.add(move))
        this.flyMoved = true
        this.events.onViewMove?.()
        this.draw()
      }
      this.flyRaf = requestAnimationFrame(tick)
    }
    this.flyRaf = requestAnimationFrame(tick)
  }
  private stopFly = () => {
    if (this.flyRaf) {
      cancelAnimationFrame(this.flyRaf)
      this.flyRaf = 0
    }
    this.flyKeys.clear()
    this.flyShift = false
    if (this.flyMoved) {
      this.flyMoved = false
      this.moved = true
      clearTimeout(this.timer)
      this.timer = window.setTimeout(() => this.flush(), 250)
    }
  }
  private wheel(f: Frame, e: WheelEvent) {
    e.preventDefault()
    if (this.dragging || this.rendering) return
    if (!e.deltaY) return
    if (this.active !== f.camera.id) this.activate(f.camera.id, false)
    const c = f.camera
    const dot = (e.target as HTMLElement).dataset.dot
    const i = dot != null ? Number(dot) : this.pointTool ? this.selected : -1
    const delta = limited(e.deltaY * (e.deltaMode ? 12 : 1), -200, 200)
    const p = this.entry?.part
    if (i >= 0 && this.dots[i] && !e.altKey && !this.sketch && p?.kind !== "terrain") {
      if (p?.kind === "road" && ((i === 0 && p.start) || (i === p.points.length - 1 && p.end))) return
      const vertical = p?.kind === "road" || p?.kind === "junction"
      const axis = vertical ? new T.Vector3(0, -1, 0) : pos(c.target).sub(pos(c.eye)).normalize()
      const d = axis.multiplyScalar(((e.shiftKey ? 0.1 : 1) * delta) / 100)
      this.dots[i] = tuple(pos(this.dots[i]).add(d))
      this.events.handle(i, this.dots[i], true)
    } else {
      const ray = this.rayAt(f, e)
      const limit = zoomLimit(c, ray.camera!, this.events.contentSize())
      f.camera = zoomCamera(c, ray.ray, Math.exp(delta * 0.0018), limit)
      if (f.camera === c) return
      this.moved = true
      clearTimeout(this.timer)
      this.timer = window.setTimeout(() => this.flush(), 250)
    }
    this.draw()
  }
}
