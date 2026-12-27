import { CatmullRomCurve3, Vector3 } from "three"
import type { Point, Shape } from "../scene/types.ts"

/** 建模、体素相交、距离查询与附着笔触共用同一份曲线细分，源码仍保留原控制点。 */
export function pathPoints(line: Extract<Shape, { kind: "line" }>): Point[] {
  if (!line.smooth || line.points.length < 3) return line.points
  const curve = new CatmullRomCurve3(
    line.points.map((v) => new Vector3(...v)),
    false,
    "centripetal",
  )
  return curve.getPoints((line.points.length - 1) * 12).map((v) => v.toArray())
}

/** 返回面的显式三角形索引，未指定时按首顶点扇形剖分。 */
export function faceTriangles(face: Extract<Shape, { kind: "face" }>): [number, number, number][] {
  return face.triangles ?? face.points.slice(2).map((_, i) => [0, i + 1, i + 2])
}
