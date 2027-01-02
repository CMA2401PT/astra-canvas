/// <reference types="@webgpu/types" />
import { Vector3, type Box3 } from "three"
import { createColorPass, type ColorFilter, type ColorPass } from "neomega-r2-color"
import {
  createRenderer,
  ObjectRegistry,
  PreviewClock,
  WorldSession,
  type Camera as R2Camera,
  type CaptureSession,
  type FrameOutput,
  type LightingOptions,
  type PreviewTier,
  type Renderer,
  type Tier,
} from "neomega-r2-core"
import type { Camera, Project } from "../../scene/types.ts"
import type { ClearSpace } from "./camera.ts"
import type { Pick } from "./graphics.ts"
import {
  buildLightingOptions,
  defaultRenderSettings,
  LIGHTING_PRESETS,
  presetForEnvironment,
  resolveBackdropHex,
  type R2RenderSettings,
} from "./r2-lighting.ts"
import { compilePaletteTextureSet } from "./r2-palette.ts"
import { astraCameraToR2, computeTilesBounds, pickScene, sceneVerticalRange } from "./r2-pick.ts"
import { AstraDataSource, memoryResourceReader, type R2SceneSource } from "./r2-source.ts"

export { astraCameraToR2, computeTilesBounds, pickScene, sceneVerticalRange, type R2SceneSource }

/** 对称配对的 4× 旋转网格超采样偏移（前两样本与全部四样本质心均严格在像素中心 (0,0)，静止收敛零画面微跳）。 */
const RGSS_4X: ReadonlyArray<[number, number, number]> = [
  [-0.125, -0.375, 0.5],
  [0.125, 0.375, 0.5],
  [0.375, -0.125, 0.5],
  [-0.375, 0.125, 0.5],
]

export interface R2ViewRect {
  camera: Camera
  space?: ClearSpace
  /** Canvas-local CSS pixels from top-left. */
  x: number
  y: number
  w: number
  h: number
}

export interface R2RenderStatus {
  shownTier: PreviewTier
  compilingTiers: Tier[]
  accumulatedSamples: number
  sampleSize: [number, number]
  photoKind: "photo" | "export" | null
  photoSamples: number
  photoTotal: number
  photoWaiting: boolean
  error?: string
}

export interface R2HeadlessOptions {
  tier?: Tier
  samples?: number
  overrides?: Partial<R2RenderSettings>
}

interface ActivePhotoJob {
  capture: CaptureSession
  kind: "photo" | "export"
  tier: Tier
  name: string
  supersample: number
  finishing: boolean
  pixelW: number
  pixelH: number
}

interface GPUContext {
  colors: ColorPass[]
  renderer: Renderer
  session: WorldSession
  source: AstraDataSource
  ctx: GPUCanvasContext
  format: GPUTextureFormat
  blitPipeline: GPURenderPipeline
  blitSampler: GPUSampler
}

interface IdleAccumTarget {
  scene: R2SceneSource
  r2Cam: R2Camera
  lighting: LightingOptions
  pixelW: number
  pixelH: number
  vx: number
  vy: number
  vw: number
  vh: number
  sampleW: number
  sampleH: number
  tier: PreviewTier
}

const BLIT_WGSL = /* wgsl */ `
@group(0) @binding(0) var srcTex: texture_2d<f32>;
@group(0) @binding(1) var srcSamp: sampler;

struct VSOut {
  @builtin(position) pos: vec4f,
  @location(0) uv: vec2f,
};

@vertex
fn vs(@builtin(vertex_index) idx: u32) -> VSOut {
  var p = array<vec2f, 3>(vec2f(-1.0, -1.0), vec2f(3.0, -1.0), vec2f(-1.0, 3.0));
  var uv = array<vec2f, 3>(vec2f(0.0, 1.0), vec2f(2.0, 1.0), vec2f(0.0, -1.0));
  var out: VSOut;
  out.pos = vec4f(p[idx], 0.0, 1.0);
  out.uv = uv[idx];
  return out;
}

@fragment
fn fs(in: VSOut) -> @location(0) vec4f {
  return textureSampleLevel(srcTex, srcSamp, in.uv, 0.0);
}
`

function clearColorFor(settings: R2RenderSettings, environment?: Project["scene"]["environment"]) {
  const hex = resolveBackdropHex(settings.backdropMode, settings.backdropColor, environment)
  if (hex && /^#[0-9a-fA-F]{6}$/.test(hex)) {
    return {
      r: parseInt(hex.slice(1, 3), 16) / 255,
      g: parseInt(hex.slice(3, 5), 16) / 255,
      b: parseInt(hex.slice(5, 7), 16) / 255,
      a: 1,
    }
  }
  return { r: 18 / 255, g: 42 / 255, b: 80 / 255, a: 1 }
}

function resolveViewSampleRect(
  v: R2ViewRect,
  pixelW: number,
  pixelH: number,
  dpr: number,
  maxDim: number,
  resolutionScale: number,
) {
  const vx = Math.max(0, Math.round(v.x * dpr))
  const vy = Math.max(0, Math.round(v.y * dpr))
  const vw = Math.max(1, Math.min(pixelW - vx, Math.round(v.w * dpr)))
  const vh = Math.max(1, Math.min(pixelH - vy, Math.round(v.h * dpr)))
  const scale = Math.min(resolutionScale, maxDim / Math.max(vw, vh))
  return {
    vx,
    vy,
    vw,
    vh,
    sampleW: Math.max(1, Math.round(vw * scale)),
    sampleH: Math.max(1, Math.round(vh * scale)),
  }
}

/**
 * 共享 WebGPU 射线渲染视口：
 * - 坐标约定：`R2ViewRect` 使用画布左上角原点的 CSS 像素，配合 `dpr` 转换为设备像素。
 * - 所有权：`R2Viewport` 独占持有 `Renderer`（`GPUDevice`）、`WorldSession`、每视口独立的 `ColorPass`
 *   以及拍照/静止累积 `CaptureSession`；退出时调用 `dispose()` 统一释放。
 * - 容错：渲染档位编译与拍照失败写入 `status.error`；`ensureGPU()` 失败时清空 `gpuPromise` 允许重试。
 */
export class R2Viewport {
  readonly canvas: HTMLCanvasElement
  private readonly gpuCanvas: HTMLCanvasElement
  private readonly displayCtx: CanvasRenderingContext2D
  private gpuPromise?: Promise<GPUContext>
  private gpu?: GPUContext
  private queue: Promise<unknown> = Promise.resolve()
  private currentScene?: R2SceneSource
  private currentTextureKey = ""
  private disposed = false

  private _settings: R2RenderSettings = defaultRenderSettings()
  private _settingsVersion = 1
  private _environment?: Project["scene"]["environment"]
  private headless?: R2HeadlessOptions

  private shownTier: PreviewTier = "shading"
  private compiling = new Set<Tier>()
  private compileJobs = new Map<Tier, Promise<void>>()
  private sampleSize: [number, number] = [0, 0]
  private idleGen = 0
  private idleRaf = 0
  private idleTimer = 0
  private readonly clock = new PreviewClock()
  private lastAnimationDraw = -Infinity
  private idleCaptures: CaptureSession[] = []
  private previewTargets: IdleAccumTarget[] = []
  private comparing = false
  private photo: ActivePhotoJob | null = null
  private photoWaiting = false
  private photoRaf = 0
  private lastError?: string
  private lastRenderArgs?: {
    scene: R2SceneSource
    canvasW: number
    canvasH: number
    dpr: number
    views: R2ViewRect[]
  }

  onStatusChange?: (status: R2RenderStatus) => void
  onRepaintNeeded?: () => void
  onPreviewFrame?: (device: GPUDevice, frame: FrameOutput) => void
  onPhotoDownload?: (blob: Blob, name: string) => void

  get settings(): R2RenderSettings {
    return this._settings
  }

  get settingsVersion(): number {
    return this._settingsVersion
  }

  get isCapturing(): boolean {
    return this.photo !== null || this.photoWaiting
  }

  get status(): R2RenderStatus {
    return {
      shownTier: this.shownTier,
      compilingTiers: [...this.compiling],
      accumulatedSamples: this.idleCaptures.length
        ? Math.min(...this.idleCaptures.map((c) => c.samples))
        : (this.gpu?.renderer.accumulated ?? 0),
      sampleSize: [this.sampleSize[0], this.sampleSize[1]],
      photoKind: this.photo?.kind ?? (this.photoWaiting ? "photo" : null),
      photoSamples: this.photo?.capture.samples ?? 0,
      photoTotal: this.photo?.kind === "export" ? this.photo.supersample ** 2 : 0,
      photoWaiting: this.photoWaiting,
      error: this.lastError,
    }
  }

  private emitStatus() {
    this.onStatusChange?.(this.status)
  }

  constructor() {
    this.canvas = document.createElement("canvas")
    this.canvas.style.display = "block"
    this.canvas.style.width = "100%"
    this.canvas.style.height = "100%"
    this.gpuCanvas = document.createElement("canvas")
    const displayCtx = this.canvas.getContext("2d")
    if (!displayCtx) throw Error("无法创建 2D 显示画布上下文")
    this.displayCtx = displayCtx
  }

  setHeadlessOptions(opts?: R2HeadlessOptions) {
    this.headless = opts
    if (opts?.overrides) {
      this._settings = { ...this._settings, ...opts.overrides }
      if (opts.tier && opts.tier !== "accumulation") this._settings.tier = opts.tier
      this._settingsVersion++
    }
  }

  private effectiveSettings(): R2RenderSettings {
    if (!this.headless?.overrides) return this._settings
    return { ...this._settings, ...this.headless.overrides }
  }

  syncEnvironment(environment?: Project["scene"]["environment"]) {
    if (environment === this._environment) return
    this._environment = environment
    if (this._settings.preset === "scene") {
      const base = LIGHTING_PRESETS[presetForEnvironment(environment)]
      this._settings = {
        ...this._settings,
        ...base,
        preset: "scene",
        backdropMode: "scene",
        timeFlow: this._settings.timeFlow,
        ...(this.headless?.overrides ?? {}),
      }
      this.cancelIdleAccumulation()
      this._settingsVersion++
      this.emitStatus()
    }
  }

  setSettings(next: R2RenderSettings) {
    this.cancelIdleAccumulation()
    this._settings = { ...next }
    this.lastError = undefined
    this._settingsVersion++
    if (this.gpu) {
      if (next.tier !== this.shownTier && this.gpu.renderer.ready(next.tier)) {
        this.shownTier = next.tier
      } else if (!this.gpu.renderer.ready(next.tier)) {
        void this.ensureTier(next.tier)
      }
      if (next.stillAccumulation && !this.gpu.renderer.ready("accumulation")) {
        void this.ensureTier("accumulation")
      }
    }
    this.emitStatus()
  }

  /** 更新当前调色滤镜引用；递增版本号使 `Stage.paint()` 缓存失效（滑条实时预览仍走 `refreshFilter()`）。 */
  setFilter(filter?: ColorFilter) {
    if (this._settings.filter === filter) return
    this._settings = { ...this._settings, filter }
    this._settingsVersion++
  }

  compareFilter(pressed: boolean) {
    this.comparing = pressed
    this.refreshFilter()
  }

  /** 每个同时显示的视口保留独立输出，避免多相机合成时覆盖前一个视口。 */
  private graded(gpu: GPUContext, frame: FrameOutput, index = 0, preview = true) {
    const device = gpu.renderer.device
    if (preview && index === 0) this.onPreviewFrame?.(device, frame)
    if (preview && this.comparing) return frame.color
    while (gpu.colors.length <= index) gpu.colors.push(createColorPass(device))
    return gpu.colors[index].apply(frame, this._settings.filter).color
  }

  /** 只重新合成已完成的 HDR 帧，调色和按住对比都保留原来的采样历史。 */
  refreshFilter() {
    const gpu = this.gpu
    if (!gpu || this.disposed || this.isCapturing) return
    const targets = this.previewTargets
    const frames = targets.map((_, i) => (targets.length === 1 ? gpu.renderer.frame : this.idleCaptures[i]?.frame))
    if (!targets.length || frames.some((frame) => !frame)) {
      this._settingsVersion++
      this.onRepaintNeeded?.()
      return
    }
    const first = targets[0]
    const blits = targets.map(({ vx, vy, vw, vh }, i) => ({
      view: this.graded(gpu, frames[i]!, i).createView(),
      vx,
      vy,
      vw,
      vh,
    }))
    this.blitToDisplay(gpu, first.scene.environment, first.pixelW, first.pixelH, blits)
  }

  private ensureTier(tier: Tier): Promise<void> {
    if (!this.gpu) return Promise.resolve()
    const renderer = this.gpu.renderer
    if (renderer.ready(tier)) return Promise.resolve()
    const existing = this.compileJobs.get(tier)
    if (existing) return existing
    this.compiling.add(tier)
    this.emitStatus()
    const promise = renderer
      .compile(tier)
      .then(() => {
        if (this.disposed) return
        if (tier !== "accumulation" && this._settings.tier === tier) this.shownTier = tier
        this._settingsVersion++
        this.onRepaintNeeded?.()
      })
      .catch((err) => {
        this.lastError = err instanceof Error ? err.message : String(err)
      })
      .finally(() => {
        this.compiling.delete(tier)
        this.compileJobs.delete(tier)
        this.emitStatus()
      })
    this.compileJobs.set(tier, promise)
    return promise
  }

  cancelIdleAccumulation() {
    this.idleGen++
    for (const capture of this.idleCaptures) capture.dispose()
    this.idleCaptures = []
    this.previewTargets = []
    if (this.idleRaf) {
      cancelAnimationFrame(this.idleRaf)
      this.idleRaf = 0
    }
    if (this.idleTimer) {
      clearTimeout(this.idleTimer)
      this.idleTimer = 0
    }
    this.gpu?.renderer.cancelAccumulation()
  }

  /** 昼夜开关只控制太阳，水波独立推进。停稳累积时两者共用暂停的时钟。 */
  advancePreview(now: number, dt: number): boolean {
    const s = this._settings
    if (this.disposed || this.headless || this.isCapturing || !this.currentScene) return false
    if (!this.clock.advance(now, dt, s.stillAccumulation)) return false
    if (s.timeFlow) {
      this._settings = { ...s, time: (s.time + dt * 0.1) % 24, manualSun: false }
    } else if (s.tier !== "shading" || !this.gpu?.renderer.catalog.water || now - this.lastAnimationDraw < 80) {
      return false
    }
    this.lastAnimationDraw = now
    this._settingsVersion++
    return true
  }

  private scheduleIdleRefinement(target: IdleAccumTarget) {
    if (this.disposed || this.photo || this.photoWaiting || this.headless || !this.gpu) return
    this.previewTargets = [target]
    if (!this._settings.stillAccumulation) {
      this.emitStatus()
      return
    }
    const gen = ++this.idleGen
    const runPathAccumulation = () => {
      if (this.disposed || gen !== this.idleGen || !this._settings.stillAccumulation || this.photo || this.photoWaiting) {
        return
      }
      const gpu = this.gpu
      if (!gpu) return
      if (!gpu.renderer.ready("accumulation")) {
        void this.ensureTier("accumulation").then(() => {
          if (!this.disposed && gen === this.idleGen && this._settings.stillAccumulation) {
            this.idleRaf = requestAnimationFrame(runPathAccumulation)
          }
        })
        return
      }
      const limit = this._settings.maxSamples
      if (limit > 0 && gpu.renderer.accumulated >= limit) {
        this.emitStatus()
        return
      }
      const rendered = gpu.renderer.render(target.r2Cam, {
        ...target.lighting,
        width: target.sampleW,
        height: target.sampleH,
        tier: target.tier,
        accumulate: true,
      })
      if (!rendered) {
        this.idleRaf = requestAnimationFrame(runPathAccumulation)
        return
      }
      void gpu.renderer.frameDone.then(() => {
        if (this.disposed || gen !== this.idleGen || this.photo || this.photoWaiting) return
        const frame = gpu.renderer.frame
        if (frame) {
          this.blitToDisplay(gpu, target.scene.environment, target.pixelW, target.pixelH, [
            { view: this.graded(gpu, frame).createView(), vx: target.vx, vy: target.vy, vw: target.vw, vh: target.vh },
          ])
        }
        this.emitStatus()
        if (limit === 0 || gpu.renderer.accumulated < limit) {
          this.idleRaf = requestAnimationFrame(runPathAccumulation)
        }
      })
    }
    this.idleTimer = window.setTimeout(runPathAccumulation, this.clock.remaining(performance.now()))
  }

  private scheduleMultiViewAccumulation(targets: IdleAccumTarget[]) {
    if (!this._settings.stillAccumulation || !targets.length || this.headless || this.isCapturing) return
    this.previewTargets = targets
    const gen = ++this.idleGen
    let displayed = 0
    const step = () => {
      const gpu = this.gpu
      if (!gpu || this.disposed || gen !== this.idleGen || this.isCapturing) return
      const limit = this._settings.maxSamples
      try {
        if (!this.idleCaptures.length) {
          for (const t of targets) {
            this.idleCaptures.push(
              gpu.renderer.createCapture(t.r2Cam, {
                ...t.lighting,
                width: t.sampleW,
                height: t.sampleH,
                tier: "accumulation",
                bounces: 1,
              }),
            )
          }
        }
        const samples = Math.min(...this.idleCaptures.map((c) => c.samples))
        if (samples > displayed) {
          const first = targets[0]
          const blits = targets.map(({ vx, vy, vw, vh }, i) => ({
            view: this.graded(gpu, this.idleCaptures[i].frame!, i).createView(),
            vx,
            vy,
            vw,
            vh,
          }))
          this.blitToDisplay(gpu, first.scene.environment, first.pixelW, first.pixelH, blits)
          displayed = samples
          this.emitStatus()
        }
        if (limit > 0 && samples >= limit) return
        for (const capture of this.idleCaptures) {
          if (capture.samples === samples) capture.step()
        }
        this.idleRaf = requestAnimationFrame(step)
      } catch (err) {
        this.cancelIdleAccumulation()
        this.lastError = String(err)
        this.emitStatus()
      }
    }
    this.idleTimer = window.setTimeout(step, this.clock.remaining(performance.now()))
  }

  async togglePhotoCapture(camera: Camera, cssWidth: number, cssHeight: number, title: string): Promise<void> {
    if (this.photo?.kind === "photo") {
      await this.finishPhoto(true)
      return
    }
    if (this.photoWaiting) {
      this.photoWaiting = false
      this.emitStatus()
      return
    }
    if (this.photo) return
    const gpu = await this.ensureGPU()
    if (!gpu.renderer.ready("accumulation")) {
      this.photoWaiting = true
      this.emitStatus()
      try {
        await this.ensureTier("accumulation")
      } finally {
        if (!this.photoWaiting) return
      }
    }
    if (!this.currentScene) {
      this.photoWaiting = false
      this.emitStatus()
      return
    }
    this.startPhotoJob("photo", camera, cssWidth, cssHeight, title)
  }

  async startExportCapture(camera: Camera, cssWidth: number, cssHeight: number, title: string): Promise<void> {
    if (this.photo?.kind === "export") {
      await this.finishPhoto(false)
      return
    }
    if (this.photo || !this.currentScene) return
    await this.ensureGPU()
    this.startPhotoJob("export", camera, cssWidth, cssHeight, title)
  }

  cancelPhotoCapture() {
    this.photoWaiting = false
    if (this.photo) {
      void this.finishPhoto(false)
      return
    }
    this.emitStatus()
  }

  private captureTierFor(kind: "photo" | "export", gpu: GPUContext): Tier {
    if (kind === "photo") return "accumulation"
    if (this._settings.stillAccumulation && gpu.renderer.ready("accumulation")) return "accumulation"
    return this.shownTier
  }

  private startPhotoJob(kind: "photo" | "export", camera: Camera, cssWidth: number, cssHeight: number, title: string) {
    const gpu = this.gpu
    const scene = this.currentScene
    if (!gpu || !scene || cssWidth <= 0 || cssHeight <= 0) return
    this.photoWaiting = false
    this.cancelIdleAccumulation()

    const s = this._settings
    const scale = kind === "photo" ? s.photoScale : s.exportScale
    const maxEdge = gpu.renderer.maxTextureSize
    const factor = Math.min(
      scale,
      maxEdge / Math.max(cssWidth, cssHeight),
      Math.sqrt(24e6 / Math.max(1, cssWidth * cssHeight)),
    )
    const width = Math.max(1, Math.round(cssWidth * factor))
    const height = Math.max(1, Math.round(cssHeight * factor))
    const supersample = kind === "export" ? s.exportSupersample : 1
    const tier = this.captureTierFor(kind, gpu)

    const lighting = buildLightingOptions(s, scene.environment, scene.bounds, this.clock.seconds)
    const r2Cam = astraCameraToR2(camera, width, height)
    const capture = gpu.renderer.createCapture(r2Cam, { ...lighting, width, height, tier, supersample, bounces: 4 })
    const stamp = new Date().toTimeString().slice(0, 8).replaceAll(":", "")
    const name = `${title || "astra"}-${stamp}-${kind === "photo" ? "photo" : tier}.png`
    this.sampleSize = [width, height]
    this.photo = {
      capture,
      kind,
      tier,
      name,
      supersample,
      finishing: false,
      pixelW: Math.max(1, Math.round(cssWidth * Math.min(devicePixelRatio, 3))),
      pixelH: Math.max(1, Math.round(cssHeight * Math.min(devicePixelRatio, 3))),
    }
    this.emitStatus()
    this.pumpPhoto()
  }

  private pumpPhoto() {
    if (this.photoRaf || !this.photo || this.photo.finishing || this.disposed) return
    const tick = () => {
      this.photoRaf = 0
      const job = this.photo
      const gpu = this.gpu
      const scene = this.currentScene
      if (!job || job.finishing || !gpu || !scene || this.disposed) return
      try {
        job.capture.step()
      } catch (err) {
        this.lastError = err instanceof Error ? err.message : String(err)
        void this.finishPhoto(false)
        return
      }
      if (job.capture.frame) {
        this.blitToDisplay(gpu, scene.environment, job.pixelW, job.pixelH, [
          { view: this.graded(gpu, job.capture.frame).createView(), vx: 0, vy: 0, vw: job.pixelW, vh: job.pixelH },
        ])
      }
      this.emitStatus()
      if (job.capture.complete) {
        void this.finishPhoto(true)
        return
      }
      this.photoRaf = requestAnimationFrame(tick)
    }
    this.photoRaf = requestAnimationFrame(tick)
  }

  private async finishPhoto(download: boolean) {
    const job = this.photo
    if (!job || job.finishing) return
    job.finishing = true
    if (this.photoRaf) {
      cancelAnimationFrame(this.photoRaf)
      this.photoRaf = 0
    }
    try {
      if (download && job.capture.frame && this.gpu) {
        const color = this.graded(this.gpu, job.capture.frame, 0, false)
        const canvas = await this.readTexture(this.gpu.renderer.device, color)
        const blob = canvas && (await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png")))
        if (blob) this.onPhotoDownload?.(blob, job.name)
      }
    } catch (err) {
      this.lastError = err instanceof Error ? err.message : String(err)
    } finally {
      job.capture.dispose()
      this.photo = null
      this.emitStatus()
      if (this.lastRenderArgs) {
        const a = this.lastRenderArgs
        this.onRepaintNeeded?.()
        void this.renderViews(a.scene, a.canvasW, a.canvasH, a.dpr, a.views)
      }
    }
  }

  private async readTexture(device: GPUDevice, texture: GPUTexture) {
    const w = texture.width
    const h = texture.height
    const row = w * 4
    const pitch = Math.ceil(row / 256) * 256
    const batch = Math.max(1, Math.min(h, Math.floor(device.limits.maxBufferSize / pitch)))
    const packed = new Uint8Array(row * h)
    const batches: Array<{ buffer: GPUBuffer; first: number; height: number }> = []
    try {
      const enc = device.createCommandEncoder()
      for (let first = 0; first < h; first += batch) {
        const bh = Math.min(batch, h - first)
        const buffer = device.createBuffer({
          size: pitch * bh,
          usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ,
        })
        batches.push({ buffer, first, height: bh })
        enc.copyTextureToBuffer({ texture, origin: [0, first] }, { buffer, bytesPerRow: pitch }, [w, bh])
      }
      device.queue.submit([enc.finish()])
      for (const { buffer, first, height } of batches) {
        await buffer.mapAsync(GPUMapMode.READ)
        const data = new Uint8Array(buffer.getMappedRange())
        for (let y = 0; y < height; y++) {
          packed.set(data.subarray(y * pitch, y * pitch + row), (first + y) * row)
        }
        buffer.unmap()
      }
    } finally {
      for (const { buffer } of batches) buffer.destroy()
    }
    const offscreen = document.createElement("canvas")
    offscreen.width = w
    offscreen.height = h
    const ctx2d = offscreen.getContext("2d")
    if (!ctx2d) return null
    ctx2d.putImageData(
      new ImageData(new Uint8ClampedArray(packed.buffer, packed.byteOffset, packed.byteLength), w, h),
      0,
      0,
    )
    return offscreen
  }

  private blitToDisplay(
    gpu: GPUContext,
    environment: Project["scene"]["environment"] | undefined,
    pixelW: number,
    pixelH: number,
    blits: Array<{ view: GPUTextureView; vx: number; vy: number; vw: number; vh: number }>,
  ) {
    const { renderer, ctx, blitPipeline, blitSampler } = gpu
    const device = renderer.device
    if (this.gpuCanvas.width !== pixelW || this.gpuCanvas.height !== pixelH) {
      this.gpuCanvas.width = pixelW
      this.gpuCanvas.height = pixelH
    }
    if (this.canvas.width !== pixelW || this.canvas.height !== pixelH) {
      this.canvas.width = pixelW
      this.canvas.height = pixelH
    }
    const clearValue = clearColorFor(this._settings, environment)
    const swapView = ctx.getCurrentTexture().createView()
    const enc = device.createCommandEncoder()
    const pass = enc.beginRenderPass({
      colorAttachments: [{ view: swapView, loadOp: "clear", clearValue, storeOp: "store" }],
    })
    pass.setPipeline(blitPipeline)
    for (const b of blits) {
      const bindGroup = device.createBindGroup({
        layout: blitPipeline.getBindGroupLayout(0),
        entries: [
          { binding: 0, resource: b.view },
          { binding: 1, resource: blitSampler },
        ],
      })
      pass.setViewport(b.vx, b.vy, b.vw, b.vh, 0, 1)
      pass.setScissorRect(b.vx, b.vy, b.vw, b.vh)
      pass.setBindGroup(0, bindGroup)
      pass.draw(3)
    }
    pass.end()
    device.queue.submit([enc.finish()])
    // 在同一同步帧内经 GPU 纹理邮箱复制到持久化 2D 显示画布，零 CPU 读回且支持跨帧 toDataURL/drawImage。
    this.displayCtx.drawImage(this.gpuCanvas, 0, 0)
  }

  private enqueue<T>(fn: () => Promise<T>): Promise<T> {
    const next = this.queue.then(fn, fn)
    this.queue = next.catch(() => {})
    return next
  }

  private ensureGPU(bounds?: Box3): Promise<GPUContext> {
    if (this.gpu) return Promise.resolve(this.gpu)
    if (this.gpuPromise) return this.gpuPromise
    this.gpuPromise = (async () => {
      const initial = compilePaletteTextureSet({}, []).textureSet
      const renderer = await createRenderer({
        vertical: bounds && sceneVerticalRange(bounds),
        tier: "shading",
        readResource: memoryResourceReader(initial),
      })
      if (this.disposed) {
        renderer.dispose()
        throw Error("视口已关闭")
      }
      const device = renderer.device
      const ctx = this.gpuCanvas.getContext("webgpu")
      if (!ctx) {
        renderer.dispose()
        throw Error("无法创建 WebGPU 画布上下文")
      }
      const format = navigator.gpu.getPreferredCanvasFormat()
      ctx.configure({ device, format, alphaMode: "opaque" })

      const module = device.createShaderModule({ code: BLIT_WGSL })
      const blitPipeline = device.createRenderPipeline({
        layout: "auto",
        vertex: { module, entryPoint: "vs" },
        fragment: { module, entryPoint: "fs", targets: [{ format }] },
      })
      const blitSampler = device.createSampler({ minFilter: "linear", magFilter: "linear" })

      const source = new AstraDataSource()
      const session = new WorldSession(renderer, source, { registry: new ObjectRegistry() })
      const bundle: GPUContext = { renderer, session, source, ctx, format, blitPipeline, blitSampler, colors: [] }
      this.gpu = bundle
      return bundle
    })().catch((e) => {
      this.gpuPromise = undefined
      throw e
    })
    return this.gpuPromise
  }

  /** 将当前活跃的场景同步到 GPU（支持整场景切换或增量区域更新）。 */
  syncScene(scene: R2SceneSource, dirtyRegions: Set<string> | "all"): Promise<void> {
    return this.enqueue(async () => {
      if (this.disposed) return
      this.syncEnvironment(scene.environment)
      this.cancelIdleAccumulation()
      const gpu = await this.ensureGPU(scene.bounds)
      if (!this.disposed) await this.installScene(gpu, scene, dirtyRegions)
    })
  }

  private async installScene(gpu: GPUContext, scene: R2SceneSource, dirtyRegions: Set<string> | "all") {
    const vertical = sceneVerticalRange(scene.bounds)
    const current = gpu.session.gpu.vertical
    if (current.minY !== vertical.minY || current.height !== vertical.height) {
      this.cancelIdleAccumulation()
      gpu.session.dispose()
      gpu.session = new WorldSession(gpu.renderer, gpu.source, { registry: new ObjectRegistry(), vertical })
      this.currentScene = undefined
    }
    const { session, source } = gpu
    const needTextures = scene.textureKey !== this.currentTextureKey
    const center = scene.bounds.getCenter(new Vector3())
    const size = scene.bounds.getSize(new Vector3())
    const halfSpan = Math.max(size.x, size.z) / 2 + 128
    const farRadius = Math.min(120, Math.max(8, Math.ceil(halfSpan / 16)))
    source.setScene(scene, this.currentScene !== scene || needTextures ? "all" : dirtyRegions)
    session.focus([center.x, center.y, center.z], { nearRadius: 0, farRadius })
    if (needTextures) {
      await session.setTextures(scene.textureSet)
      this.currentTextureKey = scene.textureKey
    }
    await session.waitUntilReady({ objects: false })
    this.currentScene = scene
  }

  /** 在单画布上合成一个或多个视口。 */
  renderViews(scene: R2SceneSource, canvasW: number, canvasH: number, dpr: number, views: R2ViewRect[]): Promise<void> {
    if (this.disposed || !canvasW || !canvasH || !views.length || this.photo) return Promise.resolve()
    this.syncEnvironment(scene.environment)
    const now = performance.now()
    const cameras = views.map(({ camera, w, h, space }, i) => {
      const pose = astraCameraToR2(camera, w, h, space)
      this.clock.observe(pose, now, i)
      return pose
    })
    this.lastRenderArgs = { scene, canvasW, canvasH, dpr, views }
    if (this.gpu && this.gpu.colors.length > views.length) {
      for (const pass of this.gpu.colors.splice(views.length)) pass.dispose()
    }
    this.cancelIdleAccumulation()

    const s = this.effectiveSettings()
    const headlessTier = this.headless?.tier
    const headlessSamples = Math.max(1, Math.round(this.headless?.samples ?? 1))

    if (
      this.gpu &&
      !this.headless &&
      !headlessTier &&
      headlessSamples === 1 &&
      this.currentScene === scene &&
      this.currentTextureKey === scene.textureKey &&
      views.length === 1
    ) {
      const pending = this.tryRenderSyncSingleView(this.gpu, scene, s, canvasW, canvasH, dpr, views[0], cameras[0])
      if (pending) return pending
    }

    return this.enqueue(async () => {
      if (this.disposed || !canvasW || !canvasH || !views.length || this.photo) return
      const gpu = await this.ensureGPU(scene.bounds)
      if (this.disposed) return
      const { renderer } = gpu
      if (this.currentScene !== scene || this.currentTextureKey !== scene.textureKey) {
        await this.installScene(gpu, scene, "all")
      }
      const desiredTier: Tier = headlessTier ?? s.tier
      if (desiredTier === "accumulation" || headlessSamples > 1) {
        await renderer.compile("accumulation")
      } else if (!renderer.ready(desiredTier)) {
        if (headlessTier) await renderer.compile(desiredTier)
        else void this.ensureTier(desiredTier)
      }
      const activeTier: PreviewTier =
        desiredTier !== "accumulation" && renderer.ready(desiredTier) ? desiredTier : this.shownTier
      this.shownTier = activeTier

      const pixelW = Math.max(1, Math.round(canvasW * dpr))
      const pixelH = Math.max(1, Math.round(canvasH * dpr))
      const lighting = buildLightingOptions(s, scene.environment, scene.bounds, this.headless ? 0 : this.clock.seconds)
      const device = renderer.device
      const tempTextures: GPUTexture[] = []
      const blits: Array<{ view: GPUTextureView; vx: number; vy: number; vw: number; vh: number }> = []
      const targets: IdleAccumTarget[] = []
      try {
        for (let i = 0; i < views.length; i++) {
          const rect = resolveViewSampleRect(
            views[i],
            pixelW,
            pixelH,
            dpr,
            renderer.maxTextureSize,
            headlessTier || headlessSamples > 1 ? 1 : s.resolution,
          )
          this.sampleSize = [rect.sampleW, rect.sampleH]
          const r2Cam = cameras[i]
          await this.renderTargetFrame(renderer, r2Cam, lighting, rect.sampleW, rect.sampleH, desiredTier, activeTier, headlessSamples)
          const frame = renderer.frame
          if (!frame) continue
          if (!this.headless && (s.stillAccumulation || views.length === 1)) {
            targets.push({ scene, r2Cam, lighting, pixelW, pixelH, ...rect, tier: activeTier })
          }
          const color = this.graded(gpu, frame, i, !this.headless)
          if (views.length === 1) {
            blits.push({ view: color.createView(), vx: rect.vx, vy: rect.vy, vw: rect.vw, vh: rect.vh })
          } else {
            const copy = device.createTexture({
              size: [frame.width, frame.height],
              format: color.format,
              usage: GPUTextureUsage.COPY_DST | GPUTextureUsage.TEXTURE_BINDING,
            })
            tempTextures.push(copy)
            const enc = device.createCommandEncoder()
            enc.copyTextureToTexture({ texture: color }, { texture: copy }, [frame.width, frame.height])
            device.queue.submit([enc.finish()])
            blits.push({ view: copy.createView(), vx: rect.vx, vy: rect.vy, vw: rect.vw, vh: rect.vh })
          }
        }
        this.blitToDisplay(gpu, scene.environment, pixelW, pixelH, blits)
        await device.queue.onSubmittedWorkDone()
        if (targets.length === 1) this.scheduleIdleRefinement(targets[0])
        else if (targets.length > 1) this.scheduleMultiViewAccumulation(targets)
        this.emitStatus()
      } finally {
        for (const t of tempTextures) t.destroy()
      }
    })
  }

  private tryRenderSyncSingleView(
    gpu: GPUContext,
    scene: R2SceneSource,
    s: R2RenderSettings,
    canvasW: number,
    canvasH: number,
    dpr: number,
    view: R2ViewRect,
    r2Cam: R2Camera,
  ): Promise<void> | null {
    if (!gpu.renderer.ready(s.tier)) void this.ensureTier(s.tier)
    const activeTier: PreviewTier = gpu.renderer.ready(s.tier) ? s.tier : this.shownTier
    this.shownTier = activeTier
    const pixelW = Math.max(1, Math.round(canvasW * dpr))
    const pixelH = Math.max(1, Math.round(canvasH * dpr))
    const rect = resolveViewSampleRect(view, pixelW, pixelH, dpr, gpu.renderer.maxTextureSize, s.resolution)
    const lighting = buildLightingOptions(s, scene.environment, scene.bounds, this.clock.seconds)
    if (!gpu.renderer.render(r2Cam, { ...lighting, width: rect.sampleW, height: rect.sampleH, tier: activeTier })) {
      return null
    }
    this.sampleSize = [rect.sampleW, rect.sampleH]
    const frame = gpu.renderer.frame
    if (frame) {
      this.blitToDisplay(gpu, scene.environment, pixelW, pixelH, [
        { view: this.graded(gpu, frame).createView(), vx: rect.vx, vy: rect.vy, vw: rect.vw, vh: rect.vh },
      ])
    }
    this.scheduleIdleRefinement({ scene, r2Cam, lighting, pixelW, pixelH, ...rect, tier: activeTier })
    return this.enqueue(async () => {
      await Promise.all([gpu.renderer.frameDone, gpu.renderer.device.queue.onSubmittedWorkDone()])
    })
  }

  private async renderTargetFrame(
    renderer: Renderer,
    r2Cam: R2Camera,
    lighting: LightingOptions,
    sampleW: number,
    sampleH: number,
    desiredTier: Tier,
    activeTier: PreviewTier,
    headlessSamples: number,
  ) {
    if (desiredTier === "accumulation" || headlessSamples > 1) {
      const count = Math.max(1, headlessSamples)
      await renderer.render(r2Cam, {
        ...lighting,
        width: sampleW,
        height: sampleH,
        tier: activeTier,
        accumulate: false,
        synchronize: true,
      })
      for (let k = 0; k < count; k++) {
        await renderer.render(r2Cam, {
          ...lighting,
          width: sampleW,
          height: sampleH,
          tier: activeTier,
          accumulate: true,
          synchronize: true,
        })
      }
      return
    }
    if (this.headless) {
      for (let k = 0; k < RGSS_4X.length; k++) {
        await renderer.render(r2Cam, {
          ...lighting,
          width: sampleW,
          height: sampleH,
          tier: activeTier,
          aaSample: k,
          jitter: RGSS_4X[k],
          synchronize: true,
        })
      }
      return
    }
    await renderer.render(r2Cam, { ...lighting, width: sampleW, height: sampleH, tier: activeTier, synchronize: true })
  }

  /** 同步 CPU 3D DDA 精确拾取（委托纯函数 `pickScene`）。 */
  pickSync(
    scene: R2SceneSource,
    camera: Camera,
    w: number,
    h: number,
    x: number,
    y: number,
    space?: ClearSpace,
  ): Pick | undefined {
    return pickScene(scene, camera, w, h, x, y, space)
  }

  /** 离屏渲染单一机位为 PNG / JPEG DataURL，不修改屏幕画布尺寸与内容。 */
  capture(
    scene: R2SceneSource,
    camera: Camera,
    width: number,
    height: number,
    mime: "image/png" | "image/jpeg",
    quality?: number,
  ): Promise<string | undefined> {
    return this.enqueue(async () => {
      if (this.disposed || width <= 0 || height <= 0) return undefined
      const gpu = await this.ensureGPU(scene.bounds)
      const { renderer } = gpu
      if (this.disposed) return undefined
      if (this.currentScene !== scene || this.currentTextureKey !== scene.textureKey) {
        await this.installScene(gpu, scene, "all")
      }
      const lighting = buildLightingOptions(this.effectiveSettings(), scene.environment, scene.bounds, 0)
      const r2Cam = astraCameraToR2(camera, width, height)
      const activeTier: PreviewTier = renderer.ready(this._settings.tier) ? this._settings.tier : this.shownTier
      for (let k = 0; k < RGSS_4X.length; k++) {
        await renderer.render(r2Cam, {
          ...lighting,
          width,
          height,
          tier: activeTier,
          aaSample: k,
          jitter: RGSS_4X[k],
          synchronize: true,
        })
      }
      if (!renderer.frame || this.disposed) return undefined
      const color = this.graded(gpu, renderer.frame, 0, false)
      const canvas = await this.readTexture(renderer.device, color)
      return canvas?.toDataURL(mime, quality)
    })
  }

  dispose() {
    this.disposed = true
    this.cancelIdleAccumulation()
    if (this.photoRaf) {
      cancelAnimationFrame(this.photoRaf)
      this.photoRaf = 0
    }
    this.photo?.capture.dispose()
    this.photo = null
    if (this.gpu) {
      for (const pass of this.gpu.colors) pass.dispose()
      this.gpu.session.dispose()
      this.gpu.renderer.dispose()
      this.gpu = undefined
    }
    this.gpuPromise = undefined
    this.currentScene = undefined
    this.currentTextureKey = ""
  }
}
