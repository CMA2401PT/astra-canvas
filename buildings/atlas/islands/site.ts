import type { BuildContext, Node, Point } from "astra-canvas"
import { paint, roadCheck, tau } from "../plan.ts"
import { type Route, type XZ } from "../roads.ts"
import { regionAt } from "../terrain/coast.ts"
import tree from "./forest/scene.ts"

export const radial = (a: number, y: number, r: number): Point => [r * Math.sin(a), y, r * Math.cos(a)]
export const loop = (x: number, z: number, r: number, width: number, depth = r): Route => ({
  width,
  points: Array.from({ length: 49 }, (_, i) => [
    x + Math.sin((tau * i) / 48) * r,
    z + Math.cos((tau * i) / 48) * depth,
  ]),
})
export const offset = ([x, z]: XZ, u: number, v: number, y = 0): Point => [u - x, y, v - z]
export function paths(origin: XZ, routes: Route[], fill: string) {
  return routes.map(({ points, width }, i) =>
    paint(
      "path" + i,
      {
        width,
        points: points.map(([x, z]) => [x - origin[0], z - origin[1]]),
      },
      0,
      fill,
    ),
  )
}

// 使用同一份道路与岸线做退让。格点 ID、分支种子与数组下标无关。
export function groves(
  ctx: BuildContext,
  origin: XZ,
  region: number,
  bounds: [number, number, number, number],
  routes: Route[],
  reserved: (x: number, z: number) => boolean,
  density: number,
  blossom: number,
) {
  const [x0, z0, x1, z1] = bounds
  const nearPath = roadCheck(routes),
    plants: Node[] = []
  for (let v = z0; v < z1; v += 7)
    for (let u = x0; u < x1; u += 7) {
      const id = "tree-" + u + "-" + v
      if (ctx.random(id) > density) continue
      const x = u + Math.floor(ctx.random(id + "-x") * 5) + 0.5,
        z = v + Math.floor(ctx.random(id + "-z") * 5) + 0.5
      if (regionAt(x, z) !== region || nearPath(x, z, 2.8) || reserved(x, z)) continue
      if (
        [
          [-2, 0],
          [2, 0],
          [0, -2],
          [0, 2],
        ].some(([a, b]) => regionAt(x + a, z + b) !== region)
      )
        continue
      const flower = ctx.random(id + "-pink") < blossom
      const height = (flower ? 6 : 7) + Math.floor(ctx.random(id + "-height") * 5)
      plants.push(
        ctx.place(id, tree, {
          seed: ctx.seedFor(id),
          params: { height, flower: Number(flower) },
          transform: { translate: offset(origin, x, z) },
        }),
      )
    }
  return plants
}

// 子岛独立打开时复用总图岸线，按每一行的连续陆地区间生成地表。
// 全图已经有统一地形，可将 ground 设为 0 省去这部分。
export function shoreline(
  origin: XZ,
  region: number,
  bounds: [number, number, number, number],
  fill: string,
): Node {
  const points: Point[] = [],
    triangles: [number, number, number][] = []
  const [x0, z0, x1, z1] = bounds
  for (let z = z0; z < z1; z++)
    for (let x = x0; x < x1; ) {
      if (regionAt(x, z) !== region) {
        x++
        continue
      }
      const start = x
      while (x < x1 && regionAt(x, z) === region) x++
      const i = points.length
      points.push(
        offset(origin, start, z, -0.01),
        offset(origin, start, z + 1, -0.01),
        offset(origin, x, z + 1, -0.01),
        offset(origin, x, z, -0.01),
      )
      triangles.push([i, i + 1, i + 2], [i, i + 2, i + 3])
    }
  return { id: "shore", kind: "face", points, triangles, fill }
}
