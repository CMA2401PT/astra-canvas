import type { Palette } from "astra-canvas"
import { curve } from "./forms.ts"

// 高湖最后一格在 157，高于湖面的方块从 158 开始。
// 正面水线在掌缘内收。七条瀑布的源点与湖岸共用一条曲线。
const north = [-65, -65, -64, -63, -63, -64, -64, -63, -62, -61, -60, -59, -56, -53, -49, -35, 0]
const south = [71, 68, 68, 76, 77, 81, 84, 81, 80, 79, 75, 69, 65, 63, 57, 42, 0]
const shores = south.map((front, i) => [north[i], front])
export function waterline(x: number) {
  const [back, front] = curve(shores, Math.abs(x) / 8)
  return { back, front }
}

export const waters: Palette = {
  canyon: { name: "湖底", color: "#105a76", pattern: "water", texture: 0.11 },
  clear: { name: "深碧", color: "#0b8194", pattern: "water", texture: 0.13 },
  jade: { name: "碧潭", color: "#0da9b2", pattern: "water", texture: 0.1 },
  blue: { name: "孔雀蓝", color: "#25c6c9", pattern: "water", texture: 0.1 },
  aqua: { name: "浅滩", color: "#6adfdc", pattern: "water", texture: 0.08 },
  mist: { name: "水雾", color: "#b4e9e5", texture: 0.11 },
  foam: { name: "白浪", color: "#d5f9f1", texture: 0.08 },
  glint: { name: "日光", color: "#fffce7", texture: 0.07, glow: 0.21 },
  star: { name: "水星", color: "#d6fff9", glow: 0.51 },
}
