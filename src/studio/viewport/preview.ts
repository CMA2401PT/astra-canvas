import * as T from "three"
import type { Project, Point } from "../../scene/types.ts"
import type { Layer } from "../../scene/document.ts"
import { EDGE, offset, type Tile, type Update } from "../../voxel/chunks.ts"
import { VoxelMesher } from "./voxel-geometry.ts"
import { buildVoxelView, type ViewScene } from "./graphics.ts"

const WIDTH = EDGE + 2
const STRIDES = [1, WIDTH, WIDTH * WIDTH]
type Region = Tile & { border: Int32Array; group?: T.Group }

function border(cells: Int32Array) {
  const list: number[] = []
  for (let i = 0; i < cells.length; i += 5) {
    const x = cells[i] & (EDGE - 1),
      y = cells[i + 1] & (EDGE - 1),
      z = cells[i + 2] & (EDGE - 1)
    if (!x || !y || !z || x === EDGE - 1 || y === EDGE - 1 || z === EDGE - 1)
      list.push(cells[i], cells[i + 1], cells[i + 2], cells[i + 3])
  }
  return new Int32Array(list)
}

function adjacent(key: string, visit: (neighbour: string) => void) {
  const [x, y, z] = key.split(",").map(Number)
  for (let i = x - 1; i <= x + 1; i++)
    for (let j = y - 1; j <= y + 1; j++)
      for (let k = z - 1; k <= z + 1; k++) {
        if (i !== x || j !== y || k !== z) visit(i + "," + j + "," + k)
      }
}

function touch(dirty: Set<string>, x: number, y: number, z: number) {
  for (let i = Math.floor((x - 1) / EDGE); i <= Math.floor((x + 1) / EDGE); i++)
    for (let j = Math.floor((y - 1) / EDGE); j <= Math.floor((y + 1) / EDGE); j++)
      for (let k = Math.floor((z - 1) / EDGE); k <= Math.floor((z + 1) / EDGE); k++)
        dirty.add(i + "," + j + "," + k)
}

function release(tile?: Region) {
  const group = tile?.group
  if (!group) return
  group.removeFromParent()
  for (const child of group.children) if (child instanceof T.Mesh) child.geometry.dispose()
  group.clear()
}

// Optional projections use the same composited cells, chunk borders and picking.
export interface Projection {
  /** Stable across requests that can share meshes and incremental tile updates. */
  cache: object
  transform(tiles: Iterable<Tile>, patch: Update): Update
  mesh(cells: Int32Array, at: (x: number, y: number, z: number) => number, origin: Point): T.Group
}
export interface Frame {
  scene: ViewScene
  count: number
  warnings: string[]
  stats: Update["stats"] & { meshed: number }
}

/** Keep complete source tables per tile so additions in a different tile cannot change picking. */
export class VoxelMap {
  private root = new T.Group()
  private tiles = new Map<string, Region>()
  private scratch = new Uint32Array(WIDTH ** 3)
  private mesher?: VoxelMesher
  private view?: ViewScene
  private environment?: Project["scene"]["environment"]

  // Only neighbours at most one voxel away from a changed boundary cell
  // depend on it. An edit on a face, edge or corner affects 1, 3 or 7 others.
  private invalidate(dirty: Set<string>, before?: Int32Array, after?: Int32Array) {
    const ids = this.scratch
    ids.fill(0)
    if (before)
      for (let i = 0; i < before.length; i += 4)
        ids[offset(before[i], before[i + 1], before[i + 2])] = before[i + 3] + 1
    if (after)
      for (let i = 0; i < after.length; i += 4) {
        const p = offset(after[i], after[i + 1], after[i + 2])
        if (ids[p] !== after[i + 3] + 1) touch(dirty, after[i], after[i + 1], after[i + 2])
        ids[p] = 0
      }
    if (before)
      for (let i = 0; i < before.length; i += 4)
        if (ids[offset(before[i], before[i + 1], before[i + 2])])
          touch(dirty, before[i], before[i + 1], before[i + 2])
  }

  private repaint(dirty: Set<string>, changes: Uint8Array) {
    const seams = changes.includes(2)
    for (const { key, cells, border } of this.tiles.values()) {
      for (let i = 3; i < cells.length; i += 5) {
        if (!changes[cells[i]]) continue
        dirty.add(key)
        break
      }
      if (seams)
        for (let i = 0; i < border.length; i += 4)
          if (changes[border[i + 3]] === 2) touch(dirty, border[i], border[i + 1], border[i + 2])
    }
  }

  private mesh(tile: Region, materials: string[], projection?: Projection) {
    const [a, b, c] = tile.key.split(",").map((n) => Number(n) * EDGE)
    const origin: Point = [a, b, c]
    const ids = this.scratch
    ids.fill(0)
    const at = (x: number, y: number, z: number) => x - a + 1 + WIDTH * (y - b + 1 + WIDTH * (z - c + 1))
    const cells = tile.cells
    for (let i = 0; i < cells.length; i += 5) ids[at(cells[i], cells[i + 1], cells[i + 2])] = cells[i + 3] + 1
    // Face culling, ambient occlusion and fence links need the six adjacent
    // slabs, twelve edges and eight corners, including diagonally placed tiles.
    adjacent(tile.key, (key) => {
      const edge = this.tiles.get(key)?.border
      if (!edge) return
      for (let i = 0; i < edge.length; i += 4) {
        const x = edge[i],
          y = edge[i + 1],
          z = edge[i + 2]
        if (x >= a - 1 && x <= a + EDGE && y >= b - 1 && y <= b + EDGE && z >= c - 1 && z <= c + EDGE)
          ids[at(x, y, z)] = edge[i + 3] + 1
      }
    })
    const index = (x: number, y: number, z: number) => ids[at(x, y, z)] - 1
    const group = projection
      ? projection.mesh(cells, index, origin)
      : this.mesher!.mesh(cells, { ids, at, strides: STRIDES }, origin)
    const voxels = { sources: tile.sources, materials, cells }
    for (const child of group.children) child.userData.voxels = voxels
    group.name = tile.key
    this.root.add(group)
    tile.group = group
  }

  apply(project: Project, patch: Update, projection?: Projection): Frame {
    if (patch.fresh) this.dispose()
    const dirty = new Set<string>()
    if (!projection) {
      if (this.mesher) {
        const changes = this.mesher.extend(project.palette, patch.materials)
        if (changes) this.repaint(dirty, changes)
      } else this.mesher = new VoxelMesher(project.palette, patch.materials)
    }
    for (const key of patch.removed) {
      const prev = this.tiles.get(key)
      this.invalidate(dirty, prev?.border)
      release(prev)
      this.tiles.delete(key)
    }
    for (const tile of patch.changed) {
      const prev = this.tiles.get(tile.key)
      const edge = border(tile.cells)
      if (!patch.fresh) this.invalidate(dirty, prev?.border, edge)
      release(prev)
      this.tiles.set(tile.key, { ...tile, border: edge })
      dirty.add(tile.key)
    }
    let meshed = 0
    for (const key of dirty) {
      const tile = this.tiles.get(key)
      if (!tile) continue
      release(tile)
      this.mesh(tile, patch.materials, projection)
      meshed++
    }
    if (!this.view || dirty.size || patch.removed.length || this.environment !== project.scene.environment) {
      this.view?.dispose()
      this.view = buildVoxelView(project, this.root)
      this.environment = project.scene.environment
    }
    return { scene: this.view, count: patch.count, warnings: patch.warnings, stats: { ...patch.stats, meshed } }
  }

  dispose() {
    this.view?.dispose()
    this.view = undefined
    this.mesher?.dispose()
    this.mesher = undefined
    for (const tile of this.tiles.values()) release(tile)
    this.tiles.clear()
  }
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
 * Each patch depends on its predecessor. Always apply replies in order and
 * coalesce pending edits into the newest scene while the worker is busy.
 */
export class VoxelPreview {
  private map = new VoxelMap()
  private tiles = new Map<string, Tile>()
  private keys: string[] = []
  private projection?: object
  private worker?: Worker
  private active?: Task
  private pending?: Task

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

  // Selection needs the original swatch even if several swatches project to the same block.
  materialAt(cell: Point) {
    const tile = this.tiles.get(cell.map((v) => Math.floor(v / EDGE)).join(","))
    if (!tile) return
    const { cells } = tile
    for (let i = 0; i < cells.length; i += 5)
      if (cells[i] === cell[0] && cells[i + 1] === cell[1] && cells[i + 2] === cell[2])
        return this.keys[cells[i + 3]]
  }

  private start(task: Task) {
    this.active = task
    const { code, layer, solo } = task.request
    try {
      if (!this.worker) {
        const worker = new Worker("worker.js", { type: "module" })
        worker.onmessage = ({ data }: { data: { patch: Update; error?: string } }) => {
          if (this.worker !== worker || !this.active) return
          const task = this.active
          try {
            if (data.error) task.reject(Error(data.error))
            else {
              const { project, projection } = task.request
              let patch = data.patch
              this.keys = patch.materials
              if (patch.fresh) this.tiles.clear()
              for (const key of patch.removed) this.tiles.delete(key)
              for (const tile of patch.changed) this.tiles.set(tile.key, tile)
              if (projection?.cache !== this.projection) {
                patch = { ...patch, fresh: true, changed: [...this.tiles.values()], removed: [] }
                this.projection = projection?.cache
              }
              if (projection) patch = projection.transform(this.tiles.values(), patch)
              task.resolve(this.map.apply(project, patch, projection))
            }
          } catch (e) {
            // If geometry upload failed, a new worker must send a complete frame.
            this.stop()
            task.reject(e)
          }
          this.next()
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
    this.map.dispose()
    this.tiles.clear()
    this.projection = undefined
    const error = new Error("工作台已关闭")
    this.active?.reject(error)
    this.pending?.reject(error)
    this.active = this.pending = undefined
  }
}
