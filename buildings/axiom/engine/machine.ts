// 每个截面用两条面内轴和一条轴向坐标描述。相邻截面之间只铺可见的表皮，
// 同样一套截面既能生成铸件的外轮廓、倒角，也能作为钻孔的内壁。
import type { Leaf, Node, Point } from "astra-canvas"
import { ShapeUtils, Vector2 } from "three"

export type UV = readonly [number, number]
export type Frame = (u: number, v: number, t: number) => Point
export const tau = 2 * Math.PI
export const xAxis: Frame = (y, z, x) => [x, y, z]
export const yAxis: Frame = (x, z, y) => [x, y, z]
export const zAxis: Frame = (x, y, z) => [x, y, z]

export const move =
  (f: Frame, du: number, dv: number, dt = 0): Frame =>
  (u, v, t) =>
    f(u + du, v + dv, t + dt)

export function path(id: string, fill: string, points: Point[], radius = 0): Leaf {
  return { id, kind: "line", fill, radius, points }
}
export function circle(r: number, cx = 0, cy = 0, steps = 40, a0 = 0, ry = r): UV[] {
  return Array.from({ length: steps }, (_, i) => {
    const a = a0 + (i * tau) / steps
    return [cx + r * Math.cos(a), cy + ry * Math.sin(a)]
  })
}
export function rounded(w: number, h: number, r: number, cx = 0, cy = 0, steps = 5): UV[] {
  return Array.from({ length: 4 }, (_, i) => {
    const x = cx + (i === 0 || i === 3 ? 1 : -1) * (w / 2 - r)
    const y = cy + (i < 2 ? 1 : -1) * (h / 2 - r)
    return Array.from({ length: steps + 1 }, (_, j): UV => {
      const a = ((i + j / steps) * tau) / 4
      return [x + Math.cos(a) * r, y + Math.sin(a) * r]
    })
  }).flat()
}
export function points(f: Frame, loop: UV[], t = 0): Point[] {
  return loop.map(([u, v]) => f(u, v, t))
}

export function trace(id: string, fill: string, f: Frame, loop: UV[], t: number, radius = 0): Leaf {
  const contour = points(f, loop, t)
  return path(id, fill, [...contour, contour[0]], radius)
}

// 底板与孔使用同一条边界。实际减掉孔口，不用深色方块堵住通道。
export function plate(id: string, fill: string, f: Frame, t: number, rim: UV[], holes: UV[][] = []): Leaf {
  const vector = (loop: UV[]) => loop.map(([u, v]) => new Vector2(u, v))
  const triangles = ShapeUtils.triangulateShape(vector(rim), holes.map(vector)) as [number, number, number][]
  return { kind: "face", id, fill, points: points(f, [rim, ...holes].flat(), t), triangles }
}

export function skin(id: string, fill: string, rows: Point[][], closed = true): Leaf {
  const triangles: [number, number, number][] = []
  const n = rows[0].length
  for (let j = 1; j < rows.length; j++) {
    if (rows[j].length !== n) throw Error(id + " 截面取样不一致")
    for (let i = 0; i < n - (closed ? 0 : 1); i++) {
      const a = (j - 1) * n + i,
        b = (j - 1) * n + ((i + 1) % n)
      triangles.push([a, b, a + n], [b, b + n, a + n])
    }
  }
  return { kind: "face", id, fill, points: rows.flat(), triangles }
}

export function wall(id: string, fill: string, f: Frame, loop: UV[], start: number, end: number): Leaf {
  return skin(id, fill, [points(f, loop, start), points(f, loop, end)])
}

export function lathe(id: string, fill: string, f: Frame, profile: UV[], n = 36, offset = 0): Leaf {
  return skin(
    id,
    fill,
    profile.map(([r, t]) => points(f, circle(r, 0, 0, n, offset), t)),
  )
}

export function disk(id: string, fill: string, f: Frame, r: number, t: number, n = 36): Leaf {
  return plate(id, fill, f, t, circle(r, 0, 0, n))
}

export function shell(
  id: string,
  front: string,
  edge: string,
  f: Frame,
  outline: UV[],
  a: number,
  b: number,
  holes: UV[][] = [],
  recess = "soot",
): Node[] {
  return [
    wall(id + "-rim", edge, f, outline, a, b),
    plate(id + "-back", edge, f, a, outline, holes),
    plate(id + "-front", front, f, b, outline, holes),
    ...holes.map((hole, i) => wall(id + "-bore-" + i, recess, f, hole, a, b)),
  ]
}

// 内六角孔、倒角和座圈共轴。沿局部 t 的正向突出。
export function socket(id: string, f: Frame, t: number, r: number, h: number, light = true): Node[] {
  const end = t + h
  const top = light ? "silver" : "honed"
  const hex = circle(0.45 * r, 0, 0, 6, tau / 12)
  return [
    lathe(
      id + "-foot",
      "carbon",
      f,
      [
        [r * 1.28, t],
        [r * 1.28, t + 1.6],
        [r, t + 1.6],
      ],
      16,
    ),
    lathe(
      id + "-side",
      light ? "pewter" : "graphite",
      f,
      [
        [r, t + 1.2],
        [r, end - 1.2],
      ],
      16,
    ),
    lathe(
      id + "-lip",
      light ? "flash" : "silver",
      f,
      [
        [r, end - 1.2],
        [r - 0.9, end],
      ],
      16,
    ),
    plate(id + "-socket", top, f, end, circle(r - 0.9, 0, 0, 16), [hex]),
    wall(id + "-allen", "soot", f, hex, end - Math.min(4, h * 0.5), end),
    plate(id + "-recess", "ink", f, end - Math.min(4, h * 0.5), hex),
  ]
}

export function helix(
  id: string,
  fill: string,
  f: Frame,
  r: number,
  start: number,
  end: number,
  turns: number,
  radius = 0,
  steps = 16,
): Leaf {
  const count = Math.ceil(steps * turns)
  return path(
    id,
    fill,
    Array.from({ length: count + 1 }, (_, i) => {
      const s = i / count,
        a = tau * turns * s
      return f(r * Math.cos(a), r * Math.sin(a), start + (end - start) * s)
    }),
    radius,
  )
}

// 同一建筑下的局部 ID 必须唯一，以组名为前缀，独立子建筑保留自己的 ID。
// 旋转的缸组采用指定厚度的薄壁，防止斜面在相交取样时多叠一层。
export function grouped(nodes: Node[], gauge = 0, prefix = ""): Node[] {
  return nodes.map((node) => {
    const id = prefix + node.id
    if (node.kind === "group") return { ...node, id, children: grouped(node.children, gauge, id + "-") }
    if (gauge && node.kind === "face") return { ...node, id, thickness: gauge }
    return { ...node, id }
  })
}
