import { defineBuilding, type Point, type Node, type Sample } from "astra-canvas"
import { grove, festival, timber } from "../../bazaar/materials.ts"
import { clamp, sit } from "../../bazaar/joinery.ts"
import lantern from "../../bazaar/lantern/scene.ts"
import { porcelain } from "../materials.ts"

function flower({ random, uvw: [x, y, z], params }: Sample) {
  const edge = (x * 2 - 1) ** 2 + (y * 2 - 1) ** 2 + (z * 2 - 1) ** 2
  if (edge > 0.64 + random(2) * 0.43) return
  if (edge < 0.34 && random(3) < 0.24) return "plumPearl"
  const v = y + (random() - 0.5) * 0.63
  if (params.pale) {
    if (v < 0.18) return "blossom"
    if (edge > 0.55 && v > 0.56) return "snow"
    return random(4) < 0.18 ? "paper" : "plumIce"
  }
  if (edge > 0.49 && random(3) < 0.38) return "plumDeep"
  if (v > 0.78) return "blossom"
  if (v > 0.57) return "plumSoft"
  return v < 0.2 ? "crimson" : "plumRed"
}

// 先定老干转折，再分枝。临水长枝低垂、背水短枝上挑，两者各在不同深度开花。
export default defineBuilding({
  name: "梅坞 · 疏影横斜", namespace: "ram-plum-old",
  params: { scale: 100, pale: 0 }, seed: 80,
  normalize: p => ({ scale: clamp(p.scale, 55, 120), pale: +!!p.pale }),
  palette: { ...grove, ...festival, ...timber, ...porcelain },
  fills: { spray: { name: "疏梅", preview: "blossom", apply: flower } },
  build({ params: p }) {
    const parts: Node[] = [], scale = p.scale / 100
    const at = ([x, y, z]: Point): Point => [x * scale + 0.5, 1.4 + y * scale, z * scale + 0.5]
    const limb = (id: string, fill: string, r: number, raw: Point[]) => parts.push({
      id, kind: "line", fill, points: raw.map(at), sampling: "touch", radius: Math.max(0.12, r * scale),
    })
    // 老根以地面为底，花色和缩放都不改变生根的标高。
    limb("foot", "stem", 1.04, [[0, 1.5, 0], [-0.8, 3, 0.7], [0, 5, 0.6], [3, 7, 0]])
    limb("root-w", "stem", 0.7, [[-0.6, 2.5, 0.4], [1, 0.8, -0.5], [3, 0.5, -1]])
    limb("root-e", "stem", 0.61, [[-0.6, 2.5, 0.4], [-2, 0.5, -1.6], [-3, 0.5, -1.6]])
    limb("knot", "knot", 0.38, [[0.5, 0.4, 1.3], [-0.3, 2.8, 2], [0.2, 4, 1.6]])
    limb("long", "trace", 0.47, [[1, 5.5, 0], [3, 7, 0], [6, 7, 0], [8, 9, 1.5]])
    limb("tall", "stem", 0.51, [[0, 5, 0], [-2, 8, -1], [-1, 11, -2], [2, 14, -2.3]])
    limb("fan", "trace", 0.36, [[-2, 8, -1], [-5, 9, 1], [-6, 11, 1]])

    const groups: [Point[], number, number][] = [
      [[[7, 8, 1], [9, 10, 1], [11, 10, 2], [13, 12, 2]], 3.15, 1.9],
      [[[10, 10, 2], [12, 9, 4], [14, 10, 5]], 2.55, 1.5],
      [[[9, 10, 1], [11, 12, -2], [12, 14, -2]], 2.7, 1.9],
      [[[5, 7, 0], [8, 8, -3], [10, 11, -5]], 3.25, 1.75],
      [[[5, 7, 0], [6, 10, 3], [6, 13, 4]], 3.0, 1.85],
      [[[0, 6, 0], [2, 8, 4], [4, 8.4, 7], [4, 10, 7]], 2.75, 1.9],
      [[[2, 8, 4], [0, 10, 6], [0, 13, 5]], 2.4, 1.7],
      [[[2, 14, -2], [5, 14.6, -1], [6.5, 17.8, 0]], 3.9, 2.15],
      [[[4, 14, -1], [7, 15.2, -3], [8, 16, -4]], 2.65, 1.6],
      [[[0, 12, -2], [1, 16, -4], [-0.8, 20.5, -3.5]], 3.5, 1.87],
      [[[-1, 10, -2], [-2, 13, -4], [-5, 14, -5], [-5, 16, -5]], 3.4, 1.93],
      [[[-5, 9, 1], [-7, 10, 0], [-9, 13, -1]], 2.7, 1.8],
      [[[-6, 11, 1], [-5, 12, 3], [-5, 14, 4]], 3.4, 1.75],
      [[[-5, 9, 1], [-5, 9, 3], [-6, 10, 5]], 2.6, 1.7],
      [[[-1, 6, -1], [1, 8, -4], [3, 11, -5]], 2.85, 2.1],
    ]
    for (let i = 0; i < groups.length; i++) {
      const [points, size, height] = groups[i]
      limb("branch-" + i, i % 3 ? "stem" : "trace", 0.16, points)
      const cluster = (id: string, point: Point, r: number, h: number) => parts.push({
        id, kind: "ellipsoid", center: at(point), radii: [r * scale, h * scale, 0.88 * r * scale],
        fill: "spray", params: { pale: p.pale },
      })
      const tip = points.at(-1)!, bud = points.at(-2)!
      cluster("crown-" + i, tip, size, height)
      cluster("bud-" + i, bud, size * 0.48, height * 0.67)
    }
    if (p.scale >= 85) {
      for (const [i, pt] of ([[10, 10, 2], [-5, 9, 2]] as Point[]).entries()) {
        const [x, y, z] = at(pt).map(Math.floor)
        parts.push(sit("lantern-" + i, lantern, x, y - 1, z, 0, { kind: 0 }))
      }
    }
    return parts
  },
  cameras: [
    { id: "tree", name: "疏影", eye: [26, 10, 40], target: [3, 11, 0.5], fov: 37, rect: [0, 0, 1, 1] },
  ],
})
