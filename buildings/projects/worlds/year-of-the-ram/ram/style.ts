import type { Camera, Leaf, Palette, Point } from "astra-canvas"

export const fleece: Palette = {
  moon: { name: "珠光", color: "#fff7ee", pattern: "tile", texture: 0.18, glow: 0.34 },
  snow: { name: "素雪", color: "#fffaf8", pattern: "grain", texture: 0.35, glow: 0.12 },
  wool: { name: "细绒", color: "#eadfe3", pattern: "grain", texture: 0.42, glow: 0.09 },
  shell: { name: "贝白", color: "#ded2d0", pattern: "grain", texture: 0.3 },
  shade: { name: "藕影", color: "#c6b4bd", pattern: "tile", texture: 0.13 },
}

export const gilding: Palette = {
  blaze: { name: "明金", color: "#fff091", pattern: "glass", texture: 0.27, glow: 0.94 },
  amber: { name: "金霞", color: "#ffb83c", pattern: "grain", texture: 0.25, glow: 0.58 },
  gilt: { name: "鎏金", color: "#ffc539", pattern: "metal", texture: 0.52, glow: 0.27 },
  ore: { name: "蜜金", color: "#e79a27", pattern: "grain", texture: 0.23, glow: 0.15 },
  honey: { name: "沉香", color: "#bb6222", pattern: "metal", texture: 0.33, glow: 0.08 },
  bronze: { name: "赭金", color: "#854321", pattern: "metal", texture: 0.18 },
}

export function oval(id: string, fill: string, at: Point, radii: Point, rotate?: Point): Leaf {
  return { id, kind: "ellipsoid", fill, center: [0, 0, 0], radii, transform: { translate: at, rotate } }
}

export function stroke(id: string, fill: string, points: Point[], radius: number, smooth = false): Leaf {
  return { id, kind: "line", fill, points, radius, smooth }
}

export function view(id: string, name: string, eye: Point, target: Point, ortho?: number, fov = 41): Camera {
  return { id, name, eye, target, fov, ortho, rect: [0, 0, 1, 1], avoidPanels: true }
}
