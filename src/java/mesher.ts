import * as T from "three"
import type { Point } from "../scene/types.ts"
import type { JavaModels } from "./models.ts"

type Lookup = (x: number, y: number, z: number) => number
const blend = 1,
  unlit = 2,
  double = 4
const corners = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
]
const normals: Point[] = [
  [-1, 0, 0],
  [1, 0, 0],
  [0, -1, 0],
  [0, 1, 0],
  [0, 0, -1],
  [0, 0, 1],
]
const capacity = 8192

// Pack the array of cube tiles below the model atlas. Retrieve both from a
// single texture so that a chunk needs one draw call per render mode.
function texture({ atlas, surfaces, info }: JavaModels) {
  const { atlasWidth: width, atlasHeight, side, layers } = info
  const columns = width / side
  const height = atlasHeight + Math.ceil(layers / columns) * side
  const pixels = new Uint8Array(width * height * 4)
  pixels.set(atlas)
  const linear = Float32Array.from({ length: 256 }, (_, i) => new T.Color(i / 255, 0, 0).convertSRGBToLinear().r)
  function encode(x: number) {
    return Math.round(255 * (x < 0.0031308 ? 12.92 * x : 1.055 * Math.min(1, x) ** (1 / 2.4) - 0.055))
  }
  // The surface array is premultiplied in linear space, unlike the model atlas.
  for (let tile = 0; tile < layers; tile++) {
    const left = (tile % columns) * side,
      top = atlasHeight + Math.floor(tile / columns) * side
    for (let v = 0; v < side; v++) {
      let from = (tile * side + v) * side * 4,
        to = ((top + v) * width + left) * 4
      for (let u = 0; u < side; u++, from += 4, to += 4) {
        const alpha = surfaces[from + 3]
        pixels[to + 3] = alpha
        for (let c = 0; c < 3; c++)
          pixels[to + c] =
            alpha && alpha !== 255 ? encode((linear[surfaces[from + c]] * 255) / alpha) : surfaces[from + c]
      }
    }
  }
  // Stop at one pixel per tile. Smaller mip levels would mix unrelated tiles.
  const levels = [{ data: pixels, width, height }]
  for (let size = side; size > 1; size >>= 1) {
    const prev = levels.at(-1)!,
      w = prev.width / 2,
      h = prev.height / 2,
      src = prev.data
    const data = new Uint8Array(w * h * 4)
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const a = 8 * (x + y * prev.width),
          b = a + 4,
          c = a + 4 * prev.width,
          d = c + 4,
          i = 4 * (x + y * w)
        const aa = src[a + 3],
          ab = src[b + 3],
          ac = src[c + 3],
          ad = src[d + 3],
          sum = aa + ab + ac + ad
        if (!sum) continue
        data[i + 3] = Math.round(sum / 4)
        for (let j = 0; j < 3; j++)
          data[i + j] = encode(
            (linear[src[a + j]] * aa +
              linear[src[b + j]] * ab +
              linear[src[c + j]] * ac +
              linear[src[d + j]] * ad) /
              sum,
          )
      }
    levels.push({ data, width: w, height: h })
  }
  const map = new T.DataTexture(pixels, width, height)
  map.colorSpace = T.SRGBColorSpace
  map.mipmaps = levels
  map.minFilter = T.NearestMipmapLinearFilter
  map.needsUpdate = true
  return map
}

interface Face {
  xyz: number[]
  uv: number[]
  normal: readonly number[]
  tint: number[]
  style: number
  cull: number
}

function texel(start: number, t: number, width: number, size: number) {
  // Give MSAA edge samples room inside the sprite without scaling partial UV rectangles.
  const pixel = start + Math.min(width - 0.32, Math.max(0.32, width * t))
  return Math.round((65535 * pixel) / size)
}
function cubeFace(data: JavaModels, f: number, sideIndex: number, h: number): Face {
  const {
    fast,
    info: { atlasWidth: w, atlasHeight, side },
  } = data
  const axis = sideIndex >> 1,
    layer = fast[f + 6]
  const left = (layer % (w / side)) * side,
    top = atlasHeight + Math.floor(layer / (w / side)) * side
  const xyz: number[] = [],
    uv: number[] = []
  for (const corner of corners) {
    const a = corner[(sideIndex + 1) % 2],
      b = corner[sideIndex % 2]
    const p = [0, 0, 0]
    p[axis] = sideIndex & 1
    p[(axis + 1) % 3] = a
    p[(axis + 2) % 3] = b
    xyz.push(...p)
    const u = fast[f] + a * fast[f + 2] + b * fast[f + 4],
      v = fast[f + 1] + a * fast[f + 3] + b * fast[f + 5]
    uv.push(texel(left, u, side, w), texel(top, v, side, h))
  }
  return {
    xyz,
    uv,
    cull: sideIndex,
    style: fast[f + 7],
    normal: normals[sideIndex],
    tint: Array.from(fast.subarray(f + 8, f + 12)),
  }
}

function planeNormal(bits: number) {
  const x = ((bits << 16) >> 16) / 32767,
    y = (bits >> 16) / 32767
  const z = 1 - Math.abs(x) - Math.abs(y),
    t = Math.max(0, -z)
  return new T.Vector3(x + (x < 0 ? t : -t), y + (y < 0 ? t : -t), z).normalize()
}

function modelFace(data: JavaModels, planes: Float32Array, r: number, offset: number[], height: number): Face {
  const {
    refs,
    quads: q,
    info: { atlasWidth: w, atlasHeight: h },
  } = data
  const f = refs[r + 2] * 28,
    n = planeNormal(refs[r]),
    d = planes[r + 1]
  // R3 stores dual coordinates, not vertices. Solve U·p = a - U.w,
  // V·p = b - V.w, N·p = d to recover each corner, preserving its winding.
  const basis = new T.Matrix3().set(q[f], q[f + 1], q[f + 2], q[f + 4], q[f + 5], q[f + 6], n.x, n.y, n.z)
  const reverse = basis.determinant() < 0
  basis.invert()
  const xyz: number[] = [],
    uv: number[] = []
  const left = q[f + 16] * w,
    top = q[f + 17] * h,
    du = q[f + 18] * w,
    dv = q[f + 19] * h
  for (const corner of corners) {
    const [a, b] = reverse ? [corner[1], corner[0]] : corner
    const v = new T.Vector3(a - q[f + 3], b - q[f + 7], d).applyMatrix3(basis)
    xyz.push(v.x + offset[0], v.y + offset[1], v.z + offset[2])
    const tx = q[f + 8] + a * q[f + 10] + b * q[f + 12],
      ty = q[f + 9] + a * q[f + 11] + b * q[f + 13]
    uv.push(texel(left, tx, du, w), texel(top, ty, dv, height))
  }
  const flags = q[f + 15]
  const style = (q[f + 14] === 2 ? blend : 0) | (flags & unlit) | (flags & 1 ? double : 0)
  const cull = normals.findIndex((normal, i) => {
    const axis = i >> 1
    return (
      n.getComponent(axis) * normal[axis] > 0.99999 &&
      corners.every((_, j) => Math.abs(xyz[3 * j + axis] - (i & 1)) < 1e-5)
    )
  })
  return {
    xyz,
    uv,
    cull,
    style,
    normal: Array.from(q.subarray(f + 24, f + 27)),
    tint: Array.from(q.subarray(f + 20, f + 24)),
  }
}

function faces(data: JavaModels, planes: Float32Array, id: number, h: number) {
  const { headers, fragments } = data
  const offset = headers[id * 4 + 1],
    size = headers[id * 4 + 2]
  const list: Face[] = []
  if (headers[id * 4] !== 2) {
    for (let i = 0; i < size; i++) list.push(cubeFace(data, 4 * offset + 16 * i, i, h))
    return list
  }
  // A surface extending into two cells is listed in both, in different
  // coordinate systems. Draw it once, retaining the source cell for picking.
  const seen = fragments?.[id] ? new Set<string>() : undefined
  const append = (model: number, delta: number[]) => {
    const start = headers[model * 4 + 1],
      end = start + headers[model * 4 + 2]
    for (let r = start; r < end; r++) {
      const face = modelFace(data, planes, 4 * r, delta, h)
      if (seen) {
        const key = face.xyz.map((v) => Math.round(v * 2048)).join() + "/" + face.uv.join()
        if (seen.has(key)) continue
        seen.add(key)
      }
      list.push(face)
    }
  }
  append(id, [0, 0, 0])
  for (const fragment of fragments?.[id] ?? []) append(fragment.model, fragment.offset)
  return list
}

// Match the fragment alpha test during picking, so a ray through a flower's
// empty texels can reach the block behind it.
class JavaMesh extends T.Mesh<T.BufferGeometry, T.MeshLambertMaterial | T.MeshBasicMaterial> {
  override raycast(raycaster: T.Raycaster, hits: T.Intersection[]) {
    let kept = hits.length
    super.raycast(raycaster, hits)
    if (kept === hits.length) return
    const { width, height, data } = (this.material.map as T.DataTexture).image
    for (let i = kept; i < hits.length; i++) {
      const uv = hits[i].uv
      if (
        uv &&
        data &&
        data[(Math.floor(uv.y * height) * width + Math.floor(uv.x * width)) * 4 + 3] <
          this.material.alphaTest * 255
      )
        continue
      hits[kept++] = hits[i]
    }
    hits.length = kept
  }
}

function shade(a: number, b: number, c: number) {
  return a && b ? 0.44 : 1 - 0.23 * (a + b) - 0.13 * c
}

// Each cube face visits a 3x3 plane just outside its own cell. The lookup
// already includes the one-cell halo of adjacent chunks, including corners.
function occlusion(at: Lookup, solid: Uint8Array, x: number, y: number, z: number, side: number, ao: number[]) {
  const axis = side >> 1
  const [ax, ay, az] = normals[2 * ((axis + (side & 1 ? 1 : 2)) % 3) + 1]
  const [bx, by, bz] = normals[2 * ((axis + (side & 1 ? 2 : 1)) % 3) + 1]
  const left = solid[at(x - ax, y - ay, z - az)],
    right = solid[at(x + ax, y + ay, z + az)]
  const down = solid[at(x - bx, y - by, z - bz)],
    up = solid[at(x + bx, y + by, z + bz)]
  ao[0] = shade(left, down, solid[at(x - ax - bx, y - ay - by, z - az - bz)])
  ao[1] = shade(right, down, solid[at(x + ax - bx, y + ay - by, z + az - bz)])
  ao[2] = shade(right, up, solid[at(x + ax + bx, y + ay + by, z + az + bz)])
  ao[3] = shade(left, up, solid[at(x - ax + bx, y - ay + by, z - az + bz)])
}

class Batch {
  count = 0
  private positions = new Int16Array(capacity * 12)
  private uv = new Uint16Array(capacity * 8)
  private colors = new Uint8Array(capacity * 16)
  private normals = new Int8Array(capacity * 12)
  private owners = new Uint32Array(capacity)
  private indices = new Uint16Array(capacity * 6)
  material: T.MeshLambertMaterial | T.MeshBasicMaterial

  constructor(map: T.DataTexture, style: number) {
    const transparent = Boolean(style & blend)
    const opts = {
      map,
      vertexColors: true,
      transparent,
      depthWrite: !transparent,
      side: style & double ? T.DoubleSide : T.FrontSide,
      alphaTest: transparent ? 0.01 : 0.1,
    } as const
    this.material = style & unlit ? new T.MeshBasicMaterial(opts) : new T.MeshLambertMaterial(opts)
    // On distant or grazing faces MSAA can otherwise sample the neighbouring sprite.
    this.material.onBeforeCompile = (shader) => {
      const centered = (chunk: string) => chunk.replace("varying vec2 vMapUv;", "centroid varying vec2 vMapUv;")
      shader.vertexShader = shader.vertexShader.replace(
        "#include <uv_pars_vertex>",
        centered(T.ShaderChunk.uv_pars_vertex),
      )
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <uv_pars_fragment>",
        centered(T.ShaderChunk.uv_pars_fragment),
      )
    }
    for (let i = 0; i < capacity; i++) {
      const a = i * 4
      this.indices.set([a, a + 1, a + 2, a, a + 2, a + 3], 6 * i)
    }
  }

  push(face: Face, x: number, y: number, z: number, owner: number, ao?: number[]) {
    const i = this.count++
    this.owners[i] = owner
    this.uv.set(face.uv, i * 8)
    for (let v = 0; v < 4; v++) {
      const intensity = ao ? ao[v] : 1
      const p = 12 * i + 3 * v,
        c = 16 * i + 4 * v
      this.positions[p] = Math.round((x + face.xyz[3 * v]) * 1024)
      this.positions[p + 1] = Math.round((y + face.xyz[3 * v + 1]) * 1024)
      this.positions[p + 2] = Math.round((z + face.xyz[3 * v + 2]) * 1024)
      for (let axis = 0; axis < 3; axis++) {
        this.normals[p + axis] = Math.round(face.normal[axis] * 127)
        this.colors[c + axis] = Math.round(face.tint[axis] * intensity * 255)
      }
      this.colors[c + 3] = Math.round(face.tint[3] * 255)
    }
  }

  flush(root: T.Group, origin: Point) {
    const n = this.count
    if (!n) return
    const g = new T.BufferGeometry()
    g.setAttribute("position", new T.BufferAttribute(this.positions.slice(0, 12 * n), 3))
    g.setAttribute("uv", new T.BufferAttribute(this.uv.slice(0, 8 * n), 2, true))
    g.setAttribute("normal", new T.BufferAttribute(this.normals.slice(0, 12 * n), 3, true))
    g.setAttribute("color", new T.BufferAttribute(this.colors.slice(0, 16 * n), 4, true))
    g.setIndex(new T.BufferAttribute(this.indices.slice(0, 6 * n), 1))
    const mesh = new JavaMesh(g, this.material)
    mesh.position.set(origin[0] + 16, origin[1] + 16, origin[2] + 16)
    mesh.scale.setScalar(1 / 1024)
    mesh.castShadow = !this.material.transparent
    mesh.receiveShadow = true
    mesh.userData.owners = this.owners.slice(0, n)
    root.add(mesh)
    this.count = 0
  }
}

export class JavaMesher {
  private models: JavaModels
  private planes: Float32Array
  private map: T.DataTexture
  private cache: Face[][] = []
  private batches: Batch[] = []
  private solid: Uint8Array
  constructor(models: JavaModels) {
    this.models = models
    const { refs, headers, fast } = models
    this.planes = new Float32Array(refs.buffer, refs.byteOffset, refs.length)
    this.map = texture(models)
    this.solid = new Uint8Array(headers.length / 4)
    for (let i = 0; i < headers.length; i += 4) {
      if (headers[i] === 1 && !(fast[4 * headers[i + 1] + 7] & blend)) this.solid[i / 4] = 1
    }
  }
  mesh(cells: Int32Array, at: Lookup, origin: Point) {
    const root = new T.Group()
    const { headers } = this.models
    const ao = [1, 1, 1, 1]
    for (let i = 0; i < cells.length; i += 5) {
      const x = cells[i],
        y = cells[i + 1],
        z = cells[i + 2],
        id = cells[i + 3]
      if (!headers[4 * id]) continue
      const group = headers[id * 4 + 3]
      const list = (this.cache[id] ??= faces(this.models, this.planes, id, this.map.image.height))
      for (const face of list) {
        const shadeFace = !!this.solid[id] && !(face.style & unlit)
        if (face.cull >= 0) {
          const normal = normals[face.cull]
          const other = at(x + normal[0], y + normal[1], z + normal[2])
          if (this.solid[other] || (group && group === headers[other * 4 + 3])) continue
          if (shadeFace) occlusion(at, this.solid, x + normal[0], y + normal[1], z + normal[2], face.cull, ao)
        }
        const batch = (this.batches[face.style] ??= new Batch(this.map, face.style))
        batch.push(face, x - origin[0] - 16, y - origin[1] - 16, z - origin[2] - 16, i, shadeFace ? ao : undefined)
        if (batch.count === capacity) batch.flush(root, origin)
      }
    }
    for (const batch of this.batches) batch?.flush(root, origin)
    return root
  }
  dispose() {
    this.map.dispose()
    for (const batch of this.batches) batch?.material.dispose()
    this.cache = []
    this.batches = []
  }
}
