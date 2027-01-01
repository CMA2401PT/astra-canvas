import { Vector3 } from "three"
import { MeshBVH } from "three-mesh-bvh"
import { positive } from "../geometry/math.ts"
import { compactObjMesh, orientObjMesh, parseMaterials, parseObjMesh } from "../geometry/obj.ts"
import { indexedSolid } from "../geometry/solid-mesh.ts"
import { defineBuilding, type Building } from "./building.ts"
import type { Fills, Leaf, Material, Palette, Point, Sampling, Transform } from "./types.ts"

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

type Face = Extract<Leaf, { kind: "face" }>

/** 从 Wavefront OBJ 文本创建可独立打开、缩放和嵌套的建筑定义。 */
export function importOBJ(text: string, options: ObjOptions = {}): Building {
  const { vertices, surfaces, firstName } = parseObjMesh(text)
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
        ...compactObjMesh(vertices, surface.triangles),
        thickness,
        sampling,
      })
  } else {
    const colors = surfaces.flatMap((s) => {
      const key = materialFor(s.material)
      return s.triangles.map(() => key)
    })
    const mesh = compactObjMesh(
      vertices,
      surfaces.flatMap((s) => s.triangles),
    )
    orientObjMesh(mesh.points, mesh.triangles)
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
