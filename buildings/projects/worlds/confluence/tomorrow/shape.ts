import type { Camera, Node, Point } from "astra-canvas"

export const tau = Math.PI * 2
export const deg = Math.PI / 180
export const steps = (n: number, at: (t: number) => Point) => Array.from({ length: n + 1 }, (_, i) => at(i / n))
export const shift = ([x, y, z]: Point, a = 0, b = 0, c = 0): Point => [x + a, y + b, z + c]
export const center = (p: Point) => shift(p, 0.5, 0.5, 0.5)
export const radial = ([x, y, z]: Point, radius: number, angle: number): Point => [
  x + radius * Math.sin(angle),
  y,
  z + radius * Math.cos(angle),
]
export const blend = (a: number, b: number, t: number) => a + (b - a) * t
export const clamp = (n: number, a = 0, b = 1) => Math.max(a, Math.min(b, n))
export const smooth = (t: number) => t * t * (3 - 2 * t)
export const eye = (
  id: string,
  name: string,
  eye: Point,
  target: Point,
  fov = 46,
  rect: Camera["rect"] = [0, 0, 1, 1],
): Camera => ({ id, name, eye, target, fov, rect, avoidPanels: rect[0] === 0 && rect[1] === 0 })

// 子件单开时左边看外轮廓，右边看分层或内饰。
export function gallery(main: Camera, ...details: Camera[]): Camera[] {
  const split = details.length === 1 ? 0.56 : 0.625
  return [
    { ...main, rect: [0, 0, split, 1] },
    ...details.map((view, i): Camera => ({
      ...view,
      rect: [split, i / details.length, 1 - split, 1 / details.length],
      avoidPanels: false,
    })),
  ]
}

// 叠层截面与竖向肋条共享同一组控制点，端点处不用外推。
export function profile(keys: number[]) {
  return (t: number) => {
    const n = keys.length - 1,
      q = clamp(t) * n,
      j = Math.min(n - 1, Math.floor(q)),
      u = q - j
    const a = keys[j],
      b = keys[j + 1],
      du = j ? (b - keys[j - 1]) * 0.5 : b - a
    const dv = j + 1 < n ? (keys[j + 2] - a) * 0.5 : b - a
    return blend(a, b, smooth(u)) + u * (1 - u) * ((1 - u) * du - u * dv)
  }
}

type Params = Record<string, number>
type Surface = (u: number, v: number) => Point

// 整数坐标标记格子，曲线和曲面共用格心。局部组的 ID 也要在所属建筑内唯一。
export class Frame {
  parts: Node[] = []
  prefix: string
  constructor(prefix = "") {
    this.prefix = prefix
  }

  add(node: Node) {
    this.parts.push({ ...node, id: this.prefix + node.id })
  }
  group(id: string, name: string, at: Point = [0, 0, 0], rotate = 0) {
    const g = new Frame(this.prefix + id + "-")
    const c = Math.cos(rotate * deg),
      s = Math.sin(rotate * deg)
    this.add({
      id,
      kind: "group",
      name,
      children: g.parts,
      transform: { translate: shift(at, (1 - c - s) / 2, 0, (1 - c + s) / 2), rotate },
    })
    return g
  }
  box(id: string, fill: string, [x, y, z]: Point, [a, b, c]: Point = [x, y, z], params?: Params) {
    this.add({
      id,
      kind: "box",
      fill,
      params,
      center: center([(x + a) / 2, (y + b) / 2, (z + c) / 2]),
      size: [Math.abs(a - x) + 1, Math.abs(b - y) + 1, Math.abs(c - z) + 1],
    })
  }
  disc(
    id: string,
    fill: string,
    [x, y, z]: Point,
    radius: number,
    height = 1,
    topRadius = radius,
    params?: Params,
  ) {
    this.add({
      id,
      kind: "cylinder",
      fill,
      center: [x + 0.5, y + height / 2, z + 0.5],
      radius,
      height,
      topRadius,
      params,
    })
  }
  bulb(id: string, fill: string, p: Point, radii: Point, params?: Params) {
    this.add({ id, kind: "ellipsoid", fill, center: center(p), radii, params })
  }
  line(id: string, fill: string, points: Point[], radius = 0, params?: Params) {
    this.add({ id, kind: "line", fill, points: points.map(center), radius, params })
  }
  arc(id: string, fill: string, at: Point, r: number, from = 0, to = tau, tube = 0) {
    const count = Math.max(5, Math.ceil(Math.abs(to - from) * Math.sqrt(r * 1.5)))
    this.line(
      id,
      fill,
      steps(count, (t) => radial(at, r, blend(from, to, t))),
      tube,
    )
  }
  skin(id: string, fill: string, m: number, n: number, s: Surface, params?: Params) {
    const points: Point[] = [],
      triangles: [number, number, number][] = []
    for (let i = 0; i <= m; i++) {
      for (let j = 0; j <= n; j++) {
        const k = points.length
        points.push(center(s(i / m, j / n)))
        if (i * j) triangles.push([k - n - 2, k - n - 1, k], [k, k - 1, k - n - 2])
      }
    }
    this.add({ id, kind: "face", points, triangles, fill, params })
  }
}
