import type { ColorFilter } from "./filter.ts"
import { faceTriangles, pathPoints } from "../geometry/curves.ts"
import { roadPath } from "../geometry/road.ts"
import { Line3, Triangle, Vector3 } from "three"
import { IDENTITY, compose, map3, toLocal, toWorld, type Pose } from "../geometry/math.ts"
import type { Source, Options } from "./building.ts"
import { boundsOf, localBounds, type Bounds } from "../geometry/bounds.ts"
import { assemble, subtree, type Expansion } from "./assembly.ts"
import type { Camera, Leaf, Part, Point } from "./types.ts"

export { toLocal, toWorld }

export interface Mark {
  material: string
  at: Point // leaf-relative coordinates when attached, otherwise a world cell
  owner?: string
  scope?: string
  variant?: string
  binding?: { count: number; vertices: number[]; weights: number[]; offset: Point }
}

export interface Layer {
  branch?: { path: string; context: Layer }
  changes?: Record<string, Partial<Part>>
  /** Stable instance path within a specific chain of building types. */
  variants?: Record<string, Record<string, Partial<Part>>>
  added?: Part[]
  /** Shared scenes deliberately added to the current work's insertion menu. */
  imports?: string[]
  placements?: (Options & { id: string; design: string })[]
  cameras?: Camera[]
  filter?: ColorFilter
  marks?: Mark[]
}

export interface Entry {
  part: Part
  variant?: string
  pose: Pose
  parent?: Entry
  hidden: boolean
  fill?: string
}

export function indexParts(parts: Part[]) {
  const index = new Map<string, Entry>()
  function visit(part: Part, parent?: Entry) {
    if (!part.id || typeof part.id !== "string" || index.has(part.id) || part.id in Object.prototype) {
      throw Error("无效或重复的部件 ID " + part.id)
    }
    const pose = compose(parent?.pose ?? IDENTITY, part.transform ?? {})
    const entry = {
      part,
      parent,
      pose,
      hidden: !!(parent?.hidden || part.hidden),
      fill: part.fill ?? parent?.fill,
    }
    index.set(part.id, entry)
    if (part.kind === "group") for (const child of part.children) visit(child, entry)
  }
  for (const part of parts) visit(part)
  return index
}

// 归一化到局部包围盒（旋转与父级变换前）；附着笔触允许落在部件外部。
export function envelope(p: Leaf): [Point, Point] {
  if (p.kind === "point" && !p.radius) return [p.center, [1, 1, 1]]
  const [lo, hi] = localBounds(p)
  const minSize = p.kind === "line" || p.kind === "face" ? 1 : 0
  return [map3((i) => (lo[i] + hi[i]) / 2), map3((i) => Math.max(minSize, hi[i] - lo[i]))]
}
// 仅靠包围盒归一化无法随内部控制点变形，落笔时绑定最近线段或三角形并记录权重。
function vertices(p: Extract<Leaf, { points: Point[] }>) {
  return p.kind === "road" ? roadPath(p) : p.kind === "line" ? pathPoints(p) : p.points
}
function bindVertices(p: Extract<Leaf, { points: Point[] }>, local: Point): Mark["binding"] {
  const pts = vertices(p).map((v) => new Vector3(...v))
  const q = new Vector3(...local)
  let best = Infinity,
    result: Mark["binding"]
  function candidate(vertices: number[], weights: number[], position: Vector3) {
    const distance = position.distanceToSquared(q)
    if (distance < best) {
      best = distance
      result = { count: pts.length, vertices, weights, offset: map3((i) => local[i] - position.getComponent(i)) }
    }
  }
  if (p.kind !== "face") {
    for (let i = 1; i < pts.length; i++) {
      const line = new Line3(pts[i - 1], pts[i])
      const t = line.distanceSq() ? line.closestPointToPointParameter(q, true) : 0
      candidate([i - 1, i], [1 - t, t], line.at(t, new Vector3()))
    }
  } else {
    for (const v of faceTriangles(p)) {
      const face = new Triangle(pts[v[0]], pts[v[1]], pts[v[2]])
      const closest = face.closestPointToPoint(q, new Vector3())
      const weights = face.getBarycoord(closest, new Vector3())
      if (weights) candidate(v, weights.toArray(), closest)
    }
  }
  return result
}

export function makeMark(material: string, cell: Point, entry?: Entry): Mark {
  if (!entry || entry.part.kind === "group") return { material, at: cell }
  const [center, dimensions] = envelope(entry.part)
  const q = toLocal(
    entry.pose,
    map3((i) => cell[i] + 0.5),
  )
  const binding = "points" in entry.part ? bindVertices(entry.part, q) : undefined
  return {
    material,
    owner: entry.part.id,
    variant: entry.variant,
    binding,
    at: map3((i) => (q[i] - center[i]) / dimensions[i]),
  }
}

export function resolveMark(mark: Mark, index: Map<string, Entry>): Point | undefined {
  if (!mark.owner) return mark.at
  const entry = index.get(mark.owner)
  if (!entry || entry.hidden || entry.part.kind === "group" || (mark.variant && mark.variant !== entry.variant))
    return
  const part = entry.part,
    b = mark.binding
  let q: Point
  const points = b && "points" in part && vertices(part)
  if (points && b && b.count === points.length) {
    q = map3((i) => b.vertices.reduce((n, v, j) => n + points[v][i] * b.weights[j], b.offset[i]))
  } else {
    const [center, dimensions] = envelope(part)
    q = map3((i) => center[i] + mark.at[i] * dimensions[i])
  }
  const world = toWorld(entry.pose, q)
  return map3((i) => Math.floor(world[i] + 1e-9))
}

export function validateCameras(cameras: Camera[]) {
  const seen = new Set<string>()
  if (!cameras.length) throw Error("请至少保留一个相机")
  for (const c of cameras) {
    if (!c.id || seen.has(c.id)) throw Error("相机 ID 无效或重复")
    seen.add(c.id)
    if (
      c.eye.length !== 3 ||
      c.target.length !== 3 ||
      c.rect.length !== 4 ||
      (c.avoidPanels !== undefined && typeof c.avoidPanels !== "boolean") ||
      (c.fitAspect != null && (!Number.isFinite(c.fitAspect) || c.fitAspect <= 0)) ||
      ![...c.eye, ...c.target, ...c.rect, c.fov, c.ortho ?? 1].every(Number.isFinite) ||
      !(c.fov > 0 && c.fov < 180 && (c.ortho ?? 1) > 0) ||
      Math.hypot(...map3((i) => c.eye[i] - c.target[i])) < 1e-6 ||
      c.rect.some((n) => n < 0) ||
      c.rect[2] <= 0 ||
      c.rect[3] <= 0 ||
      c.rect[0] + c.rect[2] > 1.000001 ||
      c.rect[1] + c.rect[3] > 1.000001
    )
      throw Error("相机位置、视野或画框无效 " + c.id)
  }
}

export function composeProject(base: Source, layer: Layer = {}) {
  const compiled = assemble(layer.branch ? subtree(base, layer.branch.path, layer.branch.context) : base, layer)
  return finish(compiled, layer)
}

function finish(compiled: Expansion, layer: Layer, isolated = false) {
  const { project, warnings } = compiled
  const { scene } = project
  validateCameras(scene.cameras)
  const index = indexParts(scene.parts)
  for (const [id, variant] of compiled.variants) index.get(id)!.variant = variant
  const marks = new Map<string, number>()
  const missing = new Set<string>()
  let conflicts = 0,
    fallback = 0
  for (const [i, m] of (layer.marks ?? []).entries()) {
    if (isolated && (m.owner ? !index.has(m.owner) : m.scope !== scene.selection)) continue
    if (m.owner && m.variant && index.get(m.owner)?.variant !== m.variant) continue
    const cell = resolveMark(m, index)
    if (!cell) {
      if (m.owner && !index.get(m.owner)?.hidden) missing.add(m.owner)
      continue
    }
    if (cell.length !== 3 || !cell.every(Number.isSafeInteger) || typeof m.material !== "string") {
      throw Error("无效的手修记录 " + i)
    }
    if (m.material !== "air" && !Object.hasOwn(project.palette, m.material)) {
      warnings.push("第 " + (i + 1) + " 笔所需材质 " + m.material + " 不在当前作品中，笔触已保留")
      continue
    }
    const owner = m.owner && index.get(m.owner)?.part
    if (m.binding && owner && (!("points" in owner) || vertices(owner).length !== m.binding.count)) fallback++
    const key = cell.join(",")
    if (marks.has(key)) conflicts++
    marks.set(key, i)
    ;(scene.edits ??= {})[key] = m.material
  }
  for (const id of missing) warnings.push("手修失去部件 " + id + "，记录已保留")
  if (fallback) warnings.push(fallback + " 笔手修的顶点数已变，改按局部包围盒定位")
  if (conflicts) warnings.push(conflicts + " 笔手修重叠，显示最后一笔")
  return { ...compiled, index, marks }
}
export type Composition = ReturnType<typeof composeProject>

/** Plain edits target an address. Interactive edits to nested parts are bound
 * to the current design, allowing alternate designs to coexist in the file. */
export function changeTable(layer: Layer, variant?: string) {
  if (!variant) return (layer.changes ??= {})
  return ((layer.variants ??= {})[variant] ??= {})
}

export function changesAt(layer: Layer, entry: Entry) {
  const id = entry.part.id
  const local = entry.variant ? layer.variants?.[entry.variant]?.[id] : undefined
  const common = layer.changes?.[id]
  return local && common ? { ...common, ...local } : (local ?? common)
}

/** A transient view of one occurrence. Retain its ancestors for placement,
 * inherited styles and sampling. The source and persistent visibility stay intact. */
export function isolate(doc: Composition, layer: Layer, id?: string): Composition {
  if (!id) return doc
  const entry = doc.index.get(id)
  if (!entry) throw Error("找不到要单独显示的部件 " + id)
  let part: Part = { ...entry.part, hidden: false }
  for (let parent = entry.parent; parent; parent = parent.parent) {
    if (parent.part.kind !== "group") throw Error("无效的父部件 " + parent.part.id)
    part = { ...parent.part, hidden: false, children: [part] }
  }
  const scene = { ...doc.project.scene, selection: id, parts: [part], edits: undefined }
  const boxes = new Map<string, Bounds>()
  const bounds = boundsOf([part], undefined, boxes)
  const keep = new Set(indexParts([part]).keys())
  const variants = new Map([...doc.variants].filter(([key]) => keep.has(key)))
  const instances = new Map([...doc.instances].filter(([key]) => keep.has(key)))
  return finish(
    { instances, variants, boxes, bounds, project: { ...doc.project, scene }, warnings: [] },
    layer,
    true,
  )
}
