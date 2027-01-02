/// <reference types="@webgpu/types" />
import * as T from "three"
import {
  cameraRay,
  createRenderer,
  encodeRegion,
  ObjectRegistry,
  regionKey,
  WorldSession,
  type Camera as R2Camera,
  type CaptureSession,
  type DataSource,
  type LightingOptions,
  type PreviewTier,
  type Renderer,
  type SectionBlocks,
  type TextureSet,
  type Tier,
  type WantChange,
  type WorldSink,
} from "neomega-r2-core"
import type { Camera, Point, Project } from "../../scene/types.ts"
import {
  SECTION_EDGE,
  SECTION_MASK,
  SECTION_SHIFT,
  SECTION_VOL,
  sectionCell,
  tileCellAt,
  tileMaterialAt,
  type SectionTile,
} from "../../voxel/section.ts"
import { connectedHash, tileRowAt, type Assignment, type TileBinding } from "../../java/bindings.ts"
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
import {
  compilePaletteTextureSet,
  PALETTE_VARIANTS,
  paletteVariantIndex,
  type CompiledPalette,
} from "./r2-palette.ts"

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))

/** 对称配对的 4× 旋转网格超采样偏移（前两样本与全部四样本质心均严格在像素中心 (0,0)，静止收敛零画面微跳）。 */
const RGSS_4X: ReadonlyArray<[number, number, number]> = [
  [-0.125, -0.375, 0.5],
  [0.125, 0.375, 0.5],
  [0.375, -0.125, 0.5],
  [-0.375, 0.125, 0.5],
]

/** 把 Astra 相机（含避让侧栏的偏心投影 ClearSpace）精确换算为 r2-core 相机契约。 */
export function astraCameraToR2(c: Camera, w: number, h: number, space?: ClearSpace): R2Camera {
  const dx = c.target[0] - c.eye[0]
  const dy = c.target[1] - c.eye[1]
  const dz = c.target[2] - c.eye[2]
  const len = Math.hypot(dx, dy, dz) || 1
  const fx = dx / len
  const fy = dy / len
  const fz = dz / len
  const yaw = Math.atan2(fx, -fz)
  const pitch = Math.asin(clamp(fy, -1, 1))
  const width = Math.max(1, w)
  const height = Math.max(1, h)

  if (!space) {
    const aspect = width / height
    if (c.ortho) {
      const ortho = c.ortho * Math.max(1, (c.fitAspect ?? 0) / aspect)
      return { position: [c.eye[0], c.eye[1], c.eye[2]], yaw, pitch, ortho }
    }
    return { position: [c.eye[0], c.eye[1], c.eye[2]], yaw, pitch, fov: c.fov }
  }

  const aSpace = space.width / space.height
  const aFull = width / height
  if (c.ortho) {
    const s0 = c.ortho * Math.max(1, (c.fitAspect ?? 0) / aSpace)
    const span = s0 * (height / space.height)
    const shiftX = ((width / 2 - (space.x + space.width / 2)) / height) * span
    const shiftY = ((space.height / 2 - height / 2) / height) * span
    return {
      position: [c.eye[0], c.eye[1], c.eye[2]],
      yaw,
      pitch,
      ortho: span,
      lensShift: [shiftX, shiftY],
    }
  }
  const zoom = Math.min(1, aSpace / aFull)
  const s0 = (2 * Math.tan((c.fov * Math.PI) / 360)) / zoom
  const span = s0 * (height / space.height)
  const fov = (2 * Math.atan(span / 2) * 180) / Math.PI
  const shiftX = ((width / 2 - (space.x + space.width / 2)) / height) * span
  const shiftY = ((space.height / 2 - height / 2) / height) * span
  return {
    position: [c.eye[0], c.eye[1], c.eye[2]],
    yaw,
    pitch,
    fov,
    lensShift: [shiftX, shiftY],
  }
}

export interface R2JavaSceneData {
  textureSet: TextureSet
  bindings: Map<string, TileBinding>
  rowModels: Int32Array
  slots: Assignment[]
  headers: Uint32Array
  slotNames: string[]
}

export interface R2SceneState {
  id: number
  mode: "voxel" | "java"
  environment?: Project["scene"]["environment"]
  tiles: Map<string, SectionTile>
  keys: string[]
  bounds: T.Box3
  palette?: CompiledPalette
  java?: R2JavaSceneData
}

export interface R2ViewRect {
  camera: Camera
  space?: ClearSpace
  /** Canvas-local CSS pixels from top-left. */
  x: number
  y: number
  w: number
  h: number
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

function memoryResourceReader(set: TextureSet) {
  const json = {
    "textures-info.json": JSON.stringify(set.info),
    "catalog.json": JSON.stringify(set.catalog),
  } as Record<string, string>
  return async (name: string): Promise<Response> => {
    if (name === "states.bin") {
      const states = set.states ?? new Uint32Array(0)
      return new Response(states.slice().buffer)
    }
    const buf = set.files.get(name)
    if (buf) return new Response(buf.slice(0))
    if (Object.hasOwn(json, name)) {
      return new Response(json[name], { headers: { "content-type": "application/json" } })
    }
    return new Response(null, { status: 404 })
  }
}

function tileKeyOf(sx: number, sy: number, sz: number) {
  return sx + "," + sy + "," + sz
}

function isConnectableJava(a: Assignment): boolean {
  if (a.exact) return false
  const s = a.item.shape
  return s === "fence" || s === "pane" || s === "wall"
}

/** 面向 r2-core WorldSession 的内存区域数据源：按 8×8 chunk 区域按需将 SectionTile 编码为 TLP4。 */
class AstraDataSource implements DataSource {
  private sink: WorldSink | null = null
  private wanted = new Set<string>()
  private regions = new Map<string, SectionTile[]>()
  private state: R2SceneState | null = null
  private scratch = new Uint32Array(SECTION_VOL)

  open(sink: WorldSink) {
    this.sink = sink
  }

  want(change: WantChange) {
    for (const { x, z } of change.regions.remove) this.wanted.delete(regionKey(x, z))
    for (const { x, z } of change.regions.add) {
      const key = regionKey(x, z)
      this.wanted.add(key)
      this.submitRegion(x, z)
    }
  }

  close() {
    this.sink = null
    this.wanted.clear()
  }

  /** 替换或增量更新场景数据并通知会话重载受影响的区域。 */
  setScene(state: R2SceneState, dirtyRegions: Set<string> | "all") {
    const prevRegions = new Set(this.regions.keys())
    this.state = state
    this.regions.clear()
    for (const tile of state.tiles.values()) {
      const rk = regionKey(tile.sx >> 3, tile.sz >> 3)
      let list = this.regions.get(rk)
      if (!list) {
        list = []
        this.regions.set(rk, list)
      }
      list.push(tile)
    }
    if (!this.sink) return
    const toSubmit = new Set<string>()
    if (dirtyRegions === "all") {
      for (const rk of prevRegions) toSubmit.add(rk)
      for (const rk of this.regions.keys()) toSubmit.add(rk)
    } else {
      for (const rk of dirtyRegions) toSubmit.add(rk)
    }
    for (const rk of toSubmit) {
      if (!this.wanted.has(rk)) continue
      const [rx, rz] = rk.split("/").map(Number)
      this.submitRegion(rx, rz)
    }
  }

  private submitRegion(rx: number, rz: number) {
    if (!this.sink) return
    const data = this.encode(rx, rz)
    this.sink.region(rx, rz, data)
  }

  private encode(rx: number, rz: number): ArrayBuffer | null {
    const state = this.state
    if (!state) return null
    const tiles = this.regions.get(regionKey(rx, rz))
    if (!tiles || tiles.length === 0) return null
    const sections: SectionBlocks[] = []
    if (state.mode === "voxel") {
      const pal = state.palette!
      const { hashes, variantHashes, fenceHashes, solid } = pal
      const hasFences = fenceHashes.size > 0
      const materialAt = (x: number, y: number, z: number) => {
        const t = state.tiles.get(tileKeyOf(x >> SECTION_SHIFT, y >> SECTION_SHIFT, z >> SECTION_SHIFT))
        return t ? tileMaterialAt(t, x, y, z) : -1
      }
      for (const tile of tiles) {
        const { matPalette, mats, sx, sy, sz } = tile
        const blocks = this.scratch
        if (!mats) {
          const m = matPalette[0]
          if (m < 0) continue
          const fHashes = fenceHashes.get(m)
          if (!fHashes) {
            blocks.fill(hashes[m])
          } else {
            const bx = sx << SECTION_SHIFT
            const by = sy << SECTION_SHIFT
            const bz = sz << SECTION_SHIFT
            for (let p = 0; p < SECTION_VOL; p++) {
              const wx = bx + (p >> 8)
              const wz = bz + ((p >> 4) & SECTION_MASK)
              const wy = by + (p & SECTION_MASK)
              blocks[p] = fHashes[fenceMask(wx, wy, wz, m, materialAt, fenceHashes, solid)]
            }
          }
        } else {
          let tileHasFence = false
          let tileHasVariants = false
          for (let i = 0; i < matPalette.length; i++) {
            const m = matPalette[i]
            if (m < 0) continue
            if (hasFences && fenceHashes.has(m)) tileHasFence = true
            if (variantHashes[m * PALETTE_VARIANTS] !== variantHashes[m * PALETTE_VARIANTS + 1]) {
              tileHasVariants = true
            }
          }
          if (!tileHasFence && !tileHasVariants) {
            const localHashes = new Uint32Array(matPalette.length)
            for (let i = 0; i < matPalette.length; i++) {
              const m = matPalette[i]
              localHashes[i] = m >= 0 ? hashes[m] : 0
            }
            for (let p = 0; p < SECTION_VOL; p++) blocks[p] = localHashes[mats[p]]
          } else {
            const bx = sx << SECTION_SHIFT
            const by = sy << SECTION_SHIFT
            const bz = sz << SECTION_SHIFT
            for (let p = 0; p < SECTION_VOL; p++) {
              const m = matPalette[mats[p]]
              if (m < 0) {
                blocks[p] = 0
                continue
              }
              const wx = bx + (p >> 8)
              const wz = bz + ((p >> 4) & SECTION_MASK)
              const wy = by + (p & SECTION_MASK)
              const fHashes = tileHasFence ? fenceHashes.get(m) : undefined
              if (fHashes) {
                blocks[p] = fHashes[fenceMask(wx, wy, wz, m, materialAt, fenceHashes, solid)]
              } else {
                blocks[p] = variantHashes[m * PALETTE_VARIANTS + paletteVariantIndex(wx, wy, wz)]
              }
            }
          }
        }
        sections.push({ position: [sx, sy, sz], blocks: blocks.slice() })
      }
    } else if (state.java) {
      const { bindings, rowModels, slots, headers } = state.java
      const slotAt = (x: number, y: number, z: number): Assignment | undefined => {
        const b = bindings.get(tileKeyOf(x >> SECTION_SHIFT, y >> SECTION_SHIFT, z >> SECTION_SHIFT))
        if (!b) return undefined
        const r = tileRowAt(b, sectionCell(x & SECTION_MASK, y & SECTION_MASK, z & SECTION_MASK))
        if (r < 0) return undefined
        const s = rowModels[r]
        return s >= 0 ? slots[s] : undefined
      }
      const primaryHashes = new Uint32Array(slots.length)
      const connectable = new Uint8Array(slots.length)
      for (let i = 0; i < slots.length; i++) {
        const a = slots[i]
        primaryHashes[i] = a.item.hashes?.[a.state] ?? 0
        connectable[i] = isConnectableJava(a) ? 1 : 0
      }
      for (const tile of tiles) {
        const binding = bindings.get(tile.key)
        if (!binding) continue
        const blocks = this.scratch
        const { sx, sy, sz } = tile
        if (binding.uniformRow !== undefined) {
          const s = rowModels[binding.uniformRow]
          if (s < 0) continue
          if (!connectable[s]) {
            blocks.fill(primaryHashes[s])
          } else {
            const a = slots[s]
            const bx = sx << SECTION_SHIFT
            const by = sy << SECTION_SHIFT
            const bz = sz << SECTION_SHIFT
            for (let p = 0; p < SECTION_VOL; p++) {
              const wx = bx + (p >> 8)
              const wz = bz + ((p >> 4) & SECTION_MASK)
              const wy = by + (p & SECTION_MASK)
              blocks[p] = connectedHash(a, (dx, dy, dz) => slotAt(wx + dx, wy + dy, wz + dz), headers)
            }
          }
        } else if (binding.matRows && tile.mats) {
          const matRows = binding.matRows
          let anyConnect = false
          let anyNonAir = false
          for (let i = 0; i < matRows.length; i++) {
            const r = matRows[i]
            if (r < 0) continue
            const s = rowModels[r]
            if (s >= 0) {
              anyNonAir = true
              if (connectable[s]) anyConnect = true
            }
          }
          if (!anyNonAir) continue
          if (!anyConnect) {
            const localHashes = new Uint32Array(matRows.length)
            for (let i = 0; i < matRows.length; i++) {
              const r = matRows[i]
              const s = r >= 0 ? rowModels[r] : -1
              localHashes[i] = s >= 0 ? primaryHashes[s] : 0
            }
            const mats = tile.mats
            for (let p = 0; p < SECTION_VOL; p++) blocks[p] = localHashes[mats[p]]
          } else {
            const mats = tile.mats
            const bx = sx << SECTION_SHIFT
            const by = sy << SECTION_SHIFT
            const bz = sz << SECTION_SHIFT
            for (let p = 0; p < SECTION_VOL; p++) {
              const r = matRows[mats[p]]
              const s = r >= 0 ? rowModels[r] : -1
              if (s < 0) {
                blocks[p] = 0
              } else if (!connectable[s]) {
                blocks[p] = primaryHashes[s]
              } else {
                const wx = bx + (p >> 8)
                const wz = bz + ((p >> 4) & SECTION_MASK)
                const wy = by + (p & SECTION_MASK)
                blocks[p] = connectedHash(slots[s], (dx, dy, dz) => slotAt(wx + dx, wy + dy, wz + dz), headers)
              }
            }
          }
        } else if (binding.cellRows) {
          const cellRows = binding.cellRows
          const bx = sx << SECTION_SHIFT
          const by = sy << SECTION_SHIFT
          const bz = sz << SECTION_SHIFT
          let any = false
          for (let p = 0; p < SECTION_VOL; p++) {
            const r = cellRows[p]
            const s = r >= 0 ? rowModels[r] : -1
            if (s < 0) {
              blocks[p] = 0
            } else {
              any = true
              if (!connectable[s]) {
                blocks[p] = primaryHashes[s]
              } else {
                const wx = bx + (p >> 8)
                const wz = bz + ((p >> 4) & SECTION_MASK)
                const wy = by + (p & SECTION_MASK)
                blocks[p] = connectedHash(slots[s], (dx, dy, dz) => slotAt(wx + dx, wy + dy, wz + dz), headers)
              }
            }
          }
          if (!any) continue
        } else {
          continue
        }
        sections.push({ position: [sx, sy, sz], blocks: blocks.slice() })
      }
    }
    if (sections.length === 0) return null
    const data = encodeRegion(sections)
    return new Uint32Array(data)[1] ? data : null
  }
}

function fenceMask(
  x: number,
  y: number,
  z: number,
  _self: number,
  at: (x: number, y: number, z: number) => number,
  fenceHashes: Map<number, Uint32Array>,
  solid: Uint8Array,
): number {
  const link = (m: number) => m >= 0 && (fenceHashes.has(m) || solid[m] === 1)
  let mask = 0
  if (link(at(x + 1, y, z))) mask |= 1
  if (link(at(x, y, z + 1))) mask |= 2
  if (link(at(x - 1, y, z))) mask |= 4
  if (link(at(x, y, z - 1))) mask |= 8
  return mask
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
  onDone?: (blob: Blob, name: string) => void
}

interface GPUContext {
  renderer: Renderer
  session: WorldSession
  source: AstraDataSource
  ctx: GPUCanvasContext
  format: GPUTextureFormat
  blitPipeline: GPURenderPipeline
  blitSampler: GPUSampler
}

interface IdleAccumTarget {
  scene: R2SceneState
  textureKey: string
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

/** 共享 WebGPU 渲染后端：支持多档位编译、静止渐进累积、累积拍照/超采样导出、多视口合成与精确拾取。 */
export class R2Viewport {
  readonly canvas: HTMLCanvasElement
  private readonly gpuCanvas: HTMLCanvasElement
  private readonly displayCtx: CanvasRenderingContext2D
  private gpuPromise?: Promise<GPUContext>
  private gpu?: GPUContext
  private queue: Promise<unknown> = Promise.resolve()
  private currentScene?: R2SceneState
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
  private idleTarget?: IdleAccumTarget
  private photo: ActivePhotoJob | null = null
  private photoWaiting = false
  private photoRaf = 0
  private lastError?: string
  private lastRenderArgs?: {
    scene: R2SceneState
    textureKey: string
    canvasW: number
    canvasH: number
    dpr: number
    views: R2ViewRect[]
  }

  onStatusChange?: (status: R2RenderStatus) => void
  onRepaintNeeded?: () => void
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
      accumulatedSamples: this.gpu?.renderer.accumulated ?? 0,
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

  private effectiveSettings(environment?: Project["scene"]["environment"]): R2RenderSettings {
    if (this._settings.preset !== "scene") return this._settings
    const env = environment ?? this._environment
    const base = LIGHTING_PRESETS[presetForEnvironment(env)]
    if (!this.headless?.overrides) return this._settings
    return { ...base, ...this._settings, ...this.headless.overrides }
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
        this.ensureTier(next.tier)
      }
      if (next.stillAccumulation && !this.gpu.renderer.ready("accumulation")) {
        this.ensureTier("accumulation")
      }
    }
    this.emitStatus()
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
        if (tier !== "accumulation" && this._settings.tier === tier) {
          this.shownTier = tier
        }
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
    this.idleTarget = undefined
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

  /** 单视口静止后立即执行 4× RGSS 超采样抗锯齿（零编译等待），随后按需无缝衔接到软阴影漫反射累积。 */
  private scheduleIdleRefinement(target: IdleAccumTarget) {
    if (this.disposed || this.photo || this.photoWaiting || this.headless) return
    if (!this.gpu) return
    this.idleTarget = target
    const gen = ++this.idleGen
    let aaIndex = 0

    const runPathAccumulation = () => {
      if (this.disposed || gen !== this.idleGen || !this._settings.stillAccumulation || this.photo || this.photoWaiting) return
      const gpu = this.gpu
      const job = this.idleTarget
      if (!gpu || !job) return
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
      const rendered = gpu.renderer.render(job.r2Cam, {
        ...job.lighting,
        width: job.sampleW,
        height: job.sampleH,
        tier: job.tier,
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
          this.blitToDisplay(gpu, job.scene.environment, job.pixelW, job.pixelH, [
            { view: frame.color.createView(), vx: job.vx, vy: job.vy, vw: job.vw, vh: job.vh },
          ])
        }
        this.emitStatus()
        if (limit === 0 || gpu.renderer.accumulated < limit) {
          this.idleRaf = requestAnimationFrame(runPathAccumulation)
        }
      })
    }

    const stepAA = () => {
      this.idleRaf = 0
      if (this.disposed || gen !== this.idleGen || this.photo || this.photoWaiting) return
      const gpu = this.gpu
      const job = this.idleTarget
      if (!gpu || !job) return
      if (this._settings.stillAccumulation && gpu.renderer.ready("accumulation")) {
        runPathAccumulation()
        return
      }
      const k = aaIndex
      const rendered = gpu.renderer.render(job.r2Cam, {
        ...job.lighting,
        width: job.sampleW,
        height: job.sampleH,
        tier: job.tier,
        aaSample: k,
        jitter: RGSS_4X[k],
      })
      if (!rendered) {
        this.idleRaf = requestAnimationFrame(stepAA)
        return
      }
      aaIndex++
      void gpu.renderer.frameDone.then(() => {
        if (this.disposed || gen !== this.idleGen || this.photo || this.photoWaiting) return
        // 对称成对提交（k===1 为 2×AA，k===3 为 4×RGSS），保证像平面质心零偏移
        if (k === 1 || k === RGSS_4X.length - 1) {
          const frame = gpu.renderer.frame
          if (frame) {
            this.blitToDisplay(gpu, job.scene.environment, job.pixelW, job.pixelH, [
              { view: frame.color.createView(), vx: job.vx, vy: job.vy, vw: job.vw, vh: job.vh },
            ])
          }
        }
        if (aaIndex < RGSS_4X.length) {
          this.idleRaf = requestAnimationFrame(stepAA)
        } else if (this._settings.stillAccumulation) {
          this.idleRaf = requestAnimationFrame(runPathAccumulation)
        } else {
          this.emitStatus()
        }
      })
    }

    if (this._settings.stillAccumulation && !this.gpu.renderer.ready("accumulation")) {
      void this.ensureTier("accumulation")
    }
    this.idleRaf = requestAnimationFrame(stepAA)
  }

  /** 多视口布局在镜头静止后自动补齐一次 4× RGSS 超采样合成。 */
  private scheduleMultiViewIdleAA(
    scene: R2SceneState,
    lighting: LightingOptions,
    activeTier: PreviewTier,
    pixelW: number,
    pixelH: number,
    dpr: number,
    scaleFactor: number,
    views: R2ViewRect[],
  ) {
    if (this.disposed || this.photo || this.photoWaiting || this.headless) return
    const gen = ++this.idleGen
    this.idleTimer = window.setTimeout(() => {
      this.idleTimer = 0
      if (this.disposed || gen !== this.idleGen || this.photo || this.photoWaiting) return
      void this.enqueue(async () => {
        if (this.disposed || gen !== this.idleGen || this.photo || this.photoWaiting || !this.gpu) return
        const gpu = this.gpu
        const { renderer } = gpu
        const device = renderer.device
        const tempTextures: GPUTexture[] = []
        const blits: Array<{ view: GPUTextureView; vx: number; vy: number; vw: number; vh: number }> = []
        try {
          for (let i = 0; i < views.length; i++) {
            if (this.disposed || gen !== this.idleGen || this.photo || this.photoWaiting) return
            const v = views[i]
            const vx = Math.max(0, Math.round(v.x * dpr))
            const vy = Math.max(0, Math.round(v.y * dpr))
            const vw = Math.max(1, Math.min(pixelW - vx, Math.round(v.w * dpr)))
            const vh = Math.max(1, Math.min(pixelH - vy, Math.round(v.h * dpr)))
            const scale = Math.min(scaleFactor, renderer.maxTextureSize / Math.max(vw, vh))
            const sampleW = Math.max(1, Math.round(vw * scale))
            const sampleH = Math.max(1, Math.round(vh * scale))
            const r2Cam = astraCameraToR2(v.camera, v.w, v.h, v.space)
            for (let k = 0; k < RGSS_4X.length; k++) {
              if (this.disposed || gen !== this.idleGen || this.photo || this.photoWaiting) return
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
            const frame = renderer.frame
            if (!frame) continue
            const copy = device.createTexture({
              size: [frame.width, frame.height],
              format: frame.color.format,
              usage: GPUTextureUsage.COPY_DST | GPUTextureUsage.TEXTURE_BINDING,
            })
            tempTextures.push(copy)
            const enc = device.createCommandEncoder()
            enc.copyTextureToTexture({ texture: frame.color }, { texture: copy }, [frame.width, frame.height])
            device.queue.submit([enc.finish()])
            blits.push({ view: copy.createView(), vx, vy, vw, vh })
          }
          if (!this.disposed && gen === this.idleGen && !this.photo && !this.photoWaiting && blits.length === views.length) {
            this.blitToDisplay(gpu, scene.environment, pixelW, pixelH, blits)
            await device.queue.onSubmittedWorkDone()
            this.emitStatus()
          }
        } finally {
          for (const t of tempTextures) t.destroy()
        }
      })
    }, 64)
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

  private startPhotoJob(
    kind: "photo" | "export",
    camera: Camera,
    cssWidth: number,
    cssHeight: number,
    title: string,
  ) {
    const gpu = this.gpu
    const scene = this.currentScene
    if (!gpu || !scene || cssWidth <= 0 || cssHeight <= 0) return
    this.photoWaiting = false
    this.cancelIdleAccumulation()

    const s = this._settings
    const scale = kind === "photo" ? s.photoScale : s.exportScale
    const maxEdge = gpu.renderer.maxTextureSize
    const factor = Math.min(scale, maxEdge / Math.max(cssWidth, cssHeight), Math.sqrt(24e6 / Math.max(1, cssWidth * cssHeight)))
    const width = Math.max(1, Math.round(cssWidth * factor))
    const height = Math.max(1, Math.round(cssHeight * factor))
    const supersample = kind === "export" ? s.exportSupersample : 1
    const tier: Tier =
      kind === "photo"
        ? "accumulation"
        : s.stillAccumulation && gpu.renderer.ready("accumulation")
          ? "accumulation"
          : this.shownTier

    const lighting = buildLightingOptions(s, scene.environment, scene.bounds, performance.now() / 1000)
    const r2Cam = astraCameraToR2(camera, width, height)
    const capture = gpu.renderer.createCapture(r2Cam, {
      ...lighting,
      width,
      height,
      tier,
      supersample,
      bounces: 4,
    })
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
          { view: job.capture.frame.color.createView(), vx: 0, vy: 0, vw: job.pixelW, vh: job.pixelH },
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
        const blob = await this.readTextureToPNG(this.gpu.renderer.device, job.capture.frame.color)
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
        void this.renderViews(a.scene, a.textureKey, a.canvasW, a.canvasH, a.dpr, a.views)
      }
    }
  }

  private async readTextureToPNG(device: GPUDevice, texture: GPUTexture): Promise<Blob | null> {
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
    ctx2d.putImageData(new ImageData(new Uint8ClampedArray(packed.buffer, packed.byteOffset, packed.byteLength), w, h), 0, 0)
    return new Promise((resolve) => offscreen.toBlob((blob) => resolve(blob), "image/png"))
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

  private ensureGPU(): Promise<GPUContext> {
    if (this.gpu) return Promise.resolve(this.gpu)
    if (this.gpuPromise) return this.gpuPromise
    this.gpuPromise = (async () => {
      const initial = compilePaletteTextureSet({}, []).textureSet
      const renderer = await createRenderer({
        tier: "shading",
        readResource: memoryResourceReader(initial),
      })
      const device = renderer.device
      const ctx = this.gpuCanvas.getContext("webgpu")
      if (!ctx) throw Error("无法创建 WebGPU 画布上下文")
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
      const bundle: GPUContext = { renderer, session, source, ctx, format, blitPipeline, blitSampler }
      this.gpu = bundle
      return bundle
    })().catch((e) => {
      this.gpuPromise = undefined
      throw e
    })
    return this.gpuPromise
  }

  /** 将当前活跃的场景同步到 GPU（支持整场景切换或增量区域更新）。 */
  syncScene(
    scene: R2SceneState,
    textureKey: string,
    dirtyRegions: Set<string> | "all",
  ): Promise<void> {
    return this.enqueue(async () => {
      if (this.disposed) return
      this.syncEnvironment(scene.environment)
      this.cancelIdleAccumulation()
      const { session, source } = await this.ensureGPU()
      if (this.disposed) return
      const switched = this.currentScene !== scene
      const needTextures = textureKey !== this.currentTextureKey
      const nextSet = scene.mode === "java" ? scene.java!.textureSet : scene.palette!.textureSet

      // 先聚焦场景包围盒中心，确保 RegionDirectory 覆盖完整作品（不受相机远近影响）
      const center = scene.bounds.getCenter(new T.Vector3())
      const size = scene.bounds.getSize(new T.Vector3())
      const halfSpan = Math.max(128, size.x / 2 + 128, size.z / 2 + 128)
      const farRadius = Math.min(120, Math.max(8, Math.ceil(halfSpan / 16)))

      source.setScene(scene, switched || needTextures ? "all" : dirtyRegions)
      this.currentScene = scene
      session.focus([center.x, 0, center.z], { nearRadius: 0, farRadius })

      if (needTextures) {
        await session.setTextures(nextSet)
        this.currentTextureKey = textureKey
      }
      await session.waitUntilReady({ objects: false })
    })
  }

  /** 在单画布上合成一个或多个视口。 */
  renderViews(
    scene: R2SceneState,
    textureKey: string,
    canvasW: number,
    canvasH: number,
    dpr: number,
    views: R2ViewRect[],
  ): Promise<void> {
    if (this.disposed || !canvasW || !canvasH || !views.length || this.photo) return Promise.resolve()
    this.syncEnvironment(scene.environment)
    this.lastRenderArgs = { scene, textureKey, canvasW, canvasH, dpr, views }
    this.cancelIdleAccumulation()

    const s = this.effectiveSettings(scene.environment)
    const headlessTier = this.headless?.tier
    const headlessSamples = Math.max(1, Math.round(this.headless?.samples ?? 1))

    // 热路径：单视口、非无头渲染模式、场景/材质与目标着色档已就绪时，零 await 同步提交首帧并在静止时启动 4×RGSS。
    if (
      this.gpu &&
      !this.headless &&
      !headlessTier &&
      headlessSamples === 1 &&
      this.currentScene === scene &&
      this.currentTextureKey === textureKey &&
      views.length === 1
    ) {
      const gpu = this.gpu
      if (!gpu.renderer.ready(s.tier)) this.ensureTier(s.tier)
      const activeTier: PreviewTier = gpu.renderer.ready(s.tier) ? s.tier : this.shownTier
      this.shownTier = activeTier
      const pixelW = Math.max(1, Math.round(canvasW * dpr))
      const pixelH = Math.max(1, Math.round(canvasH * dpr))
      const v = views[0]
      const vx = Math.max(0, Math.round(v.x * dpr))
      const vy = Math.max(0, Math.round(v.y * dpr))
      const vw = Math.max(1, Math.min(pixelW - vx, Math.round(v.w * dpr)))
      const vh = Math.max(1, Math.min(pixelH - vy, Math.round(v.h * dpr)))
      const maxDim = gpu.renderer.maxTextureSize
      const scale = Math.min(s.resolution, maxDim / Math.max(vw, vh))
      const sampleW = Math.max(1, Math.round(vw * scale))
      const sampleH = Math.max(1, Math.round(vh * scale))
      const lighting = buildLightingOptions(s, scene.environment, scene.bounds, 0)
      const r2Cam = astraCameraToR2(v.camera, v.w, v.h, v.space)
      if (gpu.renderer.render(r2Cam, { ...lighting, width: sampleW, height: sampleH, tier: activeTier })) {
        this.sampleSize = [sampleW, sampleH]
        const frame = gpu.renderer.frame
        if (frame) {
          this.blitToDisplay(gpu, scene.environment, pixelW, pixelH, [
            { view: frame.color.createView(), vx, vy, vw, vh },
          ])
        }
        this.scheduleIdleRefinement({
          scene,
          textureKey,
          r2Cam,
          lighting,
          pixelW,
          pixelH,
          vx,
          vy,
          vw,
          vh,
          sampleW,
          sampleH,
          tier: activeTier,
        })
        return this.enqueue(async () => {
          await Promise.all([gpu.renderer.frameDone, gpu.renderer.device.queue.onSubmittedWorkDone()])
        })
      }
    }

    return this.enqueue(async () => {
      if (this.disposed || !canvasW || !canvasH || !views.length || this.photo) return
      const gpu = await this.ensureGPU()
      if (this.disposed) return
      const { renderer, session, source } = gpu

      if (this.currentScene !== scene || this.currentTextureKey !== textureKey) {
        const nextSet = scene.mode === "java" ? scene.java!.textureSet : scene.palette!.textureSet
        const center = scene.bounds.getCenter(new T.Vector3())
        const size = scene.bounds.getSize(new T.Vector3())
        const halfSpan = Math.max(128, size.x / 2 + 128, size.z / 2 + 128)
        const farRadius = Math.min(120, Math.max(8, Math.ceil(halfSpan / 16)))
        source.setScene(scene, "all")
        this.currentScene = scene
        session.focus([center.x, 0, center.z], { nearRadius: 0, farRadius })
        if (this.currentTextureKey !== textureKey) {
          await session.setTextures(nextSet)
          this.currentTextureKey = textureKey
        }
        await session.waitUntilReady({ objects: false })
      }

      const desiredTier: Tier = headlessTier ?? s.tier
      if (desiredTier === "accumulation" || headlessSamples > 1) {
        await renderer.compile("accumulation")
      } else if (!renderer.ready(desiredTier)) {
        if (headlessTier) await renderer.compile(desiredTier)
        else this.ensureTier(desiredTier)
      }
      const activeTier: PreviewTier =
        desiredTier !== "accumulation" && renderer.ready(desiredTier) ? desiredTier : this.shownTier
      this.shownTier = activeTier

      const pixelW = Math.max(1, Math.round(canvasW * dpr))
      const pixelH = Math.max(1, Math.round(canvasH * dpr))
      const lighting = buildLightingOptions(s, scene.environment, scene.bounds, 0)
      const device = renderer.device

      // 逐视口渲染到离屏纹理；多视口先复制到暂存纹理，再一次性合成到 swapchain，避免跨 await 持有 swapchain。
      const tempTextures: GPUTexture[] = []
      const blits: Array<{ view: GPUTextureView; vx: number; vy: number; vw: number; vh: number }> = []
      let singleIdle: IdleAccumTarget | undefined
      try {
        for (let i = 0; i < views.length; i++) {
          const v = views[i]
          const vx = Math.max(0, Math.round(v.x * dpr))
          const vy = Math.max(0, Math.round(v.y * dpr))
          const vw = Math.max(1, Math.min(pixelW - vx, Math.round(v.w * dpr)))
          const vh = Math.max(1, Math.min(pixelH - vy, Math.round(v.h * dpr)))
          const maxDim = renderer.maxTextureSize
          const scale = headlessTier || headlessSamples > 1 ? 1 : Math.min(s.resolution, maxDim / Math.max(vw, vh))
          const sampleW = Math.max(1, Math.round(vw * scale))
          const sampleH = Math.max(1, Math.round(vh * scale))
          this.sampleSize = [sampleW, sampleH]
          const r2Cam = astraCameraToR2(v.camera, v.w, v.h, v.space)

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
          } else if (this.headless) {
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
          } else {
            await renderer.render(r2Cam, {
              ...lighting,
              width: sampleW,
              height: sampleH,
              tier: activeTier,
              synchronize: true,
            })
          }
          const frame = renderer.frame
          if (!frame) continue
          if (views.length === 1) {
            blits.push({ view: frame.color.createView(), vx, vy, vw, vh })
            if (!this.headless) {
              singleIdle = {
                scene,
                textureKey,
                r2Cam,
                lighting,
                pixelW,
                pixelH,
                vx,
                vy,
                vw,
                vh,
                sampleW,
                sampleH,
                tier: activeTier,
              }
            }
          } else {
            const copy = device.createTexture({
              size: [frame.width, frame.height],
              format: frame.color.format,
              usage: GPUTextureUsage.COPY_DST | GPUTextureUsage.TEXTURE_BINDING,
            })
            tempTextures.push(copy)
            const enc = device.createCommandEncoder()
            enc.copyTextureToTexture({ texture: frame.color }, { texture: copy }, [frame.width, frame.height])
            device.queue.submit([enc.finish()])
            blits.push({ view: copy.createView(), vx, vy, vw, vh })
          }
        }

        this.blitToDisplay(gpu, scene.environment, pixelW, pixelH, blits)
        await device.queue.onSubmittedWorkDone()
        if (singleIdle) this.scheduleIdleRefinement(singleIdle)
        else if (!this.headless && views.length > 1) {
          this.scheduleMultiViewIdleAA(scene, lighting, activeTier, pixelW, pixelH, dpr, s.resolution, views)
          this.emitStatus()
        } else this.emitStatus()
      } finally {
        for (const t of tempTextures) t.destroy()
      }
    })
  }

  /** 同步 CPU 3D DDA 精确拾取（零异步延迟，支持 16³ 空块快跳、半砖/栏杆穿缝与 Java 留空穿透）。 */
  pickSync(
    scene: R2SceneState,
    camera: Camera,
    w: number,
    h: number,
    x: number,
    y: number,
    space?: ClearSpace,
  ): Pick | undefined {
    if (w <= 0 || h <= 0 || scene.tiles.size === 0) return undefined
    const r2Cam = astraCameraToR2(camera, w, h, space)
    const { origin, direction } = cameraRay(r2Cam, { width: w, height: h, x, y })
    const [ox, oy, oz] = origin
    const [dx, dy, dz] = direction
    const invX = Math.abs(dx) > 1e-12 ? 1 / dx : Infinity
    const invY = Math.abs(dy) > 1e-12 ? 1 / dy : Infinity
    const invZ = Math.abs(dz) > 1e-12 ? 1 / dz : Infinity

    const bMin = scene.bounds.min
    const bMax = scene.bounds.max
    let tMin = 0
    let tMax = 1e9
    const clipAxis = (o: number, d: number, inv: number, lo: number, hi: number): boolean => {
      if (Math.abs(d) <= 1e-12) return o >= lo && o <= hi
      let t0 = (lo - o) * inv
      let t1 = (hi - o) * inv
      if (t0 > t1) {
        const tmp = t0
        t0 = t1
        t1 = tmp
      }
      if (t0 > tMin) tMin = t0
      if (t1 < tMax) tMax = t1
      return tMin <= tMax
    }
    if (!clipAxis(ox, dx, invX, bMin.x, bMax.x)) return undefined
    if (!clipAxis(oy, dy, invY, bMin.y, bMax.y)) return undefined
    if (!clipAxis(oz, dz, invZ, bMin.z, bMax.z)) return undefined

    let t = Math.max(0, tMin)
    const sx = dx > 0 ? 1 : dx < 0 ? -1 : 0
    const sy = dy > 0 ? 1 : dy < 0 ? -1 : 0
    const sz = dz > 0 ? 1 : dz < 0 ? -1 : 0

    let px = ox + dx * (t + 1e-5)
    let py = oy + dy * (t + 1e-5)
    let pz = oz + dz * (t + 1e-5)
    let cx = Math.floor(px)
    let cy = Math.floor(py)
    let cz = Math.floor(pz)

    // 初始命中的包围盒外表面法线
    let nx = 0,
      ny = 0,
      nz = 0
    if (t > 0) {
      const eps = 1e-3
      if (Math.abs(ox + dx * t - bMin.x) < eps) nx = -1
      else if (Math.abs(ox + dx * t - bMax.x) < eps) nx = 1
      else if (Math.abs(oy + dy * t - bMin.y) < eps) ny = -1
      else if (Math.abs(oy + dy * t - bMax.y) < eps) ny = 1
      else if (Math.abs(oz + dz * t - bMin.z) < eps) nz = -1
      else if (Math.abs(oz + dz * t - bMax.z) < eps) nz = 1
    }

    const nextBound = (o: number, d: number, inv: number, cell: number, step: number) =>
      step > 0 ? ((cell + 1 - o) * inv) : step < 0 ? ((cell - o) * inv) : Infinity

    let tNextX = nextBound(ox, dx, invX, cx, sx)
    let tNextY = nextBound(oy, dy, invY, cy, sy)
    let tNextZ = nextBound(oz, dz, invZ, cz, sz)
    const tDeltaX = sx ? Math.abs(invX) : Infinity
    const tDeltaY = sy ? Math.abs(invY) : Infinity
    const tDeltaZ = sz ? Math.abs(invZ) : Infinity

    const maxSteps = 16384
    for (let step = 0; step < maxSteps && t <= tMax + 1e-4; step++) {
      const secX = cx >> SECTION_SHIFT
      const secY = cy >> SECTION_SHIFT
      const secZ = cz >> SECTION_SHIFT
      const tile = scene.tiles.get(tileKeyOf(secX, secY, secZ))
      if (!tile) {
        // 空 16³ 分块直接跳到离开该分块的边界，极速穿越天空
        const ex = sx > 0 ? ((secX + 1) << SECTION_SHIFT) : (secX << SECTION_SHIFT)
        const ey = sy > 0 ? ((secY + 1) << SECTION_SHIFT) : (secY << SECTION_SHIFT)
        const ez = sz > 0 ? ((secZ + 1) << SECTION_SHIFT) : (secZ << SECTION_SHIFT)
        const tx = sx ? (ex - ox) * invX : Infinity
        const ty = sy ? (ey - oy) * invY : Infinity
        const tz = sz ? (ez - oz) * invZ : Infinity
        let tExit: number
        if (tx <= ty && tx <= tz) {
          tExit = tx
          nx = -sx
          ny = 0
          nz = 0
        } else if (ty <= tz) {
          tExit = ty
          nx = 0
          ny = -sy
          nz = 0
        } else {
          tExit = tz
          nx = 0
          ny = 0
          nz = -sz
        }
        t = Math.max(t, tExit)
        if (t > tMax + 1e-4) break
        const eps = 1e-4
        cx = Math.floor(ox + dx * (t + eps))
        cy = Math.floor(oy + dy * (t + eps))
        cz = Math.floor(oz + dz * (t + eps))
        tNextX = nextBound(ox, dx, invX, cx, sx)
        tNextY = nextBound(oy, dy, invY, cy, sy)
        tNextZ = nextBound(oz, dz, invZ, cz, sz)
        continue
      }

      const cell = tileCellAt(tile, cx, cy, cz)
      if (cell) {
        let material: string | undefined = scene.keys[cell.material]
        if (scene.mode === "java" && scene.java) {
          const b = scene.java.bindings.get(tile.key)
          const r = b ? tileRowAt(b, sectionCell(cx & SECTION_MASK, cy & SECTION_MASK, cz & SECTION_MASK)) : -1
          const slot = r >= 0 ? scene.java.rowModels[r] : -1
          if (slot < 0) material = undefined
          else material = scene.java.slotNames[slot]
        }
        if (material !== undefined) {
          const hitPoint = new T.Vector3(ox + dx * t, oy + dy * t, oz + dz * t)
          const normal =
            nx || ny || nz
              ? new T.Vector3(nx, ny, nz)
              : new T.Vector3(-Math.sign(dx) || 0, -Math.sign(dy) || 1, -Math.sign(dz) || 0).normalize()
          return {
            id: cell.source,
            material,
            cell: [cx, cy, cz] as Point,
            point: hitPoint,
            normal,
          }
        }
      }

      if (tNextX <= tNextY && tNextX <= tNextZ) {
        t = tNextX
        cx += sx
        tNextX += tDeltaX
        nx = -sx
        ny = 0
        nz = 0
      } else if (tNextY <= tNextZ) {
        t = tNextY
        cy += sy
        tNextY += tDeltaY
        nx = 0
        ny = -sy
        nz = 0
      } else {
        t = tNextZ
        cz += sz
        tNextZ += tDeltaZ
        nx = 0
        ny = 0
        nz = -sz
      }
    }
    return undefined
  }

  /** 离屏渲染单一机位为 PNG / JPEG DataURL，不修改屏幕画布尺寸与内容。 */
  capture(
    scene: R2SceneState,
    textureKey: string,
    camera: Camera,
    width: number,
    height: number,
    mime: "image/png" | "image/jpeg",
    quality?: number,
  ): Promise<string | undefined> {
    return this.enqueue(async () => {
      if (this.disposed || width <= 0 || height <= 0) return undefined
      const { renderer, session, source } = await this.ensureGPU()
      if (this.disposed) return undefined
      if (this.currentScene !== scene || this.currentTextureKey !== textureKey) {
        const nextSet = scene.mode === "java" ? scene.java!.textureSet : scene.palette!.textureSet
        const center = scene.bounds.getCenter(new T.Vector3())
        const size = scene.bounds.getSize(new T.Vector3())
        const halfSpan = Math.max(128, size.x / 2 + 128, size.z / 2 + 128)
        const farRadius = Math.min(120, Math.max(8, Math.ceil(halfSpan / 16)))
        source.setScene(scene, "all")
        this.currentScene = scene
        session.focus([center.x, 0, center.z], { nearRadius: 0, farRadius })
        if (this.currentTextureKey !== textureKey) {
          await session.setTextures(nextSet)
          this.currentTextureKey = textureKey
        }
        await session.waitUntilReady({ objects: false })
      }
      const lighting = buildLightingOptions(this.effectiveSettings(scene.environment), scene.environment, scene.bounds, 0)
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
      const pixels = await renderer.pixels()
      if (!pixels.length || this.disposed) return undefined
      const offscreen = document.createElement("canvas")
      offscreen.width = width
      offscreen.height = height
      const ctx2d = offscreen.getContext("2d")
      if (!ctx2d) return undefined
      const img = new ImageData(new Uint8ClampedArray(pixels.buffer, pixels.byteOffset, pixels.byteLength), width, height)
      ctx2d.putImageData(img, 0, 0)
      return offscreen.toDataURL(mime, quality)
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
      this.gpu.session.dispose()
      this.gpu.renderer.dispose()
      this.gpu = undefined
    }
    this.gpuPromise = undefined
    this.currentScene = undefined
    this.currentTextureKey = ""
  }
}

/** 根据已占用的 SectionTile 计算世界包围盒（与旧版一致，空场景回退到 [-5,0,-5]..[5,10,5]）。 */
export function computeTilesBounds(tiles: Iterable<SectionTile>): T.Box3 {
  const box = new T.Box3()
  let any = false
  for (const t of tiles) {
    any = true
    const x0 = t.sx << SECTION_SHIFT
    const y0 = t.sy << SECTION_SHIFT
    const z0 = t.sz << SECTION_SHIFT
    box.expandByPoint(new T.Vector3(x0, y0, z0))
    box.expandByPoint(new T.Vector3(x0 + SECTION_EDGE, y0 + SECTION_EDGE, z0 + SECTION_EDGE))
  }
  if (!any) box.set(new T.Vector3(-5, 0, -5), new T.Vector3(5, 10, 5))
  return box
}
