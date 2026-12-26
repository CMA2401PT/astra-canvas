import { CatmullRomCurve3, Vector3 } from "three"
import type { Point, Shape } from "../scene/types.ts"

// Use the same subdivisions for modeling, voxel intersection, distance and attached edits.
// Keep the original control points in scene.ts and in the properties panel.
export function pathPoints(line: Extract<Shape, { kind: "line" }>): Point[] {
  if (!line.smooth || line.points.length < 3) return line.points
  const curve = new CatmullRomCurve3(
    line.points.map((v) => new Vector3(...v)),
    false,
    "centripetal",
  )
  return curve.getPoints((line.points.length - 1) * 12).map((v) => v.toArray())
}
