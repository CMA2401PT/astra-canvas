import { ShapeUtils, Vector2, Vector3 } from "three"
import { MeshBVH } from "three-mesh-bvh"
import { positive } from "./math.ts"
import { defineBuilding, type Building } from "../scene/building.ts"
import { indexedSolid } from "./solid-mesh.ts"
import type { Fills, Leaf, Material, Palette, Point, Sampling, Transform } from "../scene/types.ts"

export interface ObjOptions {
  name?: string
  namespace?: string
  /** OBJ 与 MTL 以文本传入。解析器不访问文件系统或网络。 */
  mtl?: string
  /** 强制使用统一的内置材质或填充。 */
  fill?: string
  /** 按原始 usemtl 名称替换为内置材质名或局部自定义材质。 */
  materials?: Record<string, string | Material>
  solid?: boolean
  thickness?: number
  sampling?: Sampling
  /** 建筑的 scale 参数默认值。在局部变换之前应用。 */
  scale?: number
  transform?: Transform
}
type Triangle = [number, number, number]
type Face = Extract<Leaf, { kind: "face" }>
type Surface = { id: string; name: string; material: string; triangles: Triangle[] }

function* records(text: string, kind: string) {
  const lines = text.split(/\r\n?|\n/)
  for (let i = 0; i < lines.length; i++) {
    const location = kind + " 第 " + (i + 1) + " 行"
    let line = lines[i].split("#", 1)[0].trim()
    while (line.endsWith("\\") && i + 1 < lines.length)
      line = line.slice(0, -1) + " " + lines[++i].split("#", 1)[0].trim()
    if (!line) continue
    const [key, ...fields] = line.split(/\s+/)
    yield { key, fields, location }
  }
}

function numeric(raw: string, location: string) {
  if (raw === undefined || !Number.isFinite(Number(raw))) throw Error(location + " 的数值无效")
  return Number(raw)
}

function parseMaterials(text: string) {
  const materials = new Map<string, Material>()
  let material: Material | undefined
  for (const { key, fields, location } of records(text, "MTL")) {
    if (key === "newmtl") {
      const name = fields.join(" ")
      if (!name) throw Error(location + " 缺少材质名称")
      material = { name, color: "#bec6cf" }
      materials.set(name, material)
    } else if (material) {
      const unit = (value: string) => Math.min(1, Math.max(0, numeric(value, location)))
      if (key === "Kd") {
        if (fields.length < 3) throw Error(location + " 的 Kd 需要 RGB 三个分量")
        material.color =
          "#" +
          fields
            .slice(0, 3)
            .map((v) =>
              Math.round(unit(v) * 255)
                .toString(16)
                .padStart(2, "0"),
            )
            .join("")
      } else if (key === "d" || key === "Tr") {
        const opacity = unit(fields[fields[0] === "-halo" ? 1 : 0])
        material.opacity = key === "d" ? opacity : 1 - opacity
      }
    }
  }
  return materials
}

// 用主法向选投影面，凹多边形由耳切法剖分，再恢复 OBJ 自身的绕序。
function triangulate(ids: number[], vertices: Point[], location: string): Triangle[] {
  if (ids.length > 3 && ids.at(-1) === ids[0]) ids.pop()
  if (ids.length < 3) throw Error(location + " 的面至少需要三个顶点")
  const normal = new Vector3()
  for (let i = 0; i < ids.length; i++) {
    const a = vertices[ids[i]],
      b = vertices[ids[(i + 1) % ids.length]]
    normal.x += (a[1] - b[1]) * (a[2] + b[2])
    normal.y += (a[2] - b[2]) * (a[0] + b[0])
    normal.z += (a[0] - b[0]) * (a[1] + b[1])
  }
  if (!normal.lengthSq()) throw Error(location + " 的面退化或自交")
  if (ids.length === 3) return [[ids[0], ids[1], ids[2]]]
  const components = normal.toArray().map(Math.abs)
  const major = components.indexOf(Math.max(...components))
  const polygon = ids.map((i) => new Vector2(vertices[i][(major + 1) % 3], vertices[i][(major + 2) % 3]))
  const reverse = ShapeUtils.area(polygon) < 0
  const faces = ShapeUtils.triangulateShape(polygon, [])
  if (!faces.length) throw Error(location + " 无法剖分该面，请检查轮廓是否自交")
  return faces.map(([a, b, c]) => (reverse ? [ids[a], ids[c], ids[b]] : [ids[a], ids[b], ids[c]]))
}

function parseMesh(text: string) {
  const vertices: Point[] = [],
    refs: number[] = []
  const unique = new Map<string, number>()
  const surfaces = new Map<string, Surface>()
  let object = "",
    group = "",
    material = "",
    firstName = ""
  for (const { key, fields, location } of records(text, "OBJ")) {
    if (key === "o") {
      object = fields.join(" ")
      group = ""
      firstName ||= object
    } else if (key === "g") group = fields.join(" ")
    else if (key === "usemtl") material = fields.join(" ")
    else if (key === "v") {
      const xyz: Point = [numeric(fields[0], location), numeric(fields[1], location), numeric(fields[2], location)]
      // UV、法线接缝可能复制顶点。相同位置必须共享索引，实心检查才能识别相邻面。
      const hash = xyz.join(",")
      if (!unique.has(hash)) unique.set(hash, vertices.push(xyz) - 1)
      refs.push(unique.get(hash)!)
    } else if (key === "f") {
      const ids = fields.map((token) => {
        const raw = token.split("/", 1)[0]
        const index = Number(raw)
        const vertex = refs[index < 0 ? refs.length + index : index - 1]
        if (!/^[+-]?\d+$/.test(raw) || vertex === undefined || index === 0)
          throw Error(location + " 的顶点索引无效 " + token)
        return vertex
      })
      const id = "face:" + [object, group, material].map(encodeURIComponent).join(":")
      let surface = surfaces.get(id)
      if (!surface) {
        const name = [object, group, material].filter(Boolean).join(" · ") || "网面"
        surface = { id, name, material, triangles: [] }
        surfaces.set(id, surface)
      }
      for (const face of triangulate(ids, vertices, location)) surface.triangles.push(face)
    }
  }
  if (!surfaces.size) throw Error("OBJ 未找到 f 多边形面")
  return { vertices, surfaces: [...surfaces.values()], firstName }
}

function compact(vertices: Point[], faces: Triangle[]) {
  const points: Point[] = [],
    indices = new Map<number, number>()
  const use = (i: number) => {
    if (!indices.has(i)) indices.set(i, points.push(vertices[i]) - 1)
    return indices.get(i)!
  }
  const triangles = faces.map(([a, b, c]): Triangle => [use(a), use(b), use(c)])
  return { points, triangles }
}

// 检查完整闭壳，再沿共边传播绕序。整体有向体积决定法向是否朝外。
function orient(points: Point[], triangles: Triangle[]) {
  const edges = new Map<string, { face: number; forward: boolean; paired: boolean }>()
  const neighbours = triangles.map((): [number, number][] => [])
  triangles.forEach((face, index) => {
    for (let i = 0; i < 3; i++) {
      const a = face[i],
        b = face[(i + 1) % 3],
        forward = a < b
      const key = forward ? a + "," + b : b + "," + a
      const other = edges.get(key)
      if (!other) edges.set(key, { face: index, forward, paired: false })
      else {
        if (other.paired) throw Error("OBJ 实心网格有超过两个面共享一条边")
        other.paired = true
        const direction = forward === other.forward ? -1 : 1
        neighbours[index].push([other.face, direction])
        neighbours[other.face].push([index, direction])
      }
    }
  })
  for (const edge of edges.values())
    if (!edge.paired) throw Error("OBJ 实心要求封闭网格，发现开放边。可改用表面模式")
  const signs = new Int8Array(triangles.length),
    queue = [0]
  signs[0] = 1
  for (const i of queue)
    for (const [j, k] of neighbours[i]) {
      const sign = signs[i] * k
      if (signs[j] && signs[j] !== sign) throw Error("OBJ 实心网格的相邻面方向冲突")
      if (!signs[j]) {
        signs[j] = sign
        queue.push(j)
      }
    }
  if (queue.length !== triangles.length) throw Error("OBJ 实心模式需要一个连通的封闭单体，请拆开后分别导入")
  const ref = new Vector3(...points[0]),
    u = new Vector3(),
    v = new Vector3(),
    w = new Vector3()
  let volume = 0
  triangles.forEach(([a, b, c], i) => {
    volume +=
      signs[i] *
      u
        .set(...points[a])
        .sub(ref)
        .dot(
          v
            .set(...points[b])
            .sub(ref)
            .cross(w.set(...points[c]).sub(ref)),
        )
  })
  if (!volume) throw Error("OBJ 实心网格体积为零")
  triangles.forEach(([a, b, c], i) => {
    if (signs[i] * volume < 0) triangles[i] = [a, c, b]
  })
}

/** 从 Wavefront OBJ 文本创建可独立打开、缩放和嵌套的建筑定义。 */
export function importOBJ(text: string, options: ObjOptions = {}): Building {
  const { vertices, surfaces, firstName } = parseMesh(text)
  const name = options.name || firstName || "OBJ 模型"
  const palette: Palette = {},
    fills: Fills = {}
  const mtl = parseMaterials(options.mtl ?? "")
  const { solid = false, thickness = 0, transform, sampling } = options
  if (!Number.isFinite(thickness) || thickness < 0 || (solid && thickness))
    throw Error("OBJ 厚度必须为非负数且仅支持表面模式")
  function materialFor(key: string) {
    if (options.fill) return options.fill
    const override = Object.hasOwn(options.materials ?? {}, key) ? options.materials![key] : undefined
    if (typeof override === "string") return override
    if (!key && !override) return "marble"
    const id = "mtl-" + encodeURIComponent(key)
    palette[id] = override ?? mtl.get(key) ?? { name: key, color: "#bec6cf" }
    return id
  }
  const parts: Face[] = []
  if (!solid) {
    for (const surface of surfaces)
      parts.push({
        kind: "face",
        id: surface.id,
        name: surface.name,
        fill: materialFor(surface.material),
        ...compact(vertices, surface.triangles),
        thickness,
        sampling,
      })
  } else {
    const colors = surfaces.flatMap((s) => {
      const key = materialFor(s.material)
      return s.triangles.map(() => key)
    })
    const mesh = compact(
      vertices,
      surfaces.flatMap((s) => s.triangles),
    )
    orient(mesh.points, mesh.triangles)
    let fill = colors[0]
    if (colors.some((c) => c !== fill)) {
      // 保持一个闭壳，不能把不同材质拆成互相独立的开放薄片。
      // indirect 保留原三角形编号，颜色表按这个顺序存储。
      const cache = new WeakMap<Leaf, MeshBVH>()
      const center = new Vector3(),
        nearest = { point: new Vector3(), distance: 0, faceIndex: 0 }
      fills.coating = {
        name: "最近表面材质",
        preview: fill,
        apply({ part, local }) {
          if (part.kind !== "face") return
          let tree = cache.get(part)
          if (!tree) {
            tree = new MeshBVH(indexedSolid(part), { indirect: true })
            cache.set(part, tree)
          }
          const hit = tree.closestPointToPoint(center.set(...local), nearest)
          return hit ? colors[hit.faceIndex] : colors[0]
        },
      }
      fill = "coating"
    }
    parts.push({ kind: "face", id: "solid", name, solid: true, ...mesh, fill, sampling })
  }
  return defineBuilding({
    name,
    namespace: options.namespace ?? name.replaceAll("::", "-"),
    palette,
    fills,
    params: { scale: positive(options.scale ?? 1, "OBJ 缩放") },
    normalize: ({ scale }) => ({ scale: positive(scale, "OBJ 缩放") }),
    build({ params }) {
      const scale = positive(params.scale, "OBJ 缩放")
      const multiplier = transform?.scale ?? 1
      const factor: number | Point =
        typeof multiplier === "number"
          ? multiplier * scale
          : [multiplier[0] * scale, multiplier[1] * scale, multiplier[2] * scale]
      return [{ id: "mesh", name, kind: "group", transform: { ...transform, scale: factor }, children: parts }]
    },
  })
}
