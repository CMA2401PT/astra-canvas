import type { Sample } from "astra-canvas"
import { cells } from "../joinery.ts"

export const trades = ["茶", "果", "匠", "灯", "文", "丝", "乐"]

// 临街门宽五格，后门宽三格。西侧双人梯沿后墙拐一次弯，每级升半格。
// 梯口留足头顶净空，上层沿内侧设栏。
function stairs(x: number, z: number, a: number, b: number) {
  const bend = Math.min(12, b * 2 - 4)
  if (x < 1 - a || z < 1 - b) return 0
  if (x <= 2 - a && z <= b - 2 && z <= bend + 2 - b) return Math.min(bend, bend + 3 - b - z)
  if (z <= 2 - b) {
    const n = bend + x + a - 2
    return n < 18 ? n : 0
  }
  return 0
}

function furniture(x: number, y: number, z: number, a: number, b: number, kind: number, floor: number) {
  const u = Math.abs(x)
  const service = !floor && kind
  const shelf = z === 1 - b && x >= 2 && x < a - 1
  if (shelf) {
    if (y === 1) return "crate"
    if (y === 4 || y === 6) return "wood"
    if (y === 5 && x % 3 === 0) return "wick"
    if (y > 5) return
    if (service === 1) return x % 2 ? "bundle" : y === 2 ? "garnish" : "lime"
    if (service === 2) return y === 2 ? "smith" : "blast"
    if (service === 3) return y === 3 ? "wick" : "crimson"
    if (service === 5) return ["ribbon", "petal", "scarlet", "cream"][(x + 3 * y) % 4]
    return "book"
  }
  if (z === 0 && x < 0 && !floor && y === 1) {
    if (x === -4) return "ender"
    if (x === -3) return "crate"
  }
  // 符文桌上方留空，后侧及两臂共有十八格书架，坐在桌前能看见过街灯。
  if (service === 4 && u === x) {
    const d = Math.abs(x - 4), t = Math.abs(z)
    if (!d && !t && y === 1) return "spell"
    if (y <= 2 && ((t === 2 && d <= 2) || (t < 2 && x === 6))) return "book"
    if (y === 3 && t === 2 && x === 6) return "candle"
    return
  }
  if (service === 2 && x > 0) {
    if (x === 3 && y === 1 && Math.abs(z) <= 2) return ["anvil", "bench", "smith", "cutter", "blast"][z + 2]
    if (x === a - 1 && Math.abs(z) < 3 && y < 3) return y === 1 ? "furnace" : "wick"
    if (x === 5 && !z && y >= 6) return y === 6 ? "flame" : "chain"
    return
  }
  if (service === 5 && x >= 3 && Math.abs(z) <= 2 && x <= 4) {
    if (y === 1) return !z ? "loom" : "wood"
    if (y === 2 && z && x === 4) return z < 0 ? "ribbon" : "scarlet"
    return
  }
  if (service === 6 && x >= 3 && x <= 5 && Math.abs(z) <= 1) {
    if (y === 1 && !z) return x === 3 ? "record" : "note"
    return
  }
  if (service === 3 && x === 4 && !z) {
    if (y >= 5) return "chain"
    if (y >= 2) return ["tassel", "flame", "scarlet"][y - 2]
    return "bench"
  }
  if (x > 0 && !floor && z === 3 - b && x >= 3 && x <= 6 && y === 1) {
    return ["stove", "bench", "tea", "kettle"][x - 3]
  }
  if (x < 0 && z <= 3 - b) return
  if (u === 4 && (z === -2 || z === 2)) {
    if (y === 1) return "carve"
    if (y === 2) return z > 0 ? "jug" : "cake"
  }
  if ((u === 3 || u === 5) && (z === 2 || z === -2) && y === 1) return "seat"
  if (u === 4 && z === b - 1 && y <= 2) return y === 1 ? "wood" : floor ? "lotus" : "floret"
}

export function interior(p: Sample) {
  const [x, y, z] = cells(p)
  const { a, b, floor, top, trade } = p.params
  const u = Math.abs(x), v = Math.abs(z)
  const edge = Math.min(a - u, b - v)
  const left = x + a, back = z + b
  const column = x === a || x === -a || u === 3
  if (edge >= 1) {
    const n = stairs(x, z, a, b)
    if (y === 0) {
      if (floor && n >= 11) return n === 17 ? "plank" : undefined
      if (u <= 1 && v <= b - 1) return (z % 4 || u) ? (trade % 2 ? "ribbon" : "crimson") : "brocade"
      if (u === 2 && v <= b - 2) return v === b - 2 ? "wick" : "bamboo"
      if (!x || !z || u === a - 1 || v === b - 1) return "cedar"
      return "wood"
    }
    if (floor && y === 1 && ((left === 3 && back <= 5 && back >= 3) || (back === 3 && left >= 4 && left <= 6))) {
      return "rail"
    }
    if (n && !top) {
      const h = Math.ceil(n / 2)
      if (y === h) return n % 2 ? (n < 17 ? "plank" : undefined) : "wood"
      if (y === h - 1 || (left === 1 && (back === 1 || back === 5) && y < h)) return "beam"
      if (n > 7) return
    }
    if (y >= 7 && (u === 3 || !z)) return (u === 3 && !z) ? "gold" : y === 8 ? "beam" : "cedar"
    if (y === 8 && (!u || v === 3)) return "case"
    if (y >= 5 && u === 3 && v === 3) return y === 5 ? "pendant" : y === 7 ? "beam" : "chain"
    // 两层的后墙梯口上下投影一致，台柜不伸进楼梯。
    if (n || (left <= 4 && back <= 4)) return
    return furniture(x, y, z, a, b, trade, floor)
  }
  const axial = b - v <= a - u
  const t = axial ? u : v
  const bay = axial ? (column ? 0 : 1) : (v === b || !z ? 0 : 1)
  const gate = !floor && axial && (u <= (z > 0 ? 2 : 1))
  if (gate && y <= 5 && y > 0) return
  if (!edge) {
    if (!y) return gate ? "bamboo" : floor ? "beam" : "stone"
    if (!bay) return y === 1 ? (floor ? "gold" : "ring") : y === 6 ? "gold" : "jamb"
    if (y >= 7) return y === 8 ? "beam" : "cedar"
    if (y === 1 || y === 6 || (axial && u < 3 && !floor)) return "plum"
    const line = (axial ? t - 3 : t) % 3
    if (y === 2 || y === 5) return line ? "light" : "bamboo"
    return line ? (trade % 2 ? "amberWindow" : "paperWindow") : "flame"
  }
  if (u <= a + 1 && v <= b + 1 && !y) return floor ? "case" : "ash"
  if (edge >= -2 && y === 8) return t % 2 ? "beam" : "carve"
  if (edge >= -2 && y === 7 && !bay) return "gold"
  if (edge !== -1 || u > a + +!axial || v > b + +axial) return
  if (y === 6 && !bay) return "jamb"
  if (y === 1) return "beam"
  if (y === 2) return bay ? "step" : "gold"
  if (y === 5 && bay) return "carve"
  if (y === 3 || y === 4) return bay ? (t % 3 ? "screen" : "copper") : "cedar"
  if (y === 6) return t % 2 ? "case" : "cedar"
}
