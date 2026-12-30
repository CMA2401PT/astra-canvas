import { loft, regular, type Leaf, type Point } from "astra-canvas"

// 默认沿 X 轴放样。每截依次为轴向位置、下沿、上沿、半宽、中心偏移。
export type Contour = [number, number, number, number, number?]

export function profile(id: string, fill: string, rows: Contour[], axis: "x" | "y" | "z" = "x"): Leaf {
  const mesh = loft(
    rows.map(([y, lo, hi, width, offset = 0]) => ({
      y,
      profile: regular(20, 1).map(([a, b]) => [(a * (hi - lo)) / 2, b * width] as const),
      offset: [(lo + hi) / 2, axis === "x" ? -offset : offset] as const,
    })),
    { smooth: true, steps: 3 },
  )
  if (axis === "x") mesh.points = mesh.points.map(([h, x, z]) => [x, h, -z])
  if (axis === "z") mesh.points = mesh.points.map(([h, z, x]) => [x, h, z])
  return { id, fill, ...mesh }
}

export type Knot = readonly [number, number, number, number]
export type Section = { p: Point; r: number; tangent: Point; along: number }

export const add = (a: Point, b: Point, k = 1): Point => [a[0] + k * b[0], a[1] + k * b[1], a[2] + k * b[2]]
export const diff = (a: Point, b: Point) => add(a, b, -1)
export const unit = (a: Point): Point => {
  const size = Math.hypot(...a)
  return [a[0] / size, a[1] / size, a[2] / size]
}
export const normal = ([x, y]: Point) => unit([y, -x, 0])
export const cross = ([x, y, z]: Point, [a, b, c]: Point): Point => [y * c - z * b, z * a - x * c, x * b - y * a]
export const dot = (a: Point, b: Point) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]

// 样条同时控制中心线和半径。以累计弧长放置羊角的节纹。
export function route(knots: Knot[], step = 1.25): Section[] {
  const sections: Section[] = []
  let along = 0
  for (let i = 1; i < knots.length; i++) {
    const p = knots[Math.max(0, i - 2)],
      a = knots[i - 1],
      b = knots[i],
      q = knots[Math.min(knots.length - 1, i + 1)]
    const count = Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / step)
    for (let j = i === 1 ? 0 : 1; j <= count; j++) {
      const t = j / count
      const f = (k: number) =>
        a[k] + (b[k] - a[k]) * t * t * (3 - 2 * t) + 0.5 * t * (1 - t) * ((1 - t) * (b[k] - p[k]) - t * (q[k] - a[k]))
      const v: Point = [f(0), f(1), f(2)]
      if (sections.length) along += Math.hypot(...diff(v, sections.at(-1)!.p))
      sections.push({ p: v, r: f(3), tangent: [0, 0, 0], along })
    }
  }
  sections.forEach((s, i) => {
    s.tangent = unit(diff(sections[i + 1]?.p ?? s.p, sections[i - 1]?.p ?? s.p))
  })
  return sections
}

// 截面沿曲线转动，宽轴落在正视面内。短轴随路径移入画面深处。
export function tube(id: string, fill: string, sections: Section[], depth = 1, sides = 12): Leaf {
  const mesh = loft(sections.map(({ r }, y) => ({ y, profile: regular(sides, r) })))
  const frames = sections.map(({ tangent }) => {
    const u = normal(tangent)
    return { u, v: cross(u, tangent) }
  })
  mesh.points = mesh.points.map(([a, i, b]) => {
    const { u, v } = frames[i]
    return add(add(sections[i].p, u, a), v, b * depth)
  })
  return { ...mesh, id, fill }
}
