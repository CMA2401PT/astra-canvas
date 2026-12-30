import type { Node, Point, Sample } from "astra-canvas"
import { box, cells, face } from "../bazaar/joinery.ts"

export function stone(p: Sample) {
  const [x, y, z] = cells(p)
  // 一峰三折。透光的小孔和悬空的眉石借用池中倒影作第二层。
  const side = Math.abs(z)
  const sections = [
    [-4, 4, 2], [-4, 4, 2], [-3, 4, 2], [-3, 2, 2], [-4, 2, 2],
    [-3, 1, 2], [-2, 1, 1], [-1, 2, 1], [-1, 1, 1],
  ]
  const [a, b, depth] = sections[y]
  if (x < a || x > b || side > depth) return
  if (side === depth && Math.min(x - a, b - x) < 1) return
  if (side && x === 2 && y >= 3 && y <= 4 || side === 2 && y > 1 && x > 0) return
  if (x >= -1 && x <= 0 && y >= 2 && y <= 4) return
  if (!x && y === 6) return
  if (y === 1 && x === -2 && z === 1 || y === 3 && x === 1 && !side) return "ice"
  if (y === 8 || y === 4 && x < -2 || y === 2 && x > 2) return p.random() < 0.5 ? "jadeStone" : "high"
  if (side && y < 2 && p.random() < 0.52) return "jadeStone"
  return p.random() < 0.63 ? "flint" : "high"
}

export function thicket(id: string, x: number, z: number, h: number, angle = 0, narrow = false): Node {
  const plants: Node[] = []
  const stalks = [[0, 0, h], [1, 2, h - 3], [-1, -2, h - 4], [2, -1, h - 2], [-2, 1, h - 4]]
  if (narrow) stalks.splice(0, 3, [0, 0, h], [1, 1, h - 3], [-1, -1, h - 4])
  for (const [i, [u, v, height]] of stalks.entries()) {
    plants.push(box(id + "-base-" + i, i % 2 ? "jadeStone" : "grass", [u, 0, v]))
    plants.push(box(id + "-stem-" + i, "sprig", [u, 1, v], [u, height - 1, v]))
    for (let t = 0; t < 4; t++) {
      const side = (i + t) % 4, dx = [1, 0, -1, 0][side], dz = [0, 1, 0, -1][side]
      const y = height - (t === 3 ? 4 : t)
      const mat = t < 2 ? "fernLeaf" : "shade"
      if (!t) plants.push(box(id + "-tip-" + i, "fernLeaf", [u, y, v]))
      plants.push(box(id + "-spray-" + i + "-" + t, mat, [u + dx, y, v + dz], [u + dx * 2, y, v + dz * 2]))
    }
  }
  return { id, kind: "group", transform: face(x, 0, z, angle), children: plants }
}

export function bonsai(): Node[] {
  const branches: Point[][] = [
    [[-6.5, 7.5, -0.5], [-7.5, 10.5, -0.5], [-5.5, 12.5, 0.5]],
    [[-7.5, 10.5, -0.5], [-10.5, 10.5, -0.5], [-11.5, 11.5, -0.5]],
    [[-6.5, 9.5, -0.5], [-3.5, 10.5, -2.5]],
  ]
  const parts: Node[] = []
  for (const [i, points] of branches.entries()) {
    parts.push(
      { id: "pine-" + i, kind: "line", fill: "stem", points, radius: 0.26, sampling: "touch" },
      { id: "pine-tip-" + i, kind: "ellipsoid", fill: i ? "ivy" : "green", center: points.at(-1)!, radii: [3.6 - 0.35 * i, 1.45, 2.4] },
    )
  }
  return parts
}

export function lantern(p: Sample) {
  const [x, y, z] = cells(p)
  const r = Math.abs(x) + Math.abs(z)
  if (r === 2) return
  if (r) return y === 4 ? "capGrey" : y === 1 ? "flatGrey" : undefined
  return ["", "ring", "tileAsh", "light", "tileGrey", "lipHalf"][y]
}

export function guide(id: string, x: number, z: number): Node {
  return { ...box(id, "pathlight", [-1, 1, -1], [1, 5, 1]), transform: face(x, 0, z) }
}
