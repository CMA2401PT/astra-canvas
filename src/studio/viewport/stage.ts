import * as T from "three"
import type { Camera, Part, Point } from "../../scene/types.ts"
import type { Bounds } from "../../geometry/bounds.ts"
import type { Pick, ViewScene } from "./graphics.ts"
import { envelope, toLocal, toWorld, type Entry } from "../../scene/document.ts"
import { IDENTITY, ORIGIN, map3 } from "../../geometry/math.ts"
import { onGround, parcelMarkup } from "./parcel.ts"
import { icon, escapeText, symbols } from "../symbols.ts"

const pos = (p: Point) => new T.Vector3(...p)
const limited = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v))
export const round = (x: number) => Math.round(x * 10000) / 10000
const tuple = (v: T.Vector3) => map3((i) => round(v.getComponent(i)))
export function view(c: Camera, aspect: number) {
  const h = ((c.ortho ?? 1) * Math.max(1, (c.fitAspect ?? 0) / aspect)) / 2,
    w = h * aspect
  const eye = pos(c.eye),
    target = pos(c.target)
  const far = Math.max(10000, eye.distanceTo(target) * 20, h * 10)
  const cam = c.ortho
    ? new T.OrthographicCamera(-w, w, h, -h, 0.01, far)
    : new T.PerspectiveCamera(c.fov, aspect, 0.01, far)
  cam.position.copy(eye)
  cam.userData.focusDistance = eye.distanceTo(target)
  cam.lookAt(target)
  cam.updateMatrixWorld()
  return cam
}
/** Fit the corners in camera space, allowing a cell of extra space for the sampled surface. */
export function frameCamera(c: Camera, bounds: Bounds, aspect: number): Camera {
  const direction = pos(c.eye).sub(pos(c.target)).normalize()
  const rotation = view(c, aspect).quaternion.clone().invert()
  const tangent = Math.tan((c.fov * Math.PI) / 360)
  let width = 4,
    height = 4,
    distance = 4
  for (let bits = 0; bits < 8; bits++) {
    const { x, y, z } = pos(map3((i) => ((bits >> i) & 1 ? 1 : -1) * (bounds.size[i] / 2 + 1))).applyQuaternion(
      rotation,
    )
    width = Math.max(width, Math.abs(x) * 2.2)
    height = Math.max(height, Math.abs(y) * 2.2)
    distance = Math.max(distance, z + (1.1 * Math.max(Math.abs(x) / aspect, Math.abs(y))) / tangent)
  }
  const target = bounds.center
  const eye = map3((i) => target[i] + direction.getComponent(i) * distance)
  return { ...c, eye, target, ...(c.ortho && { ortho: height, fitAspect: width / height }) }
}
// The same off-centre projection drives drawing, picking and control-point drags.
// A viewport keeps its world-space camera when the inspector opens or closes.
type ClearSpace = { x: number; width: number; height: number }
export function frameView(c: Camera, w: number, h: number, space?: ClearSpace) {
  if (!space) return view(c, w / h)
  const { x, width, height } = space
  const cam = view(c, width / height)
  if (cam instanceof T.PerspectiveCamera) cam.zoom = Math.min(1, width / height / (w / h))
  cam.setViewOffset(width, height, -x, 0, w, h)
  return cam
}
export function wholeHandle(p: Part): boolean {
  return p.kind === "group" || (p.kind === "face" && p.points.length > 96)
}
export function handles(entry: Entry): Point[] {
  const { part, pose } = entry
  if (part.kind === "group") return [pose.origin]
  if (wholeHandle(part)) return [toWorld(pose, envelope(part)[0])]
  return ("points" in part ? part.points : [part.center]).map((p) => toWorld(pose, p))
}
export function localHandle(entry: Entry, world: Point): Point {
  const whole = wholeHandle(entry.part)
  if (whole && entry.part.kind === "face") {
    // 锚点在网格中心，平移量是父组坐标系下的局部原点。
    const anchor = handles(entry)[0]
    world = map3((i) => entry.pose.origin[i] + world[i] - anchor[i])
  }
  const q = toLocal(whole ? (entry.parent?.pose ?? IDENTITY) : entry.pose, world)
  return map3((i) => round(q[i]))
}
interface Events {
  clearSpace?(frame: HTMLElement): ClearSpace | undefined
  pick(hit?: Pick): void
  camera(id: string, show: boolean): void
  save(cameras: Camera[]): void
  handle(i: number, world: Point, commit: boolean, selectOnly?: boolean): void
}
interface Frame {
  el: HTMLElement
  camera: Camera
  markup?: string
  overlay: HTMLElement
  ghost?: SVGSVGElement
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
  private action?: Parcel
  private draft?: Draft
  private timer = 0
  private request = 0
  private moved = false
  get pending() {
    return this.moved || this.dragging
  }
  constructor(host: HTMLElement, events: Events, rendering: boolean) {
    this.host = host
    this.events = events
    this.rendering = rendering
    this.renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = T.PCFShadowMap
    this.renderer.setPixelRatio(rendering ? 1 : Math.min(devicePixelRatio, 2))
    this.renderer.setClearColor(0x122a50)
    host.prepend(this.renderer.domElement)
    new ResizeObserver(() => this.draw()).observe(host)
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
  current() {
    return this.frames.find((f) => f.camera.id === this.active) ?? this.frames[0]
  }
  setCameras(cameras: Camera[]) {
    if (this.draft) this.finishParcel()
    clearTimeout(this.timer)
    this.moved = false
    this.frames.forEach((f) => f.el.remove())
    if (!cameras.some((c) => c.id === this.active)) this.active = cameras[0].id
    if (!cameras.some((c) => c.id === this.enlarged)) this.enlarged = ""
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
        '</button></div><div class="handles"></div><div class="grip" title="拖动调整大小"></div>'
      this.host.append(el)
      const frame = { el, camera, overlay: el.querySelector<HTMLElement>(".handles")! }
      this.parcelCursor(frame)
      el.onpointerdown = (e) => this.begin(frame, e)
      el.ondblclick = (e) => {
        if (e.target === el) this.maximize(camera.id)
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
  select(entry?: Entry, i = -1) {
    this.entry = entry
    this.dots = entry && !entry.hidden ? handles(entry) : []
    this.selected = i
    this.draw()
  }
  draw() {
    if (!this.request) this.request = requestAnimationFrame(() => this.paint())
  }
  private projection(f: Frame) {
    return frameView(f.camera, f.el.clientWidth, f.el.clientHeight, this.events.clearSpace?.(f.el))
  }
  paint() {
    cancelAnimationFrame(this.request)
    this.request = 0
    const { renderer: r, scene, host } = this
    if (!scene) return
    const W = host.clientWidth,
      H = host.clientHeight
    if (!W || !H) return
    const size = r.getSize(new T.Vector2())
    if (W !== size.x || H !== size.y) r.setSize(W, H, false)
    r.setScissorTest(false)
    r.setViewport(0, 0, W, H)
    r.clear()
    r.setScissorTest(true)
    for (const f of this.frames) {
      if (f.el.hidden) continue
      const w = f.el.clientWidth,
        h = f.el.clientHeight
      if (!w || !h) continue
      const x = f.el.offsetLeft,
        y = H - f.el.offsetTop - h
      r.setViewport(x, y, w, h)
      r.setScissor(x, y, w, h)
      const cam = this.projection(f)
      r.render(scene.scene, cam)
      if (this.rendering) continue
      const dots = this.dots.map((p) => pos(p).project(cam))
      if (this.draft) this.paintParcel(f, cam)
      const p = this.entry?.part
      const lines =
        p && (p.kind === "line" || (p.kind === "face" && !p.triangles)) && dots.length > 1 && dots.length < 500
      const path =
        lines && dots.every((p) => Math.abs(p.z) < 1)
          ? '<svg width="100%" height="100%"><polyline points="' +
            dots.map((p) => [((1 + p.x) * w) / 2, ((1 - p.y) * h) / 2].join(",")).join(" ") +
            '"/></svg>'
          : ""
      const markup =
        path +
        dots
          .map((p, i) =>
            Math.abs(p.z) > 1 || Math.abs(p.x) > 1 || Math.abs(p.y) > 1
              ? ""
              : '<i class="dot ' +
                (i === this.selected ? "chosen" : "") +
                '" data-dot="' +
                i +
                '" title="控制点 ' +
                (i + 1) +
                ' · 拖动平移，滚轮调深度" style="left:' +
                (p.x + 1) * 50 +
                "%;top:" +
                (1 - p.y) * 50 +
                '%"></i>',
          )
          .join("")
      if (f.markup !== markup) {
        f.overlay.innerHTML = markup
        f.markup = markup
      }
    }
    r.setScissorTest(false)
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
  capture() {
    // Render the active view alone, even if another floating view covers part of it.
    const frame = this.current(),
      w = frame.el.clientWidth,
      h = frame.el.clientHeight
    const renderer = this.renderer
    if (!this.scene || !w || !h) return
    renderer.setSize(w, h, false)
    renderer.setScissorTest(false)
    renderer.render(this.scene.scene, view(frame.camera, w / h))
    const png = renderer.domElement.toDataURL("image/png")
    this.paint()
    return png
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
    return this.scene?.pick(this.rayAt(f, e))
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
    f.ghost.innerHTML = parcelMarkup(
      camera,
      f.el.clientWidth,
      f.el.clientHeight,
      this.draft.origin,
      this.draft.end,
    )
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
    const t = e.target as HTMLElement
    if (t.closest(".expand")) return this.maximize(f.camera.id)
    const tag = !!t.closest(".tag"),
      resize = t.classList.contains("grip")
    e.preventDefault()
    this.activate(f.camera.id, tag)
    if (this.action && !tag && !resize && e.button === 0 && !e.shiftKey) return this.beginParcel(f, e)
    const idx = t.dataset.dot == null ? -1 : Number(t.dataset.dot)
    const c = f.camera,
      eye = pos(c.eye),
      target = pos(c.target),
      original = [...c.rect]
    const cam = this.projection(f)
    const anchor = idx < 0 ? target : pos(this.dots[idx])
    const depth = c.ortho ? 1 : -anchor.clone().applyMatrix4(cam.matrixWorldInverse).z
    const units = (2 * depth) / (cam.projectionMatrix.elements[5] * f.el.clientHeight)
    this.dragging = true
    f.el.setPointerCapture(e.pointerId)
    let moved = false
    f.el.onpointermove = (ev) => {
      const dx = ev.clientX - e.clientX,
        dy = ev.clientY - e.clientY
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
      } else if (idx >= 0 || e.button !== 0 || e.shiftKey) {
        const delta = new T.Vector3(dx, -dy, 0).multiplyScalar(units).applyQuaternion(cam.quaternion)
        if (idx >= 0) {
          const next = anchor.clone().add(delta)
          if (ev.ctrlKey) next.round()
          this.selected = idx
          this.dots[idx] = tuple(next)
          this.events.handle(idx, this.dots[idx], false)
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
      this.draw()
    }
    f.el.onpointerup = f.el.onpointercancel = (ev) => {
      f.el.onpointermove = f.el.onpointerup = f.el.onpointercancel = null
      this.dragging = false
      if (idx >= 0) {
        this.selected = idx
        this.events.handle(idx, this.dots[idx], true, !moved)
      } else if (moved) {
        this.moved = true
        this.flush()
      } else if (!tag && !resize && e.button === 0) this.events.pick(this.hit(f, ev))
    }
  }
  private wheel(f: Frame, e: WheelEvent) {
    e.preventDefault()
    if (this.dragging || this.rendering) return
    this.activate(f.camera.id, false)
    const c = f.camera,
      eye = pos(c.eye),
      target = pos(c.target)
    const dot = (e.target as HTMLElement).dataset.dot
    const i = dot != null ? Number(dot) : this.pointTool ? this.selected : -1
    const delta = limited(e.deltaY * (e.deltaMode ? 12 : 1), -200, 200)
    if (i >= 0 && this.dots[i] && !e.altKey) {
      const d = target
        .sub(eye)
        .normalize()
        .multiplyScalar(((e.shiftKey ? 0.1 : 1) * delta) / 100)
      this.dots[i] = tuple(pos(this.dots[i]).add(d))
      this.events.handle(i, this.dots[i], true)
    } else {
      const factor = Math.exp(delta * 0.0018)
      if (c.ortho) c.ortho = round(limited(c.ortho * factor, 0.1, 1e6))
      else {
        const v = eye.sub(target)
        c.eye = tuple(v.setLength(limited(v.length() * factor, 0.05, 1e6)).add(target))
      }
      this.moved = true
      clearTimeout(this.timer)
      this.timer = window.setTimeout(() => this.flush(), 250)
    }
    this.draw()
  }
}
