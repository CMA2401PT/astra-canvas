import type { Part } from "astra-canvas"
import { palette } from "./colors.ts"

// 以格子为中心的底图。几何运算在整数索引上进行，从而使相邻片区共用同一条边。
export const x0 = -265,
  x1 = -175,
  z0 = -545,
  z1 = -365,
  high = 120
export const width = x1 - x0 + 1,
  depth = z1 - z0 + 1,
  plane = width * depth
export const count = plane * high
export const at = (x: number, y: number, z: number) => x - x0 + width * (z - z0) + plane * y
export const keys = ["", "air", ...Object.keys(palette)]
const ids = Object.fromEntries(keys.map((key, n) => [key, n]))
if (keys.length > 256) throw Error("冰洞材质索引需要扩展到 16 位")
export const inside = (x: number, y: number, z: number) =>
  x >= x0 && x <= x1 && y >= 0 && y < high && z >= z0 && z <= z1

export class Section {
  readonly cells = new Uint8Array(count)

  set(x: number, y: number, z: number, key: string) {
    if (!inside(x, y, z)) return
    this.cells[at(x, y, z)] = ids[key]
  }

  get(x: number, y: number, z: number) {
    return inside(x, y, z) ? keys[this.cells[at(x, y, z)]] : ""
  }

  // 细分为有实际命中的小格，只留下岩壳、晶簇或植物所在的高度带。
  parts(fill: string) {
    const chunks = new Map<
      string,
      { left: number; right: number; top: number; low: number; back: number; front: number }
    >()
    for (let k = 0; k < count; k++) {
      if (!this.cells[k]) continue
      const y = Math.floor(k / plane),
        z = Math.floor((k % plane) / width) + z0,
        x = (k % width) + x0
      const id = fill + "-" + ((x - x0) >> 4) + "-" + (y >> 4) + "-" + ((z - z0) >> 4)
      const c = chunks.get(id)
      if (!c) chunks.set(id, { left: x, right: x, low: y, top: y, back: z, front: z })
      else {
        c.left = Math.min(c.left, x)
        c.right = Math.max(c.right, x)
        c.low = Math.min(c.low, y)
        c.top = Math.max(c.top, y)
        c.back = Math.min(c.back, z)
        c.front = Math.max(c.front, z)
      }
    }
    const result: Part[] = []
    for (const [id, c] of chunks) {
      const { left, right, low, top, back, front } = c
      result.push({
        id,
        kind: "box",
        fill,
        center: [(left + right + 1) / 2, (low + top + 1) / 2, (back + front + 1) / 2],
        size: [right - left + 1, top - low + 1, front - back + 1],
      })
    }
    return result
  }
}
