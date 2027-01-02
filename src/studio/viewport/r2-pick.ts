import * as T from "three"
import { cameraRay, type Camera as R2Camera, type VerticalRange } from "neomega-r2-core"
import type { Camera, Point } from "../../scene/types.ts"
import { SECTION_EDGE, SECTION_SHIFT, tileCellAt, type SectionTile } from "../../voxel/section.ts"
import type { ClearSpace } from "./camera.ts"
import type { Pick } from "./graphics.ts"
import type { R2SceneSource } from "./r2-source.ts"

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))

function tileKeyOf(sx: number, sy: number, sz: number) {
  return sx + "," + sy + "," + sz
}

/** 把 Astra 相机（含避让侧栏的偏心投影 ClearSpace）精确换算为 r2-core 相机契约。 */
export function astraCameraToR2(c: Camera, w: number, h: number, space?: ClearSpace): R2Camera {
  const dx = c.target[0] - c.eye[0]
  const dy = c.target[1] - c.eye[1]
  const dz = c.target[2] - c.eye[2]
  const len = Math.hypot(dx, dy, dz) || 1
  const yaw = Math.atan2(dx / len, -dz / len)
  const pitch = Math.asin(clamp(dy / len, -1, 1))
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

/** 包围盒上界是开区间。优先沿用常规世界原点，必要时平移整个目录。 */
export function sceneVerticalRange(bounds: T.Box3): VerticalRange {
  const low = Math.floor(bounds.min.y / 16) * 16
  const high = Math.ceil(bounds.max.y / 16) * 16
  let height = 512
  while (height < high - low && height < 4096) height *= 2
  if (high - low > height) throw RangeError("作品纵向跨度超过 4096 格")
  return { minY: Math.max(high - height, Math.min(-64, low)), height }
}

/** 根据已占用的 SectionTile 计算世界包围盒（空场景回退到 [-5,0,-5]..[5,10,5]）。 */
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

function nextBoundaryDistance(origin: number, invDir: number, cell: number, step: number): number {
  if (step > 0) return (cell + 1 - origin) * invDir
  if (step < 0) return (cell - origin) * invDir
  return Infinity
}

function fallbackHitNormal(dx: number, dy: number, dz: number): T.Vector3 {
  const nx = -Math.sign(dx) || 0
  const ny = -Math.sign(dy) || 1
  const nz = -Math.sign(dz) || 0
  return new T.Vector3(nx, ny, nz).normalize()
}

function entryBoxNormal(
  ox: number,
  oy: number,
  oz: number,
  dx: number,
  dy: number,
  dz: number,
  t: number,
  bMin: T.Vector3,
  bMax: T.Vector3,
): [number, number, number] {
  if (t <= 0) return [0, 0, 0]
  const eps = 1e-3
  if (Math.abs(ox + dx * t - bMin.x) < eps) return [-1, 0, 0]
  if (Math.abs(ox + dx * t - bMax.x) < eps) return [1, 0, 0]
  if (Math.abs(oy + dy * t - bMin.y) < eps) return [0, -1, 0]
  if (Math.abs(oy + dy * t - bMax.y) < eps) return [0, 1, 0]
  if (Math.abs(oz + dz * t - bMin.z) < eps) return [0, 0, -1]
  if (Math.abs(oz + dz * t - bMax.z) < eps) return [0, 0, 1]
  return [0, 0, 0]
}

function exitSectionDistance(
  secX: number,
  secY: number,
  secZ: number,
  ox: number,
  oy: number,
  oz: number,
  invX: number,
  invY: number,
  invZ: number,
  sx: number,
  sy: number,
  sz: number,
): { tExit: number; normal: [number, number, number] } {
  const ex = sx > 0 ? (secX + 1) << SECTION_SHIFT : secX << SECTION_SHIFT
  const ey = sy > 0 ? (secY + 1) << SECTION_SHIFT : secY << SECTION_SHIFT
  const ez = sz > 0 ? (secZ + 1) << SECTION_SHIFT : secZ << SECTION_SHIFT
  const tx = sx ? (ex - ox) * invX : Infinity
  const ty = sy ? (ey - oy) * invY : Infinity
  const tz = sz ? (ez - oz) * invZ : Infinity
  if (tx <= ty && tx <= tz) return { tExit: tx, normal: [-sx, 0, 0] }
  if (ty <= tz) return { tExit: ty, normal: [0, -sy, 0] }
  return { tExit: tz, normal: [0, 0, -sz] }
}

/** 同步纯 CPU 3D DDA 精确拾取（零 WebGPU 依赖，支持 16³ 空块快跳与 Java 留空穿透）。 */
export function pickScene(
  scene: R2SceneSource,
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
    if (t0 > t1) [t0, t1] = [t1, t0]
    if (t0 > tMin) tMin = t0
    if (t1 < tMax) tMax = t1
    return tMin <= tMax
  }
  if (!clipAxis(ox, dx, invX, bMin.x, bMax.x)) return undefined
  if (!clipAxis(oy, dy, invY, bMin.y, bMax.y)) return undefined
  if (!clipAxis(oz, dz, invZ, bMin.z, bMax.z)) return undefined

  let t = Math.max(0, tMin)
  const sx = Math.sign(dx)
  const sy = Math.sign(dy)
  const sz = Math.sign(dz)

  let cx = Math.floor(ox + dx * (t + 1e-5))
  let cy = Math.floor(oy + dy * (t + 1e-5))
  let cz = Math.floor(oz + dz * (t + 1e-5))
  let [nx, ny, nz] = entryBoxNormal(ox, oy, oz, dx, dy, dz, t, bMin, bMax)

  let tNextX = nextBoundaryDistance(ox, invX, cx, sx)
  let tNextY = nextBoundaryDistance(oy, invY, cy, sy)
  let tNextZ = nextBoundaryDistance(oz, invZ, cz, sz)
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
      const exit = exitSectionDistance(secX, secY, secZ, ox, oy, oz, invX, invY, invZ, sx, sy, sz)
      ;[nx, ny, nz] = exit.normal
      t = Math.max(t, exit.tExit)
      if (t > tMax + 1e-4) break
      const eps = 1e-4
      cx = Math.floor(ox + dx * (t + eps))
      cy = Math.floor(oy + dy * (t + eps))
      cz = Math.floor(oz + dz * (t + eps))
      tNextX = nextBoundaryDistance(ox, invX, cx, sx)
      tNextY = nextBoundaryDistance(oy, invY, cy, sy)
      tNextZ = nextBoundaryDistance(oz, invZ, cz, sz)
      continue
    }

    const cell = tileCellAt(tile, cx, cy, cz)
    if (cell) {
      const material = scene.materialAt(tile, cx, cy, cz, cell.material)
      if (material !== undefined) {
        const hitPoint = new T.Vector3(ox + dx * t, oy + dy * t, oz + dz * t)
        const normal = nx || ny || nz ? new T.Vector3(nx, ny, nz) : fallbackHitNormal(dx, dy, dz)
        return { id: cell.source, material, cell: [cx, cy, cz] as Point, point: hitPoint, normal }
      }
    }

    if (tNextX <= tNextY && tNextX <= tNextZ) {
      t = tNextX
      cx += sx
      tNextX += tDeltaX
      ;[nx, ny, nz] = [-sx, 0, 0]
    } else if (tNextY <= tNextZ) {
      t = tNextY
      cy += sy
      tNextY += tDeltaY
      ;[nx, ny, nz] = [0, -sy, 0]
    } else {
      t = tNextZ
      cz += sz
      tNextZ += tDeltaZ
      ;[nx, ny, nz] = [0, 0, -sz]
    }
  }
  return undefined
}
