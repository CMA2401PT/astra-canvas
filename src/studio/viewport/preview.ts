import * as T from "three"
import { regionKey } from "neomega-r2-core"
import type { Palette, Point, Project } from "../../scene/types.ts"
import type { Layer } from "../../scene/document.ts"
import { EDGE, type Tile, type Update } from "../../voxel/chunks.ts"
import { SECTION_SHIFT, tileMaterialAt, type SectionTile } from "../../voxel/section.ts"
import type { ViewScene } from "./graphics.ts"
import { compilePaletteTextureSet, isSolidSwatch, type CompiledPalette } from "./r2-palette.ts"
import { computeTilesBounds, R2Viewport, type R2JavaSceneData, type R2SceneState } from "./r2-stage.ts"

export interface ProjectionResult {
  count: number
  warnings: string[]
  stats: Update["stats"] & { meshed: number }
  java: R2JavaSceneData
}

/** Optional projections (e.g. Java block binding view) map the same 16^3 sections onto a different material set. */
export interface Projection {
  /** Stable across requests that can share state. */
  cache: object
  project(tiles: Iterable<SectionTile>, patch: Update): ProjectionResult
}

export interface Frame {
  scene: ViewScene
  count: number
  warnings: string[]
  stats: Update["stats"] & { meshed: number }
}

let nextSceneId = 1

function paletteSignatures(palette: Palette, keys: string[]) {
  const styles: string[] = new Array(keys.length)
  const surfaces: string[] = new Array(keys.length)
  for (let i = 0; i < keys.length; i++) {
    const m = palette[keys[i]] ?? { name: keys[i], color: "#aeb9c3" }
    styles[i] = JSON.stringify([m.color, m.pattern, m.texture, m.glow, m.opacity])
    surfaces[i] = JSON.stringify([m.shape, isSolidSwatch(m)])
  }
  return { styles, surfaces }
}

function addTileRegions(set: Set<string>, sx: number, sz: number, includeNeighbors: boolean) {
  const rx = sx >> 3
  const rz = sz >> 3
  set.add(regionKey(rx, rz))
  if (!includeNeighbors) return
  if ((sx & 7) === 0) set.add(regionKey(rx - 1, rz))
  if ((sx & 7) === 7) set.add(regionKey(rx + 1, rz))
  if ((sz & 7) === 0) set.add(regionKey(rx, rz - 1))
  if ((sz & 7) === 7) set.add(regionKey(rx, rz + 1))
}

interface Request {
  code: string
  project: Project
  layer: Layer
  solo?: string
  projection?: Projection
}

interface Task {
  request: Request
  promise: Promise<Frame>
  resolve: (frame: Frame) => void
  reject: (e: unknown) => void
}

/**
 * 增量同步 16×16×16 分块体素到共享的 r2-core WebGPU 渲染器。
 * 保证回复按顺序应用，并在后台计算期间合并多余的编辑请求。
 */
export class VoxelPreview {
  private viewport: R2Viewport
  private tiles = new Map<string, SectionTile>()
  private keys: string[] = []
  private styles: string[] = []
  private surfaces: string[] = []
  private compiled?: CompiledPalette
  private paletteKey = ""
  private projection?: object
  private view?: ViewScene
  private sceneState?: R2SceneState
  private environment?: Project["scene"]["environment"]
  private worker?: Worker
  private active?: Task
  private pending?: Task

  constructor(viewport: R2Viewport) {
    this.viewport = viewport
  }

  update(code: string, project: Project, layer: Layer, solo?: string, projection?: Projection): Promise<Frame> {
    const request = { code, project, layer, solo, projection }
    if (this.pending) {
      this.pending.request = request
      return this.pending.promise
    }
    let resolve!: Task["resolve"], reject!: Task["reject"]
    const promise = new Promise<Frame>((ok, fail) => {
      resolve = ok
      reject = fail
    })
    const task = { request, promise, resolve, reject }
    if (this.active) this.pending = task
    else this.start(task)
    return task.promise
  }

  // O(1) section lookup preserving original Astra swatch name even in Java mode.
  materialAt(cell: Point) {
    const sx = cell[0] >> SECTION_SHIFT
    const sy = cell[1] >> SECTION_SHIFT
    const sz = cell[2] >> SECTION_SHIFT
    const tile = this.tiles.get(sx + "," + sy + "," + sz)
    if (!tile) return undefined
    const m = tileMaterialAt(tile, cell[0], cell[1], cell[2])
    return m >= 0 ? this.keys[m] : undefined
  }

  private async applyPatch(request: Request, patch: Update): Promise<Frame> {
    const { project, projection } = request
    const switchedProjection = projection?.cache !== this.projection
    this.projection = projection?.cache

    const removedCoords: Array<[number, number]> = []
    if (patch.fresh) {
      this.tiles.clear()
    } else {
      for (const key of patch.removed) {
        const old = this.tiles.get(key)
        if (old) removedCoords.push([old.sx, old.sz])
        this.tiles.delete(key)
      }
    }
    for (const tile of patch.changed) this.tiles.set(tile.key, tile)
    const keysChanged =
      patch.materials.length !== this.keys.length || patch.materials.some((k, i) => k !== this.keys[i])
    this.keys = patch.materials

    if (projection) {
      const result = projection.project(this.tiles.values(), {
        ...patch,
        fresh: patch.fresh || switchedProjection,
      })
      const bounds = computeTilesBounds(this.tiles.values())
      const textureKey = "java:" + result.java.textureSet.catalog.models.length
      const state: R2SceneState = {
        id: nextSceneId++,
        mode: "java",
        environment: project.scene.environment,
        tiles: new Map(this.tiles),
        keys: this.keys.slice(),
        bounds,
        java: result.java,
      }
      await this.viewport.syncScene(state, textureKey, "all")
      this.sceneState = state
      this.environment = project.scene.environment
      this.view = this.makeViewScene(state, textureKey)
      return { scene: this.view, count: result.count, warnings: result.warnings, stats: result.stats }
    }

    // Voxel mode: track per-swatch style changes for exact incremental stats and GPU updates.
    const { styles, surfaces } = paletteSignatures(project.palette, this.keys)
    const changedSwatches = new Set<number>()
    let surfaceChanged = false
    const hadPrevious = this.compiled !== undefined && !patch.fresh && !switchedProjection
    if (hadPrevious) {
      const n = Math.min(styles.length, this.styles.length)
      for (let i = 0; i < n; i++) {
        if (styles[i] !== this.styles[i] || surfaces[i] !== this.surfaces[i]) {
          changedSwatches.add(i)
          if (surfaces[i] !== this.surfaces[i]) surfaceChanged = true
        }
      }
      if (styles.length !== this.styles.length) {
        for (let i = n; i < styles.length; i++) changedSwatches.add(i)
        surfaceChanged = true
      }
    }

    const nextPaletteKey = "voxel:" + styles.join("|") + "::" + surfaces.join("|")
    const paletteDirty = !this.compiled || nextPaletteKey !== this.paletteKey || keysChanged
    if (paletteDirty) {
      this.compiled = compilePaletteTextureSet(project.palette, this.keys)
      this.paletteKey = nextPaletteKey
    }
    this.styles = styles
    this.surfaces = surfaces

    // Count meshed (affected) sections accurately for incremental rebuild verification.
    const dirtyTiles = new Set<string>()
    for (const tile of patch.changed) dirtyTiles.add(tile.key)
    if (changedSwatches.size > 0) {
      for (const tile of this.tiles.values()) {
        if (dirtyTiles.has(tile.key)) continue
        for (let i = 0; i < tile.matPalette.length; i++) {
          const m = tile.matPalette[i]
          if (m >= 0 && changedSwatches.has(m)) {
            dirtyTiles.add(tile.key)
            break
          }
        }
      }
    }
    const meshed = patch.fresh || switchedProjection ? this.tiles.size : dirtyTiles.size

    const hasFences = this.compiled!.fenceHashes.size > 0
    const dirtyRegions: Set<string> | "all" =
      patch.fresh || switchedProjection || !this.sceneState || surfaceChanged || keysChanged
        ? "all"
        : new Set<string>()
    if (dirtyRegions !== "all") {
      for (const [sx, sz] of removedCoords) addTileRegions(dirtyRegions, sx, sz, hasFences)
      for (const tile of patch.changed) addTileRegions(dirtyRegions, tile.sx, tile.sz, hasFences)
    }

    const geometryOrPaletteChanged =
      !this.view ||
      !this.sceneState ||
      patch.fresh ||
      switchedProjection ||
      patch.changed.length > 0 ||
      patch.removed.length > 0 ||
      paletteDirty ||
      this.environment !== project.scene.environment

    if (geometryOrPaletteChanged) {
      const bounds = computeTilesBounds(this.tiles.values())
      const state: R2SceneState = {
        id: nextSceneId++,
        mode: "voxel",
        environment: project.scene.environment,
        tiles: new Map(this.tiles),
        keys: this.keys.slice(),
        bounds,
        palette: this.compiled,
      }
      await this.viewport.syncScene(state, this.paletteKey, dirtyRegions)
      this.sceneState = state
      this.environment = project.scene.environment
      this.view = this.makeViewScene(state, this.paletteKey)
    }

    return {
      scene: this.view!,
      count: patch.count,
      warnings: patch.warnings,
      stats: { ...patch.stats, meshed },
    }
  }

  private makeViewScene(state: R2SceneState, textureKey: string): ViewScene {
    const emptyScene = new T.Scene()
    const viewport = this.viewport
    return {
      scene: emptyScene,
      bounds: state.bounds,
      r2: {
        id: state.id,
        get settingsVersion() {
          return viewport.settingsVersion
        },
        canvas: viewport.canvas,
        render: (w, h, dpr, views) => viewport.renderViews(state, textureKey, w, h, dpr, views),
        pick: (camera, w, h, x, y, space) => viewport.pickSync(state, camera, w, h, x, y, space),
        capture: (camera, w, h, mime, quality) => viewport.capture(state, textureKey, camera, w, h, mime, quality),
      },
      pick: () => undefined,
      dispose: () => {},
    }
  }

  private start(task: Task) {
    this.active = task
    const { code, layer, solo } = task.request
    try {
      if (!this.worker) {
        const worker = new Worker("worker.js", { type: "module" })
        worker.onmessage = ({ data }: { data: { patch: Update; error?: string } }) => {
          if (this.worker !== worker || !this.active) return
          const current = this.active
          if (data.error) {
            current.reject(Error(data.error))
            this.next()
            return
          }
          this.applyPatch(current.request, data.patch)
            .then((frame) => {
              current.resolve(frame)
            })
            .catch((e) => {
              this.stop()
              current.reject(e)
            })
            .finally(() => {
              this.next()
            })
        }
        worker.onerror = (e) => {
          if (this.worker !== worker) return
          this.stop()
          this.active?.reject(Error(e.message))
          this.next()
        }
        this.worker = worker
      }
      this.worker.postMessage({ code, layer, solo })
    } catch (e) {
      task.reject(e)
      this.next()
    }
  }

  private next() {
    this.active = undefined
    const task = this.pending
    this.pending = undefined
    if (task) this.start(task)
  }

  private stop() {
    this.worker?.terminate()
    this.worker = undefined
  }

  dispose() {
    this.stop()
    this.tiles.clear()
    this.keys = []
    this.styles = []
    this.surfaces = []
    this.compiled = undefined
    this.paletteKey = ""
    this.projection = undefined
    this.view = undefined
    this.sceneState = undefined
    const error = new Error("工作台已关闭")
    this.active?.reject(error)
    this.pending?.reject(error)
    this.active = this.pending = undefined
  }
}

export { EDGE, type Tile }
