import {
  BoxGeometry,
  CylinderGeometry,
  Matrix4,
  SphereGeometry,
  TorusGeometry,
  Vector3,
  type BufferGeometry,
} from "three"
import {
  ADDITION,
  Brush,
  Evaluator,
  INTERSECTION,
  SUBTRACTION,
  type CSGOperation,
} from "three-bvh-csg/src/index.js"
import { compose, IDENTITY, point, positive } from "./math.ts"
import { indexedSolid } from "./solid-mesh.ts"
import type { MeshForm } from "./forms.ts"
import type { Shape, Transform } from "../scene/types.ts"

type Operand = Exclude<Shape, { kind: "line" }> & { transform?: Transform }

function body(s: Operand): BufferGeometry {
  if (s.kind === "face") return indexedSolid(s)
  const center = point(s.center, "中心")
  switch (s.kind) {
    case "box":
      for (const a of point(s.size, "尺寸")) positive(a, "尺寸")
      return new BoxGeometry(...s.size).translate(...center)
    case "ellipsoid":
      for (const a of point(s.radii, "椭球半径")) positive(a, "椭球半径")
      return new SphereGeometry(1, 40, 24).scale(...s.radii).translate(...center)
    case "point":
      return new SphereGeometry(positive(s.radius ?? 0, "球半径"), 40, 24).translate(...center)
    case "cylinder": {
      const top = s.topRadius ?? s.radius
      if (top < 0 || s.radius < 0 || !Number.isFinite(top + s.radius) || !(top + s.radius > 0))
        throw Error("圆台半径无效")
      return new CylinderGeometry(top, s.radius, positive(s.height, "圆台高度"), 64).translate(...center)
    }
    case "ring":
      if (!(s.radius > s.tube)) throw Error("圆环半径需要大于管半径")
      return new TorusGeometry(s.radius, positive(s.tube, "管半径"), 16, 96)
        .rotateX(Math.PI / 2)
        .translate(...center)
    default:
      throw Error("布尔运算只接受封闭实体")
  }
}

function brush(s: Operand) {
  const geo = body(s)
  const {
    basis: [a, b, c],
    origin: [x, y, z],
  } = compose(IDENTITY, s.transform ?? {})
  const matrix = new Matrix4().set(...a, x, ...b, y, ...c, z, 0, 0, 0, 1)
  geo.applyMatrix4(matrix)
  // 镜像后的网格需要反转三角形绕序，保持朝外法向。
  const index = geo.getIndex()!
  if (matrix.determinant() < 0)
    for (let i = 0; i < index.count; i += 3) {
      const tmp = index.getX(i)
      index.setX(i, index.getX(i + 1))
      index.setX(i + 1, tmp)
    }
  return new Brush(geo)
}

function combine(op: CSGOperation, left: Operand, tools: Operand[]): MeshForm {
  const evaluator = new Evaluator()
  evaluator.attributes = ["position"]
  evaluator.useGroups = false
  let result = brush(left)
  for (const tool of tools) {
    const other = brush(tool)
    result = evaluator.evaluate(result, other, op)
    if (!result.geometry.index?.count) throw Error("布尔运算结果为空，请检查相对位置与尺寸")
  }
  const geo = result.geometry,
    index = geo.index!,
    xyz = geo.getAttribute("position")
  const form: MeshForm = { kind: "face", points: [], triangles: [], solid: true }
  const ids = new Map<string, number>()
  function vertex(i: number) {
    const v = new Vector3().fromBufferAttribute(xyz, index.getX(i)).toArray()
    const key = v.join(",")
    if (!ids.has(key)) ids.set(key, form.points.push(v) - 1)
    return ids.get(key)!
  }
  for (let i = 0; i < index.count; i += 3) {
    const a = vertex(i),
      b = vertex(i + 1),
      c = vertex(i + 2)
    if (a !== b && b !== c && c !== a) form.triangles.push([a, b, c])
  }
  if (!form.triangles.length) throw Error("布尔运算结果为空，请检查相对位置与尺寸")
  return form
}

export const union = (left: Operand, right: Operand, ...rest: Operand[]) =>
  combine(ADDITION, left, [right, ...rest])
export const difference = (left: Operand, right: Operand, ...rest: Operand[]) =>
  combine(SUBTRACTION, left, [right, ...rest])
export const intersection = (left: Operand, right: Operand, ...rest: Operand[]) =>
  combine(INTERSECTION, left, [right, ...rest])
