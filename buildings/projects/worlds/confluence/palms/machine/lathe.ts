import type { Leaf, Palette, Point } from "astra-canvas"
import { base, cord, dotAt, path, ribbon, tau } from "../forms.ts"

export const metals: Palette = {
  abyss: { name: "机芯", color: "#11182d", pattern: "metal", texture: 0.2 },
  indigo: { name: "发蓝钢", color: "#213558", pattern: "metal", texture: 0.23 },
  blue: { name: "蓝钛", color: "#385377", pattern: "metal", texture: 0.17 },
  pewter: { name: "青锡", color: "#7595a8", pattern: "metal", texture: 0.18 },
  seam: { name: "瓷截面", color: "#afbace", texture: 0.13 },
  shell: { name: "温白瓷", color: "#f7f4ea", texture: 0.1 },
  moon: { name: "月白瓷", color: "#e2e7ee", texture: 0.12 },
  tip: { name: "白玉", color: "#fffcee", texture: 0.08 },
  bronze: { name: "铜轮毂", color: "#d58131", pattern: "metal", texture: 0.25 },
  brass: { name: "鎏金", color: "#f9bd53", pattern: "metal", texture: 0.21 },
  crest: { name: "金棱", color: "#ffe8a4", pattern: "metal", glow: 0.17, texture: 0.13 },
  beryl: { name: "松石", color: "#167586", texture: 0.16 },
  vein: { name: "透光蓝釉", color: "#11cdd3", texture: 0.15, glow: 0.48 },
  fuse: { name: "脉冲", color: "#89fff4", glow: 0.73 },
}

type Bearing = ReturnType<typeof base>
export const axle = (center: Point, axis: Point) =>
  base(center, axis, Math.abs(axis[1]) < 0.76 ? [0, 1, 0] : [0, 0, 1])

export const turn = (f: Bearing, r: number, a: number, z: number) => f.p(r * Math.cos(a), r * Math.sin(a), z)

// r 从内孔到外齿，h 沿轴方向。用截面扫出整个凸缘，侧面和孔壁也有真实厚度。
export function washer(
  id: string,
  fill: string,
  f: Bearing,
  inner: number,
  r: number,
  z: number,
  h: number,
  teeth = 0,
  phase = 0,
) {
  const sides = teeth ? 6 * teeth : Math.max(16, Math.ceil(2.2 * r))
  const sections = [
    [inner, -0.5],
    [r, -0.5],
    [r, 0.5],
    [inner, 0.5],
    [inner, -0.5],
  ]
  return ribbon(
    id,
    fill,
    4,
    sides,
    (t, a) => {
      const [radius, dz] = sections[Math.round(t * 4)]
      const root = teeth && radius === r && Math.round(a * sides) % 6 < 3
      return turn(f, root ? r - Math.min(2.88, 0.231 * r) : radius, phase + tau * a, z + dz * h)
    },
    true,
  )
}

export function clockwork(id: string, center: Point, axis: Point, r: number, n: number, phase: number) {
  const f = axle(center, axis)
  const h = Math.min(3.6, 0.25 * r)
  const parts: Leaf[] = [
    washer(id + "-back", "abyss", f, 0.4, r + 0.56, -3.05, 1.9),
    washer(id + "-teeth", "brass", f, 0.68 * r, r, 0, h, n, phase),
    washer(id + "-rim", "bronze", f, 0.66 * r, 0.72 * r, h * 0.5, 0.82),
    washer(id + "-center", "bronze", f, 0.24, r * 0.28, 0.11, h + 2.1),
    washer(id + "-bearing", "crest", f, r * 0.11, r * 0.265, h * 0.5 + 1, 1.03),
    washer(id + "-pin", "indigo", f, 0.16, r * 0.133, h * 0.5 + 1.9, 1.06),
  ]
  for (let i = 0; i < 6; i++) {
    const angle = (tau * i) / 6 + phase
    parts.push(
      cord(
        id + "-spoke-" + i,
        "brass",
        path(5, (t) => turn(f, (0.225 + 0.485 * t) * r, angle + t * 0.32, 0.1)),
        Math.max(0.88, 0.076 * r),
      ),
    )
  }
  parts.push(dotAt(id + "-pinpoint", "fuse", f.p(0, 0, h * 0.5 + 2.74), 1.05))
  return parts
}

export function compass(id: string, center: Point, axis: Point, r: number) {
  const f = axle(center, axis)
  const rings: [string, number, number, number, number][] = [
    ["indigo", 0.04, 1.04, -1.3, 5.4],
    ["brass", 0.91, 1, 1.26, 2.7],
    ["bronze", 0.78, 0.92, 2.46, 2.24],
    ["abyss", 0.65, 0.78, 3.19, 2.39],
    ["crest", 0.61, 0.68, 3.35, 1.59],
    ["beryl", 0.02, 0.61, 2.36, 2.1],
    ["vein", 0.35, 0.56, 3.86, 1.29],
    ["brass", 0.22, 0.37, 4.47, 1.86],
    ["fuse", 0.018, 0.23, 5.56, 2.43],
  ]
  const parts: Leaf[] = rings.map(([fill, i, o, d, h], j) => washer(id + "-" + j, fill, f, i * r, o * r, d, h))
  for (let k = 0; k < 12; k++) {
    parts.push(
      cord(
        id + "-hour-" + k,
        k % 3 ? "crest" : "fuse",
        [turn(f, 0.79 * r, (k * tau) / 12, 3.93), turn(f, 0.91 * r, (k * tau) / 12, 3.93)],
        k % 3 ? 0.74 : 1,
      ),
    )
  }
  return parts
}
