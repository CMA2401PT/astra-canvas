import type { Part, Palette, Point } from "astra-canvas"

// 共享的冷暖色阶。塔楼的深色玻璃在远处是实色，真正半透的玻璃留给近景穹顶。
const swatches = {
  bayIvory: { name: "象牙石", color: "#f6e6cb", texture: 0.09, pattern: "tile" },
  bayLinen: { name: "浅麻石", color: "#d9c7af", texture: 0.15, pattern: "brick" },
  bayTea: { name: "茶铜", color: "#ab7153", texture: 0.13, pattern: "metal" },
  bayOak: { name: "白橡木", color: "#d7a570", texture: 0.26, pattern: "plank" },
  bayFrost: { name: "雾银", color: "#adc1d0", texture: 0.1, pattern: "metal" },
  bayZinc: { name: "钛锌", color: "#637990", texture: 0.1, pattern: "metal" },
  bayLead: { name: "深铅", color: "#24364a", texture: 0.11, pattern: "metal" },
  bayMarine: { name: "海军蓝", color: "#152b43", pattern: "glass" },
  bayBlue: { name: "靛蓝镜", color: "#245278", pattern: "glass" },
  bayMist: { name: "晨雾镜", color: "#477a9e", pattern: "glass" },
  baySky: { name: "浅蓝镜", color: "#81b4cd", pattern: "glass" },
  bayPool: { name: "孔雀蓝", color: "#246275", pattern: "glass" },
  bayTurq: { name: "松石镜", color: "#42909d", pattern: "glass" },
  bayJade: { name: "琉璃瓦", color: "#1f7972", texture: 0.12, pattern: "tile" },
  bayMint: { name: "青釉", color: "#6bb7aa", texture: 0.08, pattern: "tile" },
  bayAmber: { name: "暖色窗", color: "#ffcd85", glow: 0.3 },
  bayLight: { name: "透光灯箱", color: "#fff2d5", glow: 0.7 },
  bayCoral: { name: "朱漆", color: "#dc5149", texture: 0.15 },
  bayRoad: { name: "沥青", color: "#394251", texture: 0.32 },
  bayWalk: { name: "步道", color: "#c5c0ba", texture: 0.1, pattern: "tile" },
  bayLawns: { name: "滨海草坪", color: "#75a563", texture: 0.33, pattern: "leaf" },
} satisfies Palette

export function colors(...keys: (keyof typeof swatches)[]): Palette {
  return Object.fromEntries(keys.map((k) => [k, swatches[k]]))
}

export const TAU = Math.PI * 2
export const limit = (n: number, min: number, max: number) => Math.max(min, Math.min(max, Math.round(n)))
export function box(id: string, center: Point, size: Point, fill: string, params?: Record<string, number>): Part {
  return { id, kind: "box", center, size, fill, params }
}
export function disc(
  id: string,
  y: number,
  radius: number,
  height: number,
  fill: string,
  params?: Record<string, number>,
): Part {
  return { id, kind: "cylinder", center: [0, y + height / 2, 0], radius, height, fill, params }
}
export function arc(id: string, y: number, radius: number, tube: number, fill: string): Part {
  return { id, kind: "ring", center: [0, y, 0], radius, tube, fill }
}
export function polar(a: number, r: number, y: number): Point {
  return [Math.sin(a) * r, y, Math.cos(a) * r]
}
