import type { BuildContext, Leaf, Palette, Point } from "astra-canvas"
import { add, base, cord, cross, curve, delta, dotAt, path, ribbon, tau, unit, type Surface } from "../forms.ts"
import { digits, finger, palm } from "../pose.ts"

export const garden: Palette = {
  bark: { name: "老藤", color: "#6f4b25", texture: 0.36 },
  branch: { name: "新藤", color: "#60732c", texture: 0.3 },
  dark: { name: "叶影", color: "#2e5527", texture: 0.38, pattern: "leaf" },
  leaf: { name: "牵牛叶", color: "#588a29", texture: 0.36, pattern: "leaf" },
  tip: { name: "新叶", color: "#98b73a", texture: 0.33, pattern: "leaf" },
  bud: { name: "柠檬黄", color: "#c3cc47", texture: 0.28, pattern: "leaf" },
  white: { name: "白花", color: "#fffdea", texture: 0.14, glow: 0.1 },
  milk: { name: "奶油花", color: "#ffe7a8", texture: 0.12, glow: 0.09 },
  pollen: { name: "花蕊", color: "#ff9b26", glow: 0.36 },
}

// 藤叶的叶脊在两侧之间略隆起。以一支藤为一组，按颜色合面。
function bunch(id: string, leaves: Surface[]) {
  const byColor = new Map<string, Surface>()
  for (const leaf of leaves) {
    const fill = leaf.fill!
    if (!byColor.has(fill))
      byColor.set(fill, { id: id + "-" + fill, kind: "face", fill, points: [], triangles: [] })
    const merged = byColor.get(fill)!
    const start = merged.points.length
    merged.points.push(...leaf.points)
    for (const [a, b, c] of leaf.triangles!) merged.triangles!.push([a + start, b + start, c + start])
  }
  return [...byColor.values()]
}

function petal(fill: string, p: Point, direction: Point, side: Point, length: number, width: number) {
  const fold = unit(cross(direction, side))
  return ribbon("blade", fill, 4, 2, (s, v) => {
    const w = (v * 2 - 1) * (0.15 + width * Math.sin(s ** 0.73 * Math.PI))
    const rise = width * (0.35 * Math.sin(s * Math.PI) - 0.22 * Math.abs(2 * v - 1) - 0.35 * s * s)
    return add(add(add(p, direction, length * s), side, w), fold, rise)
  })
}

function stem(
  id: string,
  points: Point[],
  density: number,
  bloom: number,
  random: BuildContext["random"],
  large = false,
) {
  const result: Leaf[] = [cord(id + "-stem", large ? "bark" : "branch", points, large ? 1.62 : 0.82)]
  const leaves: Surface[] = []
  const length = points.slice(1).reduce((s, p, i) => s + Math.hypot(...delta(points[i], p)), 0)
  const count = Math.ceil(length * (large ? 0.79 : 0.52))
  for (let i = 0; i < count; i++) {
    const roll = (salt: number) => random(id + "-" + i + "-" + salt)
    if (roll(1) > density) continue
    const s = ((i + roll(2) * 0.71) / count) * (points.length - 1)
    const p = curve(points, s)
    const tangent = unit(delta(curve(points, s + 0.35), curve(points, s - 0.35)))
    const tilted: Point = [i % 2 ? 1 : -1, (roll(3) - 0.6) * 1.4, roll(4) - 0.35]
    const axis = unit(add(add(tilted, tangent, 0.67), [0, -0.52, 0.3]))
    const side = unit(cross(axis, [0.13, 0.45, 1]))
    const size = (large ? 7 : 4.9) * (0.75 + 0.6 * roll(5)) * (1 - (0.28 * i) / count)
    const main = roll(6)
    const color = main < 0.2 ? "dark" : main < 0.65 ? "leaf" : main < 0.92 ? "tip" : "bud"
    leaves.push(petal(color, p, axis, side, size, 0.46 * size))
    if (roll(7) > 0.1 * bloom || (i > 0 && i % 2 === 0)) continue
    const normal = unit([roll(8) - 0.48, 0.26 + roll(9), 0.84] as Point)
    const bud = add(p, normal, large ? 3.2 : 1.9)
    const plane = base(bud, normal, [1, 0, 0])
    const petals = roll(10) > 0.52 ? 5 : 6
    const r = (large ? 3.6 : 2.4) * (0.85 + roll(11) * 0.55)
    for (let j = 0; j < petals; j++) {
      const angle = ((j + roll(12)) * tau) / petals
      const direction = add([0, 0, 0], plane.U, Math.cos(angle))
      const ray = add(direction, plane.V, Math.sin(angle))
      leaves.push(
        petal(j % 3 ? "white" : "milk", bud, unit(add(ray, normal, 0.24)), unit(cross(ray, normal)), r, r * 0.35),
      )
    }
    result.push(dotAt(id + "-flower-" + i, "pollen", add(bud, normal, 0.55), r * 0.39))
  }
  return [...result, ...bunch(id, leaves)]
}

export function garland({ params: { ivy, bloom }, random }: BuildContext) {
  const branches: Leaf[] = []
  if (ivy <= 0) return branches
  function grow(id: string, points: Point[], main = false) {
    branches.push(...stem(id, points, ivy, bloom, random, main))
  }
  function crest(t: number, side: number, offset = 1.3) {
    const g = finger(digits[0], t)
    return g.round(Math.atan2(g.V[1], g.U[1]) + side, offset)
  }
  grow(
    "high",
    path(40, (t) => crest(1.71 + t * 6.32, 0.14 + 0.26 * Math.sin(9 * t))),
    true,
  )
  grow(
    "weave",
    path(42, (t) => palm(8.26 - t * 5.04, 0.19 - 0.72 * t + 0.19 * Math.cos(10 * t), 2.1)),
    true,
  )
  grow(
    "shoot",
    path(26, (t) => palm(3.61 - 3.46 * t, -0.12 + 0.64 * t + 0.23 * Math.cos(8 * t), 5.8)),
  )
  grow(
    "feet",
    path(16, (t) => palm(2.33 - 2 * t, -0.11 - 0.71 * t + 0.08 * Math.sin(8 * t), 1.3)),
  )
  grow(
    "web",
    path(18, (t) => palm(8.18 + t * 2.49, -0.1 - 0.61 * t, 1.72)),
    true,
  )
  // 有些芽沿拇指翻下，有些藏到背面。最后一段垂直下落，叶序逐渐疏开。
  const locks = [
    [2.62, 1, 17],
    [3.41, -1, 14],
    [3.82, 1, 29],
    [4.18, 1, 48],
    [4.9, -1, 18],
    [5.47, 1, 27],
    [5.93, -1, 19],
    [6.19, 1, 62],
    [6.64, 1, 31],
    [7.3, 1, 22],
  ]
  for (const [i, [t, sign, tail]] of locks.entries()) {
    const p = path(14, (s) => crest(t + 0.29 * Math.sin(4 * s), sign * (s * 1.57 + 0.12 * Math.sin(7 * s)), 1.92))
    const start = p.at(-1)!
    if (sign > 0)
      p.push(
        ...path(12, (s) =>
          add(start, [1.5 * Math.sin(s * 7 + i) + s, -tail * s, 2.5 * s + 1.4 * Math.cos(s * 6 + i)]),
        ).slice(1),
      )
    grow("drop-" + i, p)
  }
  for (const [i, [t, a, tail]] of [
    [8.56, -0.4, 36],
    [7.9, 0.17, 27],
    [5.52, -0.58, 16],
    [2.68, -0.9, 11],
    [10.1, -0.58, 28],
  ].entries()) {
    const start = palm(t, a, 3.15)
    branches.push(cord("tassel-" + i + "-tendril", "branch", [palm(t, a, -0.51), start], 0.94))
    grow(
      "tassel-" + i,
      path(9, (s) => add(start, [2.17 * Math.sin(s * 5 + i), -tail * s, 1.67 * Math.sin(4 * s) + 3 * s])),
    )
  }
  return branches
}
