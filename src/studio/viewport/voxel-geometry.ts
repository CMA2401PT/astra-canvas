import { cornerAO } from "../../geometry/math.ts"
import { patterns, noise, pixel, strength } from "./patterns.ts"
import * as T from "three"
import type { Material, Palette, Point, Voxels } from "../../scene/types.ts"

import { SectionVolume } from "../../voxel/section.ts"

// 给六面、十二边、八角的邻格查询留一圈边距。紧凑模型用连续数组，超大跨度退回到 16^3 分块体素卷。
function neighbours(c: Int32Array, materials: Material[]) {
  if (!c.length) return () => undefined
  let x0 = Infinity,
    y0 = Infinity,
    z0 = Infinity
  let x1 = -Infinity,
    y1 = -Infinity,
    z1 = -Infinity
  for (let i = 0; i < c.length; i += 5) {
    x0 = Math.min(x0, c[i])
    y0 = Math.min(y0, c[i + 1])
    z0 = Math.min(z0, c[i + 2])
    x1 = Math.max(x1, c[i])
    y1 = Math.max(y1, c[i + 1])
    z1 = Math.max(z1, c[i + 2])
  }
  const w = x1 - x0 + 3,
    h = y1 - y0 + 3
  const size = w * h * (z1 - z0 + 3)
  const offset = (x: number, y: number, z: number) => x - x0 + 1 + w * (y - y0 + 1 + h * (z - z0 + 1))
  if (size > 0 && size <= Math.min(c.length * 4, 8_000_000) && materials.length < 65536) {
    const ids = materials.length < 256 ? new Uint8Array(size) : new Uint16Array(size)
    for (let i = 0; i < c.length; i += 5) ids[offset(c[i], c[i + 1], c[i + 2])] = c[i + 3] + 1
    return (x: number, y: number, z: number) => {
      if (x < x0 - 1 || x > x1 + 1 || y < y0 - 1 || y > y1 + 1 || z < z0 - 1 || z > z1 + 1) return undefined
      const id = ids[offset(x, y, z)]
      return id ? materials[id - 1] : undefined
    }
  }
  const vol = new SectionVolume(c.length / 5 + 1)
  for (let i = 0; i < c.length; i += 5) vol.write(c[i], c[i + 1], c[i + 2], c[i + 3], 0)
  return (x: number, y: number, z: number) => {
    const hit = vol.get(x, y, z)
    return hit ? materials[hit.material] : undefined
  }
}

// 每个纹样提供八档强度，共用一张贴图，避免为每个方块创建单独材质。
function atlas() {
  const bytes = new Uint8Array(128 * 128 * 4)
  for (let y = 0; y < 128; y++)
    for (let x = 0; x < 128; x++) {
      const i = 4 * (y * 128 + x)
      bytes.fill(pixel(patterns[x >> 4], x % 16, y % 16, (y >> 4) / 7), i, i + 3)
      bytes[i + 3] = 255
    }
  const map = new T.DataTexture(bytes, 128, 128)
  map.generateMipmaps = true
  map.minFilter = T.NearestMipmapLinearFilter
  map.needsUpdate = true
  return map
}

const directions = [0, 1, 2].flatMap((d) =>
  [-1, 1].map((s) => ({
    d,
    s,
    u: (d + (s === 1 ? 1 : 2)) % 3,
    v: (d + (s === 1 ? 2 : 1)) % 3,
    normal: [d === 0 ? s : 0, d === 1 ? s : 0, d === 2 ? s : 0],
  })),
)
type Side = (typeof directions)[number]
const corners = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
]
const flat = [1, 1, 1, 1]
const triangleIndices = [
  [0, 1, 2, 0, 2, 3],
  [0, 1, 3, 1, 2, 3],
]
const capacity = 8192

/** 分批控制峰值内存，避免每格一个 Mesh。每面四个独立顶点，便于存储各角遮蔽。 */
class Batch {
  count = 0
  positions = new Float32Array(capacity * 12)
  normals = new Int8Array(capacity * 12)
  colors = new Float32Array(capacity * 12)
  uv = new Float32Array(capacity * 8)
  indices = new Uint16Array(capacity * 6)
  owners = new Uint32Array(capacity)
  root: T.Group
  origin?: Point
  material: T.MeshLambertMaterial
  owner = 0
  texture = 0
  pattern = 0

  constructor(root: T.Group, m: Material, map: T.DataTexture) {
    this.root = root
    const transparent = (m.opacity ?? 1) < 1
    this.material = new T.MeshLambertMaterial({
      vertexColors: true,
      map,
      transparent,
      opacity: m.opacity ?? 1,
      depthWrite: !transparent,
      emissive: m.color,
      emissiveIntensity: (m.glow ?? 0) * 0.6,
    })
  }

  quad(min: number[], max: number[], side: Side, color: T.Color, ao = flat) {
    const { d, s, u, v, normal } = side
    const index = 4 * this.count
    this.owners[this.count] = this.owner
    const xyz = [0, 0, 0]
    xyz[d] = s > 0 ? max[d] : min[d]
    for (let k = 0; k < 4; k++) {
      const [a, b] = corners[k]
      xyz[u] = a ? max[u] : min[u]
      xyz[v] = b ? max[v] : min[v]
      const offset = 3 * (index + k)
      this.positions[offset] = xyz[0] - (this.origin?.[0] ?? 0)
      this.positions[offset + 1] = xyz[1] - (this.origin?.[1] ?? 0)
      this.positions[offset + 2] = xyz[2] - (this.origin?.[2] ?? 0)
      this.normals[offset] = normal[0] * 127
      this.normals[offset + 1] = normal[1] * 127
      this.normals[offset + 2] = normal[2] * 127
      this.colors[offset] = color.r * ao[k]
      this.colors[offset + 1] = color.g * ao[k]
      this.colors[offset + 2] = color.b * ao[k]
      const horizontal = u === 1 || (d === 1 && u !== 0) ? b : a
      const vertical = u === 1 || (d === 1 && u !== 0) ? a : b
      this.uv[2 * (index + k)] = (16 * this.pattern + 0.5 + 15 * horizontal) / 128
      this.uv[2 * (index + k) + 1] = (16 * this.texture + 0.5 + 15 * vertical) / 128
    }
    // 以亮度较低的对角线分割，凹角不会产生不对称的亮斑。
    const triangles = triangleIndices[ao[0] + ao[2] > ao[1] + ao[3] ? 1 : 0]
    for (let j = 0; j < 6; j++) this.indices[6 * this.count + j] = index + triangles[j]
    if (++this.count === capacity) this.flush()
  }

  box(min: number[], max: number[], color: T.Color) {
    for (const side of directions) this.quad(min, max, side, color)
  }

  flush() {
    const n = this.count
    if (!n) return
    const g = new T.BufferGeometry()
    // Chunk-local coordinates fit in fixed-point Uint16. Keep the one-shot
    // path in world space for arbitrary models with no bounded extent.
    const pos = this.positions.subarray(0, 12 * n)
    if (this.origin) {
      const packed = new Uint16Array(pos.length)
      // Compute exact bounds as we pack, avoiding three more passes over
      // the same vertices during framing, frustum culling and ray casting.
      const box = new T.Box3()
      const { min, max } = box
      for (let i = 0; i < pos.length; i += 3) {
        const x = (packed[i] = Math.round(pos[i] * 1024))
        const y = (packed[i + 1] = Math.round(pos[i + 1] * 1024))
        const z = (packed[i + 2] = Math.round(pos[i + 2] * 1024))
        min.x = Math.min(min.x, x)
        min.y = Math.min(min.y, y)
        min.z = Math.min(min.z, z)
        max.x = Math.max(max.x, x)
        max.y = Math.max(max.y, y)
        max.z = Math.max(max.z, z)
      }
      g.boundingBox = box
      g.boundingSphere = box.getBoundingSphere(new T.Sphere())
      g.setAttribute("position", new T.BufferAttribute(packed, 3))
    } else g.setAttribute("position", new T.BufferAttribute(pos.slice(), 3))
    g.setAttribute("normal", new T.BufferAttribute(this.normals.slice(0, 12 * n), 3, true))
    const colors = new Uint16Array(12 * n)
    for (let i = 0; i < colors.length; i++) colors[i] = Math.round(Math.min(1, this.colors[i]) * 65535)
    g.setAttribute("color", new T.BufferAttribute(colors, 3, true))
    const uv = new Uint16Array(8 * n)
    for (let i = 0; i < uv.length; i++) uv[i] = Math.round(this.uv[i] * 65535)
    g.setAttribute("uv", new T.BufferAttribute(uv, 2, true))
    g.setIndex(new T.BufferAttribute(this.indices.slice(0, 6 * n), 1))
    const mesh = new T.Mesh(g, this.material)
    if (this.origin) {
      mesh.scale.setScalar(1 / 1024)
      mesh.position.set(...this.origin)
    }
    mesh.userData.owners = this.owners.slice(0, n)
    mesh.castShadow = !this.material.transparent
    mesh.receiveShadow = true
    this.root.add(mesh)
    this.count = 0
  }
}

const solid = (m?: Material) => m && (!m.shape || m.shape === "cube") && (m.opacity ?? 1) >= 1

// The preview already has a dense, one-cell-padded neighbourhood. All eight
// samples for a face can use the same base index, without world conversions.
interface Grid {
  ids: Uint32Array
  at(x: number, y: number, z: number): number
  strides: number[]
}

function gridAO(ao: number[], ids: Uint32Array, opaque: number[], p: number, u: number, v: number) {
  const left = opaque[ids[p - u]]
  const right = opaque[ids[p + u]]
  const bottom = opaque[ids[p - v]]
  const top = opaque[ids[p + v]]
  ao[0] = cornerAO(left, bottom, opaque[ids[p - u - v]])
  ao[1] = cornerAO(right, bottom, opaque[ids[p + u - v]])
  ao[2] = cornerAO(right, top, opaque[ids[p + u + v]])
  ao[3] = cornerAO(left, top, opaque[ids[p - u + v]])
  return ao
}

/** 在朝外一层取四边和四角的占用。两条边都被挡住时，角落格的状态不再影响结果。 */
function occlusion(at: ReturnType<typeof neighbours>, p: number[], side: Side) {
  const { u, v } = side
  function occupied(a: number, b: number) {
    p[u] += a
    p[v] += b
    const yes = solid(at(p[0], p[1], p[2]))
    p[u] -= a
    p[v] -= b
    return yes ? 1 : 0
  }
  const left = occupied(-1, 0),
    right = occupied(1, 0),
    bottom = occupied(0, -1),
    top = occupied(0, 1)
  return corners.map(([a, b]) => cornerAO(a ? right : left, b ? top : bottom, occupied(2 * a - 1, 2 * b - 1)))
}

const stem = new T.Color("#477333"),
  leaf = new T.Color("#8eb342"),
  pollen = new T.Color("#ffcb52")
function flower(batch: Batch, x: number, y: number, z: number, petal: T.Color) {
  x += 0.38 + 0.24 * noise(x, y, z)
  z += 0.38 + 0.24 * noise(z, x, y)
  const h = y + 0.58 + 0.2 * noise(x, z, y)
  batch.box([x - 0.045, y, z - 0.045], [x + 0.045, h, z + 0.045], stem)
  batch.box([x - 0.23, y + 0.2, z - 0.06], [x + 0.02, y + 0.32, z + 0.06], leaf)
  batch.box([x - 0.03, y + 0.28, z - 0.06], [x + 0.2, y + 0.4, z + 0.06], leaf)
  batch.box([x - 0.27, h - 0.03, z - 0.13], [x + 0.27, h + 0.15, z + 0.13], petal)
  batch.box([x - 0.13, h - 0.02, z - 0.27], [x + 0.13, h + 0.14, z + 0.27], petal)
  batch.box([x - 0.08, h + 0.15, z - 0.08], [x + 0.08, h + 0.21, z + 0.08], pollen)
}

function fence(batch: Batch, x: number, y: number, z: number, color: T.Color, at: ReturnType<typeof neighbours>) {
  batch.box([x + 0.37, y, z + 0.37], [x + 0.63, y + 1, z + 0.63], color)
  for (const [dx, dz] of [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ]) {
    const m = at(x + dx, y, z + dz)
    if (!m || (m.shape !== "fence" && !solid(m))) continue
    const cx = x + 0.5 + 0.25 * dx,
      cz = z + 0.5 + 0.25 * dz
    const w = dx ? 0.25 : 0.07,
      d = dz ? 0.25 : 0.07
    for (const t of [0.28, 0.72]) batch.box([cx - w, y + t, cz - d], [cx + w, y + t + 0.14, cz + d], color)
  }
}

/** Reuse the atlas, material objects and batch scratch space across chunks. */
export class VoxelMesher {
  readonly materials: Material[] = []
  private colors: T.Color[] = []
  private opaque = [0]
  private styles: string[] = []
  private surfaces: string[] = []
  private batchKeys: string[] = []
  private map = atlas()
  private batches = new Map<string, Batch>()

  constructor(palette: Palette, keys: string[]) {
    this.extend(palette, keys)
  }

  // 1 = repaint affected tiles, 2 = also check their neighbours for changes
  // to occlusion, transparent interfaces or fence connections.
  extend(palette: Palette, keys: string[]): Uint8Array | undefined {
    const aliases = new Map<Material, number>()
    let changes: Uint8Array | undefined
    for (let i = 0; i < keys.length; i++) {
      const m = palette[keys[i]]
      if (!aliases.has(m)) aliases.set(m, i)
      const style = JSON.stringify([m.color, m.pattern, m.texture, m.glow, m.opacity])
      // The mesher culls interior faces between two references to the same swatch.
      const surface = JSON.stringify([m.shape, solid(m), aliases.get(m)])
      this.materials[i] = m
      if (style === this.styles[i] && surface === this.surfaces[i]) continue
      if (this.styles[i] !== undefined) {
        changes ??= new Uint8Array(keys.length)
        changes[i] = surface === this.surfaces[i] ? 1 : 2
      }
      this.styles[i] = style
      this.surfaces[i] = surface
      this.opaque[i + 1] = solid(m) ? 1 : 0
      this.colors[i] = new T.Color(m.color)
      this.batchKeys[i] = m.glow ? "light/" + i + "/" + style : String(m.opacity ?? 1)
    }
    for (const list of [this.batchKeys, this.materials, this.colors, this.styles, this.surfaces]) {
      list.length = keys.length
    }
    this.opaque.length = keys.length + 1
    // Retire unused opacity and emissive batches, including their scratch
    // buffers, when a script cycles through a sequence of different swatches.
    const active = new Set(this.batchKeys)
    for (const [key, batch] of this.batches) {
      if (active.has(key)) continue
      batch.material.dispose()
      this.batches.delete(key)
    }
    return changes
  }

  dispose() {
    this.map.dispose()
    for (const batch of this.batches.values()) batch.material.dispose()
    this.batches.clear()
  }

  mesh(c: Int32Array, neighbourhood: ReturnType<typeof neighbours> | Grid, origin?: Point) {
    const root = new T.Group()
    const { materials, colors, map, batches, opaque } = this
    const grid = typeof neighbourhood === "function" ? undefined : neighbourhood
    const at =
      typeof neighbourhood === "function"
        ? neighbourhood
        : (x: number, y: number, z: number) => materials[neighbourhood.ids[neighbourhood.at(x, y, z)] - 1]
    const ao = [0, 0, 0, 0]
    const color = new T.Color()
    for (let i = 0; i < c.length; i += 5) {
      const x = c[i],
        y = c[i + 1],
        z = c[i + 2],
        index = c[i + 3],
        m = materials[index]
      const key = this.batchKeys[index]
      let batch = batches.get(key)
      if (!batch) batches.set(key, (batch = new Batch(root, m, map)))
      batch.root = root
      batch.origin = origin
      batch.owner = i
      const amount = strength(m)
      batch.pattern = Math.max(0, patterns.indexOf(m.pattern ?? "grain"))
      batch.texture = Math.max(0, Math.min(7, Math.round(amount * 7)))
      color.copy(colors[index]).multiplyScalar(1 + amount * (0.2 + 0.34 * (noise(x, y, z) - 0.5)))
      if (m.shape === "flower") {
        flower(batch, x, y, z, color)
      } else if (m.shape === "fence") {
        fence(batch, x, y, z, color, at)
      } else {
        const slab = m.shape === "slab"
        const min = [x, y, z],
          max = [x + 1, y + (slab ? 0.5 : 1), z + 1]
        const base = grid ? grid.at(x, y, z) : 0
        for (const side of directions) {
          const { d, s, u, v } = side
          const slabTop = slab && d === 1 && s > 0
          if (grid) {
            const { ids, strides } = grid
            const p = base + s * strides[d]
            const other = ids[p]
            if (!slabTop && (opaque[other] || (other && materials[other - 1] === m && (!slab || d !== 1)))) continue
            batch.quad(min, max, side, color, slab ? flat : gridAO(ao, ids, opaque, p, strides[u], strides[v]))
          } else {
            const p = [x, y, z]
            p[d] += s
            const other = at(p[0], p[1], p[2])
            if (!slabTop && (solid(other) || (other === m && (!slab || d !== 1)))) continue
            batch.quad(min, max, side, color, slab ? flat : occlusion(at, p, side))
          }
        }
      }
    }
    for (const batch of batches.values()) batch.flush()
    return root
  }
}

export function voxelGeometry(palette: Palette, voxels: Voxels) {
  const mesher = new VoxelMesher(palette, voxels.materials)
  return mesher.mesh(voxels.cells, neighbours(voxels.cells, mesher.materials))
}
