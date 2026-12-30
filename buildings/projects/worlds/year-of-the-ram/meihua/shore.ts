import type { Sample } from "astra-canvas"
import { cells } from "../bazaar/joinery.ts"

type Point2 = [number, number]

// 折桥从北门斜入茶舍。用同一折线求水岸、桥面和栏板，折角处仍保留三格净宽。
const bridge: Point2[] = [[3, -11], [8, -11], [8, -6], [17, -6], [17, 1]]
const walks: Point2[][] = [
  [[-39, -11], [3, -11], [3, -21]],
  [[-39, 10], [-26, 10], [-26, 14], [8, 14], [8, 7], [13, 7]],
  [[-30, 10], [-30, -11]],
  [[3, -15], [32, -15], [32, -2], [28, -2], [28, 3]],
]

function distance(x: number, z: number, points: Point2[]) {
  let r = 1e4
  for (let i = 1; i < points.length; i++) {
    const [a, b] = points[i - 1], [c, d] = points[i]
    r = Math.min(r, Math.max(0, x - Math.max(a, c), Math.min(a, c) - x, z - Math.max(b, d), Math.min(b, d) - z))
  }
  return r
}

function footway(x: number, z: number) {
  const wide = Math.min(distance(x, z, walks[0]), distance(x, z, walks[1]))
  const side = Math.min(distance(x, z, walks[2]), distance(x, z, walks[3]))
  return Math.min(wide, side + 1)
}

function lake(x: number, z: number) {
  if (footway(x, z) <= 2 || x >= 10 && z >= 2) return false
  if (x < 5 && z <= -9 || z > 11 || z < -14) return false
  const dark = Math.hypot((x + 3) / 17.5, z / 11.6)
  const pond = Math.hypot((x - 12) / 13, (z + 7) / 7.6)
  return Math.min(pond, dark) + 0.1 * Math.sin(x * 0.38 + z * 0.72) + 0.062 * Math.sin(x * 0.78 - z * 0.84) < 1
}

export function shore(p: Sample) {
  const [x, y, z] = cells(p)
  if (lake(x, z)) {
    if (y === -1) return (x - 3 * z) % 23 ? (x + z) % 5 ? "tile" : "crest" : "ice"
    if (!y) return "pool"
    if (p.random() < 0.062 && distance(x, z, bridge) > 2) return "leaf"
    return
  }
  if (y < 0) return
  const d = footway(x, z)
  if (d <= 2) {
    if (y) return
    if (d === 2) return (x + z) % 6 === 0 ? "ring" : "slate"
    if (!d && (x + z) % 7 === 0) return "wick"
    return (x - z) % 4 ? "stone" : "ivory"
  }
  const edge = lake(x - 1, z) || lake(x + 1, z) || lake(x, z + 1) || lake(x, z - 1)
  if (edge) {
    if (!y) return (x + z) % 6 === 0 ? "wick" : (x - z) % 3 ? "flint" : "jadeStone"
    if (p.random(1) < 0.35) return "slab"
    return
  }
  const t = Math.sin(x * 0.6 - z * 0.35) + Math.cos(z * 0.66 + x * 0.27)
  if (!y) return t > 1.6 ? "jadeStone" : "grass"
  if (z > 18 || x > 35 || x < -35 || z < -18) return t > 0.38 ? "green" : undefined
  if (x > 6 && z > -2 || z >= 9 && x <= 6 || z < -8 && x < -5) return
  if (t > 0.85 && p.random() < 0.72) return p.random(1) < 0.6 ? "leaves" : "fernLeaf"
}

const posts: Point2[] = [[5, -9], [10, -13], [6, -4], [13, -8], [19, -4], [15, -1]]

export function crossing(p: Sample) {
  const [x, y, z] = cells(p)
  const r = distance(x, z, bridge)
  if (r > 2 || x < 5 || z >= 2) return
  if (r === 2 && (x < 7 && z < -12 || x < 6 && z > -9 || x < 15 && z > -2)) return
  if (!y) return r === 2 ? "slate" : "ring"
  if (posts.some(([a, b]) => x === a && z === b)) {
    return y === 1 ? "ring" : y === 2 ? "wick" : "marble"
  }
  if (y === 1) {
    if (r === 2) return "railStone"
    return r === 0 ? "marble" : "slab"
  }

}
