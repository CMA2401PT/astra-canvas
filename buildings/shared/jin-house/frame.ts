import type { Sample } from "astra-canvas"

// 匾额五格字，避免缩小整张字帖时丢掉一笔。
const script: Record<string, string[]> = {
  山: ["..#..", "#.#.#", "#.#.#", "#.#.#", "#####"],
  月: [".####", ".#..#", ".####", ".#..#", "#..##"],
  日: ["#####", "#...#", "#####", "#...#", "#####"],
  大: ["..#..", "#####", "..#..", ".#.#.", "#...#"],
  米: ["#.#.#", "..#..", "#####", ".###.", "#.#.#"],
  田: ["#####", "#.#.#", "#####", "#.#.#", "#####"],
  木: ["..#..", "#####", ".###.", "#.#.#", "..#.."],
  三: ["#####", ".....", ".###.", ".....", "#####"],
  井: [".#.#.", "#####", ".#.#.", "#####", ".#.#."],
  水: ["..#..", "###.#", ".###.", "#.#.#", ".##.."],
}
export const shops = ["大米", "三井", "山田", "山木", "山月", "日月"]
export const inns = ["山月", "月山", "日月", "三山", "山水", "木月"]

export function plaque({ local, params: { kind, sign } }: Sample) {
  const x = Math.floor(local[0]),
    y = Math.floor(local[1])
  if (!y || y === 6 || Math.abs(x) === 6) return Math.abs(x) === 6 && y % 6 === 0 ? "gold" : "bronze"
  const name = (kind === 1 ? shops : inns)[sign]
  const letter = name[+(x > 0)]
  if (script[letter][5 - y][x < 0 ? x + 5 : x - 1] === "#") return "light"
  return "ink"
}

export function frame({ local, params: p }: Sample) {
  const { a, b, h, level, last, wing, kind, bay, timber, opening } = p
  const x = Math.floor(local[0]),
    y = Math.floor(local[1]),
    z = Math.floor(local[2])
  const s = Math.abs(x),
    t = Math.abs(z)
  const edge = Math.min(a - s, b - t),
    under = h - 1 - y
  const along = b - t <= a - s
  const u = along ? s : t,
    span = along ? a : b
  const post = u === span || (u % bay === 0 && span - u >= 3)
  const front = z >= b
  const gate = (front && (s <= 1 || Math.abs(x - opening) <= 1)) || (wing && z === -b && s <= 1)
  const stairs = !wing && x === -3 && z === 1 - b
  const column = timber === 0 ? "ebony" : "vermilion"
  if (!y) {
    if (stairs && level) return "ladder"
    if (edge < 0) {
      if (z > b && z <= b + 2 && s <= a) return z === b + 2 ? "stone" : "plank"
      if (level && edge === -1) return "beam"
      if (!level && edge === -1 && post) return "stoneHalf"
      return
    }
    return edge ? "plank" : "stone"
  }
  if (stairs && !last) return "ladder"
  if (edge >= 1) {
    if (under === 0 && (x % bay === 0 || !z)) return "beam"
    if (under === 1 && !z && s === bay && s < a) return "light"
    // 背墙留出登楼木梯；堂内正中三格从街面一直通到后堂。
    if (s <= 1) return
    if (z === 1 - b && x >= 2 && x < a - 1) {
      if (y === 1) return "chest"
      if (y === 2 || y === 3) return kind === 1 && !level ? (x % 3 ? "cloth" : "wares") : "books"
      if (y === 4) return "counter"
    }
    if (wing) return
    if (level && kind !== 1 && (x === 3 || x === 4) && z === 2 - b && y === 1) return "pillow"
    if (level && kind !== 1 && (x === 3 || x === 4) && z === 3 - b && y === 1) return "bed"
    if (s > a - 6 && s <= a - 2 && z === 1) {
      if (y === 1) return kind === 1 ? "chest" : "counter"
      if (y === 2 && s === a - 3) return kind === 1 ? "wares" : "pot"
    }
    if (y === 1 && s === a - 4 && (z === 0 || z === 2) && kind !== 1) return "bench"
    if (y === 1 && Math.abs(x) < a - 2 && z === -1) return "mat"
    return
  }
  if (gate && y <= 4 && (!level || z < b + 2)) return
  if (edge === 0) {
    if (z === -b && x === -3) return "beam"
    if (under < 2 || y === 1) return under === 1 && !post ? "cedar" : y === 1 ? "stone" : "beam"
    if (front && s === 2) return "vermilion"
    if (post) return column
    if (front && s <= 2) return "cedar"
    if (y === 2 || under === 2) return timber === 1 ? "vermilion" : "paper"
    if (u % bay === 1 || u % bay === bay - 1) return "paper"
    return y === 3 || under === 3 ? "honey" : "amber"
  }
  if (!under && edge >= -2) return edge === -1 ? "ebony" : u % 2 ? "cedar" : "beam"
  if (under === 1 && edge >= -2 && post) return edge === -2 ? "gold" : "vermilion"
  if (front && z === b + 2 && (s === a || (s === 3 && !wing))) {
    if (y === 1) return "stone"
    if (under === 2 || y === 2) return "honey"
    return "vermilion"
  }
  if (front && level && z === b + 2 && s < a && y <= 2) return y === 1 ? "rail" : "cap"
  if (edge !== -1 || u > span) return
  if (post || (front && s <= 2)) return
  if (y === 2) return "beam"
  if (y === 3 && !level && u % bay === 2 && span > 6) return "leaf"
  if (under === 2) return "beam"
  if (under > 2 && y > 2 && u % bay >= 2 && u % bay < bay - 1) return "screen"
}
