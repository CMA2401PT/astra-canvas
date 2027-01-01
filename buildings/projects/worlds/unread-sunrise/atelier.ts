import type { Leaf, Material, Node, Palette, Point, Transform } from "astra-canvas"
import { autoJavaBlock } from "@/shared/lib/joinery.ts"

export const tau = Math.PI * 2
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const paint = (
  name: string,
  color: string,
  glow = 0,
  texture = 0.1,
  pattern?: Material["pattern"],
  opacity = 1,
): Material => {
  const hex = "#" + color
  return {
    name,
    color: hex,
    glow,
    texture,
    ...(pattern ? { pattern } : {}),
    ...(opacity < 0.999 ? { opacity } : {}),
    java: autoJavaBlock(hex, glow, opacity, pattern),
  }
}

export const enamel = {
  soot: paint("墨", "101931"),
  midnight: paint("深海蓝", "192b50"),
  indigo: paint("海蓝釉", "284775"),
  slate: paint("蓝钢", "507199"),
  silver: paint("磨砂银", "93afc8"),
  ice: paint("霜", "c5e6f2"),
  porcelain: paint("白瓷", "fffae6"),
  ivory: paint("书纸", "ffdfa7"),
  sand: paint("砂岩", "d49b6a"),
  cedar: paint("桅木", "88503c"),
  walnut: paint("胡桃木", "502d38"),
  russet: paint("暗红漆", "902e36"),
  paint: paint("朱砂漆", "ed4931", 0.08),
  orange: paint("柑橘", "ff842e", 0.12),
  brass: paint("黄铜", "d47a38"),
  gilt: paint("阳极金", "ffb74e", 0.18),
  lamp: paint("灯丝", "ffe182", 0.76),
  pearl: paint("初光", "fff9d7", 0.9),
  spruce: paint("孔雀蓝", "105466"),
  teal: paint("铜绿", "13898e"),
  lagoon: paint("浅海", "22c7c7", 0.14),
  aqua: paint("信号蓝", "64f9f5", 0.56),
  mist: paint("浪花", "bdffff", 0.65),
} satisfies Palette

export function box(id: string, center: Point, size: Point, fill: string, params?: Record<string, number>): Leaf {
  return { id, kind: "box", center, size, fill, params }
}
export function orb(id: string, center: Point, r: number | Point, fill: string): Leaf {
  const radii: Point = typeof r === "number" ? [r, r, r] : r
  return { id, kind: "ellipsoid", center, radii, fill }
}
export function cyl(id: string, center: Point, radius: number, height: number, fill: string, topRadius?: number): Leaf {
  return { id, kind: "cylinder", center, radius, height, fill, topRadius }
}
export function line(id: string, points: Point[], radius: number, fill: string, smooth = false): Leaf {
  return { id, kind: "line", points, radius, fill, smooth }
}
export function group(id: string, children: Node[], translate: Point, rotate?: Transform["rotate"], scale?: Transform["scale"]): Node {
  const parts = children.map(part => ({ ...part, id: id + "-" + part.id }))
  return { id, kind: "group", children: parts, transform: { translate, rotate, scale } }
}
export function path(n: number, at: (t: number, k: number) => Point) {
  return Array.from({ length: n + 1 }, (_, k) => at(k / n, k))
}
export function hoop(id: string, center: Point, r: number, tube: number, fill: string, tilt: Transform["rotate"] = 0): Leaf {
  return { id, kind: "ring", center: [0, 0, 0], radius: r, tube, fill, transform: { translate: center, rotate: tilt } }
}
export function star(id: string, [x, y, z]: Point, length: number, fill: string): Node[] {
  return [
    orb(id + "-pole", [x, y, z], [Math.max(0.83, length * 0.15), length, 1.25], fill),
    orb(id + "-arms", [x, y, z], [length * 0.74, Math.max(0.83, length * 0.15), 1.25], fill),
  ]
}

// Interpolate the sections of the whale, airfoil or hillside with a C1 cubic.
export function section(rows: number[][], x: number, column: number) {
  let j = 1
  while (j < rows.length - 1 && x > rows[j][0]) j++
  const a = rows[Math.max(j - 2, 0)], b = rows[j - 1], c = rows[j], d = rows[Math.min(rows.length - 1, j + 1)]
  const span = c[0] - b[0], t = clamp((x - b[0]) / span)
  const u = (c[column] - a[column]) * span / (c[0] - a[0])
  const v = (d[column] - b[column]) * span / (d[0] - b[0])
  return mix(b[column], c[column], t * t * (3 - 2 * t)) + t * (1 - t) * ((1 - t) * u - t * v)
}

export function noise(x: number, z: number, seed = 71) {
  const i = Math.floor(x), j = Math.floor(z)
  const fade = (v: number) => v * v * (3 - 2 * v)
  const a = fade(x - i), b = fade(z - j)
  const hash = (u: number, v: number) => {
    let h = Math.imul(u, 1597334677) ^ Math.imul(v, 3812015801) ^ seed
    h = Math.imul(h ^ (h >>> 16), 0x45d9f3b)
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296
  }
  return mix(mix(hash(i, j), hash(i + 1, j), a), mix(hash(i, j + 1), hash(i + 1, j + 1), a), b)
}
