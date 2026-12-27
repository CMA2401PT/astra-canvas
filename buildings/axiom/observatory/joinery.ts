import type { Camera, Fills, Part, Point, Palette } from "astra-canvas"
import { curve, sample, metal, matte, hypot, tau, sin, cos, abs, round, max } from "../atelier.ts"

export const hardware: Palette = {
  voidsteel: matte("铁墨", "#0a111a"),
  ravine: metal("发蓝钢", "#15202d"),
  ebony: matte("深板岩", "#253240"),
  basalt: metal("青灰钢", "#33414a"),
  blue: metal("返蓝", "#3b5361"),
  stone: matte("石灰石", "#76838b"),
  iron: metal("灰银", "#9babb1"),
  white: metal("亮银", "#dfebec"),
  bone: matte("暖象牙", "#eeecda"),
  shell: metal("瓷白", "#fff9f5", 0.11),
  brass: metal("磨砂金", "#ecbe76", 0.06),
  copper: metal("红铜", "#b96d45"),
  oak: matte("栗木", "#673e32"),
  amber: metal("古铜", "#955c34"),
  peacock: metal("孔雀蓝", "#164c50"),
  teal: metal("铜绿", "#237569"),
  green: metal("碧玉", "#3ca290"),
  crystal: metal("青金航标", "#26ded0", 0.25),
  lamp: metal("海灯", "#70ffdf", 1),
  pearl: metal("白萤", "#fff6e9", 0.9),
  ochre: metal("琥珀芯", "#ffcb6c", 1),
  flame: metal("余烬", "#ff8351", 0.85),
  grille: { ...metal("龙骨细栅", "#779397"), shape: "fence" },
  glass: { ...metal("水绿玻璃", "#64d1c4", 0.09), opacity: 0.35, pattern: "glass" },
  smoked: { ...metal("烟熏玻璃", "#304857"), opacity: 0.51, pattern: "glass" },
  stepE: metal("银梯 · 东", "#8b9ca7"),
  stepW: metal("银梯 · 西", "#8b9ca7"),
  stepN: metal("银梯 · 北", "#8b9ca7"),
  stepS: metal("银梯 · 南", "#8b9ca7"),
  vinyl: matte("缎黑", "#071513"),
}
export const theatre = (id: string, name: string, eye: Point, target: Point, fov = 63): Camera => ({
  id,
  name,
  eye,
  target,
  fov,
  rect: [0, 0, 1, 1],
})
export type Inlay = (x: number, y: number, z: number) => string | undefined
export const span = (n: number, a: number) => ((a % n) + n) % n
export const notch = (n: number, a: number) => abs(a - n * round(a / n))
export const radial = (n: number, x: number, z: number) => notch(tau / n, Math.atan2(z, x)) * hypot(x, z)
export const polar = (x: number, y: number, z: number, r: number, a: number): Point => [
  x + r * cos(a),
  y,
  z + r * sin(a),
]
export const p = (x: number, y: number, z: number): Point => [x + 0.5, y + 0.5, z + 0.5]

// 展厅使用游戏世界整数坐标。构件的两端都包含在内部，便于将画框、书本、楼梯逐格对齐。
export class Bay {
  parts: Part[] = []
  fills: Fills = {}
  add(id: string, name: string, set: Bay) {
    this.parts.push({ id, kind: "group", name, children: set.parts })
    for (const k of Object.keys(set.fills)) {
      if (this.fills[k]) throw new Error("重复的镶嵌 " + k)
      this.fills[k] = set.fills[k]
    }
  }
  tint(id: string, ink: Inlay | string, base = "ebony", name?: string) {
    if (typeof ink === "string") return ink
    const key = "inlay-" + id
    if (this.fills[key]) throw new Error("重复的镶嵌 " + key)
    this.fills[key] = {
      name: name || "镶嵌 · " + id,
      preview: base,
      apply({ local: [x, y, z] }) {
        return ink(Math.floor(x), Math.floor(y), Math.floor(z))
      },
    }
    return key
  }
  box(id: string, ink: Inlay | string, a: Point, b: Point = a, base?: string, name?: string) {
    const fill = this.tint(id, ink, base, name)
    const center: Point = [(a[0] + b[0] + 1) / 2, (a[1] + b[1] + 1) / 2, (a[2] + b[2] + 1) / 2]
    const size: Point = [abs(a[0] - b[0]) + 1, abs(a[1] - b[1]) + 1, abs(a[2] - b[2]) + 1]
    this.parts.push({ kind: "box", id, fill, center, size, name })
  }
  rod(id: string, ink: Inlay | string, points: Point[], radius = 0, name?: string) {
    this.parts.push({
      kind: "line",
      id,
      fill: this.tint(id, ink),
      points,
      radius,
      name,
      ...(radius > 0 && radius < 0.86 ? { sampling: "touch" as const } : {}),
    })
  }
  cable(id: string, ink: string, points: Point[], radius = 0) {
    const c = curve(points)
    this.rod(
      id,
      ink,
      sample((points.length - 1) * 6, (t) => [...c(t)]),
      radius,
    )
  }
  sphere(id: string, fill: string, q: Point, r: number | Point) {
    this.parts.push({ id, kind: "ellipsoid", fill, center: q, radii: typeof r === "number" ? [r, r, r] : r })
  }
  ring(id: string, ink: Inlay | string, origin: Point, r: number, thick = 0, axis = 1, start = 0, end = tau) {
    const [x, y, z] = origin
    this.rod(
      id,
      ink,
      sample(max(24, round((end - start) * r * 0.59)), (t) => {
        const a = start + t * (end - start)
        return axis === 1
          ? [x + r * cos(a), y, z + r * sin(a)]
          : axis === 0
            ? [x, y + r * cos(a), z + r * sin(a)]
            : [x + r * cos(a), y + r * sin(a), z]
      }),
      thick,
    )
  }
  row(id: string, x: number, y: number, z: number, pattern: string[], ink: Record<string, string>, axis = 2) {
    this.box(
      id,
      (a, b, c) => ink[pattern[y - b][axis === 2 ? a - x : c - z]],
      [x, y, z],
      [
        x + (axis === 2 ? pattern[0].length - 1 : 0),
        y - pattern.length + 1,
        z + (axis === 2 ? 0 : pattern[0].length - 1),
      ],
      "lamp",
    )
  }
}
