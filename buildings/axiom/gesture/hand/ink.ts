import type { Leaf, Palette, Point } from "astra-canvas"
import { curve, sat } from "../form.ts"

export const pearl: Palette = {
  india: { name: "勾线墨", color: "#090d14", texture: 0 },
  iris: { name: "绀墨", color: "#26272f", texture: 0 },
  plum: { name: "藤灰", color: "#49484f", texture: 0.03 },
  graphite: { name: "石墨", color: "#66656e", texture: 0.03 },
  steel: { name: "冷铅", color: "#85838c", texture: 0.03 },
  dusk: { name: "银鼠", color: "#a29fa5", texture: 0.02 },
  dove: { name: "雾灰", color: "#c0bbbf", texture: 0.02 },
  shell: { name: "暖贝", color: "#d6d1d3", texture: 0.02 },
  satin: { name: "月白", color: "#e9e5e5", texture: 0.02 },
  pearl: { name: "珠光", color: "#f8f5f2", texture: 0.01, glow: 0.055 },
  shine: { name: "留白", color: "#fffdfb", texture: 0, glow: 0.19 },
}

const ramp = ["india", "iris", "plum", "graphite", "steel", "dusk", "dove", "shell", "satin", "pearl", "shine"]

// 在背光面铺 45 度网点。明暗分界保留连续的留白带。
export function shade(level: number, u: number, v: number, dots: number) {
  const x = Math.floor(u),
    y = Math.floor(v)
  if (level < 8.6 && dots > 0 && (x + 2 * y) % 5 === 0) level -= dots
  return ramp[Math.max(0, Math.min(10, Math.round(level)))]
}

type Stroke = [number, number, number] // 位置、半笔宽
type Line = { a: Stroke; b: Stroke; length2: number; color: string }

// 笔触的宽度沿曲线变化。分行索引让每次采样只检查几条相邻的线段。
export function etching(strokes: [string, ...Stroke[]][]) {
  const rows = new Map<number, Line[]>()
  for (const [color, ...path] of strokes) {
    let a = path[0]
    for (let i = 1; i <= (path.length - 1) * 5; i++) {
      const b = curve(path, i / 5)
      const length2 = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2
      const r = Math.max(a[2], b[2])
      for (let j = Math.floor(Math.min(a[1], b[1]) - r); j <= Math.max(a[1], b[1]) + r; j++) {
        const row = rows.get(j) ?? []
        row.push({ a, b, length2, color })
        rows.set(j, row)
      }
      a = b
    }
  }
  return (u: number, v: number) => {
    const row = rows.get(Math.floor(v))
    if (!row) return
    for (const { a, b, length2, color } of row) {
      const x = u - a[0],
        y = v - a[1],
        dx = b[0] - a[0],
        dy = b[1] - a[1]
      const t = length2 ? sat((x * dx + y * dy) / length2) : 0
      if ((x - t * dx) ** 2 + (y - t * dy) ** 2 <= (a[2] + t * (b[2] - a[2])) ** 2) return color
    }
  }
}

// 正对镜头的棱线施浓墨，侧边用几层灰色化开。
export function inkEdge(depth: number) {
  if (depth <= 1.02) return "india"
  if (depth < 1.85) return "plum"
  if (depth < 2.72) return "graphite"
  if (depth < 3.8) return "steel"
}

// 逐列裁剪三角形得到上缘，计算任意一格到落笔面的深度。
export function brushTip(mesh: Extract<Leaf, { kind: "face" }>) {
  function clip(points: Point[], x: number, sign: number) {
    const clipped: Point[] = []
    let a = points.at(-1)!
    for (const b of points) {
      const inside = (b[0] - x) * sign >= 0
      if (inside !== (a[0] - x) * sign >= 0) {
        const t = (x - a[0]) / (b[0] - a[0])
        clipped.push([x, a[1] + t * (b[1] - a[1]), a[2] + t * (b[2] - a[2])])
      }
      if (inside) clipped.push(b)
      a = b
    }
    return clipped
  }
  const top = new Map<number, number>()
  const key = (x: number, z: number) => x * 4096 + z
  const set = (x: number, y: number, z: number) => {
    const k = key(x, z)
    top.set(k, Math.max(top.get(k) ?? -Infinity, y))
  }
  for (const indices of mesh.triangles!) {
    const tri = indices.map((i) => mesh.points[i])
    const bounds = tri.map((p) => p[0])
    for (let x = Math.floor(Math.min(...bounds)); x < Math.max(...bounds); x++) {
      const slab = clip(clip(tri, x, 1), x + 1, -1)
      let a = slab.at(-1)!
      for (const b of slab) {
        set(x, b[1], Math.floor(b[2]))
        for (let z = Math.ceil(Math.min(a[2], b[2])); z <= Math.max(a[2], b[2]) && a[2] !== b[2]; z++) {
          const y = a[1] + ((b[1] - a[1]) * (z - a[2])) / (b[2] - a[2])
          set(x, y, z)
          set(x, y, z - 1)
        }
        a = b
      }
    }
  }
  return (x: number, y: number, z: number) => (top.get(key(Math.floor(x), Math.floor(z))) ?? y) - y
}
