import { BufferGeometry, Float32BufferAttribute } from "three"
import { point } from "./math.ts"
import type { Shape } from "../scene/types.ts"

type Face = Extract<Shape, { kind: "face" }>

/** CSG 和采样都从同一份显式三角形索引构造几何体。 */
export function indexedSolid(p: Face) {
  if (!p.solid || !p.triangles?.length || p.thickness)
    throw Error("封闭体需要完整的三角形索引，不能再指定面的厚度")
  const geometry = new BufferGeometry()
  const xyz = p.points.flatMap((v) => point(v, "网格顶点"))
  const indices = p.triangles.flat()
  for (const i of indices)
    if (!Number.isSafeInteger(i) || i < 0 || i >= p.points.length) throw Error("三角形顶点编号无效")
  geometry.setAttribute("position", new Float32BufferAttribute(xyz, 3))
  geometry.setIndex(indices)
  return geometry
}
