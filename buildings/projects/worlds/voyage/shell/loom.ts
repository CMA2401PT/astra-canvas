import type { Camera, Group, Leaf, Palette, Part, Point } from "astra-canvas"

export const tau = Math.PI * 2
export const degree = Math.PI / 180
export const { sin, cos, hypot, abs, floor, min, max, round } = Math
export const plus = ([a, b, c]: Point, [x, y, z]: Point, k = 1): Point => [a + x * k, b + y * k, c + z * k]
export const sub = (p: Point, q: Point) => plus(p, q, -1)
export const unit = (p: Point) => plus([0, 0, 0], p, 1 / hypot(...p))
export const mix = (p: Point, q: Point, t: number) => plus(p, sub(q, p), t)
export const cross = ([a, b, c]: Point, [x, y, z]: Point): Point => [b * z - c * y, c * x - a * z, a * y - b * x]
export const range = <T>(n: number, f: (k: number) => T) => Array.from({ length: n }, (_, k) => f(k))
export const trace = (steps: number, f: (t: number) => Point) => range(steps + 1, i => f(i / steps))
export const circle = ([x, y, z]: Point, r: number, a: number): Point => [x + cos(a) * r, y, z + sin(a) * r]
export function group(id: string, name: string, children: Part[]): Group {
  // AstraCanvas 本地 ID 属于整个建筑，不能只在当前分组内唯一。
  const prefix = (p: Part): Part => {
    const tag = id + "-" + p.id
    return p.kind === "group" ? { ...p, id: tag, children: p.children.map(prefix) } : { ...p, id: tag }
  }
  return { id, name, kind: "group", children: children.map(prefix) }
}
export const box = (id: string, fill: string, center: Point, size: Point): Leaf => ({ id, kind: "box", center, size, fill })
/** 包含两端的整数格坐标。 */
export function cells(id: string, fill: string, x: number, y: number, z: number, X = x, Y = y, Z = z) {
  return box(id, fill, [(x + X + 1) / 2, (y + Y + 1) / 2, (z + Z + 1) / 2], [X - x + 1, Y - y + 1, Z - z + 1])
}
export const globe = (id: string, fill: string, center: Point, radii: Point): Leaf => ({ id, kind: "ellipsoid", center, radii, fill })
export const disk = (id: string, fill: string, center: Point, radius: number, height: number, topRadius = radius): Leaf =>
  ({ id, kind: "cylinder", center, radius, height, topRadius, fill })
export const cord = (id: string, fill: string, points: Point[], radius = 0): Leaf => ({ id, fill, kind: "line", points, radius })
export const hoop = (id: string, fill: string, center: Point, radius: number, tube = 0.72): Leaf =>
  ({ id, fill, kind: "ring", center, radius, tube })
export const view = (id: string, name: string, eye: Point, target: Point, fov: number, rect: Camera["rect"]): Camera =>
  ({ id, name, eye, target, fov, rect })

/** 相邻格网共享端点。截面可以收到一个尖点，此时略去面积为零的三角形。 */
export function weave(id: string, fill: string, nu: number, nv: number, at: (u: number, v: number) => Point): Leaf {
  const points: Point[] = [], triangles: [number, number, number][] = []
  function face(a: number, b: number, c: number) {
    if (hypot(...cross(sub(points[b], points[a]), sub(points[c], points[a]))) > 1e-8) triangles.push([a, b, c])
  }
  for (let i = 0; i <= nu; i++) {
    for (let j = 0; j <= nv; j++) {
      const k = points.push(at(i / nu, j / nv)) - 1
      if (i && j) {
        const p = k - nv - 2
        face(p, k - 1, k)
        face(p, k, p + 1)
      }
    }
  }
  return { id, fill, kind: "face", points, triangles }
}

/** 穿过每个样点的三次插值，用于依次串起螺壳上的八条生长轨道。 */
export function through(points: Point[], t: number): Point {
  const q = max(0, min(1, t)) * (points.length - 1)
  const i = min(points.length - 2, floor(q)), s = q - i
  const a = points[max(i - 1, 0)], b = points[i], c = points[i + 1], d = points[min(i + 2, points.length - 1)]
  const v = mix(b, c, s * s * (3 - 2 * s))
  return plus(plus(v, sub(c, a), 0.5 * s * (1 - s) ** 2), sub(d, b), -0.5 * s * s * (1 - s))
}

export const palette: Palette = {
  lip: { name: "瓷口光", color: "#fffdf5", texture: 0.08 },
  china: { name: "白瓷", color: "#fff5e6", texture: 0.08 },
  nacre: { name: "珠母", color: "#f3e6dc", texture: 0.09 },
  blush: { name: "浅粉螺钿", color: "#e2cbc3", texture: 0.1 },
  lilac: { name: "贝紫", color: "#c6b4b8", texture: 0.12 },
  seam: { name: "螺沟", color: "#ad8790", texture: 0.1 },
  champagne: { name: "赤金漆", color: "#f3bf7a", pattern: "metal", texture: 0.12 },
  brass: { name: "黄铜", color: "#ca8442", pattern: "metal", texture: 0.12 },
  gilt: { name: "金箔", color: "#ffcf6e", pattern: "metal", glow: 0.08 },
  bronze: { name: "红铜", color: "#985129", pattern: "metal" },
  umber: { name: "包浆", color: "#60321f", pattern: "metal" },
  patina: { name: "氧化铜", color: "#377072", pattern: "metal" },
  deep: { name: "深海钢", color: "#163445", pattern: "metal" },
  glass: { name: "薄纱玻璃", color: "#98c5d3", pattern: "glass", opacity: 0.19 },
  window: { name: "海盐玻璃", color: "#6ea6b8", pattern: "glass", opacity: 0.42 },
  lens: { name: "冰蓝透镜", color: "#63cbdc", pattern: "glass", glow: 0.41 },
  glint: { name: "银白星光", color: "#e4ffff", glow: 1 },
  flame: { name: "明烛", color: "#ffec99", glow: 0.96 },
  honey: { name: "花蜜灯", color: "#ffb34d", glow: 0.73 },
  amber: { name: "反照", color: "#e77532", glow: 0.35 },
  wood: { name: "胡桃木", color: "#773e29", pattern: "plank", texture: 0.27 },
  oak: { name: "油木", color: "#ad7044", pattern: "plank", texture: 0.18 },
  ash: { name: "漂流木", color: "#c99767", pattern: "plank", texture: 0.16 },
  chalk: { name: "月白石", color: "#f5e5c8", pattern: "brick", texture: 0.16 },
  ivory: { name: "象牙塔砖", color: "#e8d5ba", pattern: "brick", texture: 0.15 },
  dune: { name: "金砂岩", color: "#d9b899", pattern: "grain", texture: 0.24 },
  shell: { name: "斑贝岩", color: "#b69782", pattern: "brick", texture: 0.26 },
  shade: { name: "海风岩", color: "#94756b", pattern: "brick", texture: 0.24 },
  slate: { name: "暗沙岩", color: "#615766", pattern: "grain", texture: 0.24 },
  reef: { name: "辉长岩", color: "#384257", pattern: "grain", texture: 0.31 },
  basalt: { name: "湿玄武岩", color: "#233548", pattern: "grain", texture: 0.24 },
  foam: { name: "星沫", color: "#83dfed", glow: 0.41 },
  sea: { name: "蓝釉", color: "#117d96", texture: 0.16 },
  tile: { name: "釉砖", color: "#48a89f", pattern: "tile", texture: 0.2 },
  green: { name: "青苔", color: "#597343", pattern: "leaf", texture: 0.3 },
  leaf: { name: "蕨叶", color: "#8eaa58", pattern: "leaf", texture: 0.28 },
  sprout: { name: "新芽", color: "#c9d878", pattern: "leaf", texture: 0.25 },
  flower: { name: "野菊", color: "#ffc145", glow: 0.2 },
  hibiscus: { name: "海芙蓉", color: "#e78063" },
  wool: { name: "砖红灯芯绒", color: "#a53e36", texture: 0.33 },
  red: { name: "南瓜软垫", color: "#e68551", texture: 0.25 },
  ink: { name: "晴夜", color: "#101633", glow: 0.25 },
  indigo: { name: "靛蓝", color: "#1d2456", glow: 0.18 },
  blue: { name: "群青", color: "#283d84", glow: 0.25 },
  nebula: { name: "浮藻", color: "#315f91", glow: 0.29 },
  salt: { name: "星云边缘", color: "#427e9c", glow: 0.26 },
  veil: { name: "星纱", color: "#7395bb", opacity: 0.035, texture: 0 },
  pearl: { name: "青白星", color: "#b8edff", glow: 0.91 },
  cool: { name: "远星", color: "#659cd9", glow: 0.78 },
  violet: { name: "暮星", color: "#a396ea", glow: 0.67 },
  warm: { name: "邻星", color: "#ffdb98", glow: 1 },
  rust: { name: "红星", color: "#fe9978", glow: 0.86 },
}
