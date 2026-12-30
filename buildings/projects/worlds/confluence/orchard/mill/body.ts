import type { Palette, Sample } from "astra-canvas"

export const timber: Palette = {
  sill: { name: "胡桃木", color: "#5d3421", pattern: "plank" },
  brace: { name: "乌木檩", color: "#402735", pattern: "plank" },
  weather: { name: "旧板", color: "#9f5b34", pattern: "plank" },
  shingle: { name: "栎木皮", color: "#b37546", pattern: "plank" },
  pecan: { name: "山核桃", color: "#8f4e33", pattern: "plank" },
  maple: { name: "槭木", color: "#d39255", pattern: "plank" },
  tallow: { name: "亚麻油白漆", color: "#ffefd2" },
  basalt: { name: "塔脚", color: "#6b6361", pattern: "brick" },
  wall: { name: "砂灰", color: "#9f9183", pattern: "brick" },
  pale: { name: "石灰石", color: "#c5b8a2", texture: 0.34 },
  casement: { name: "蜂蜜玻璃", color: "#f0a649", pattern: "glass", opacity: 0.78, glow: 0.38 },
  blue: { name: "暗窗", color: "#32414d", pattern: "glass", opacity: 0.6 },
  chalk: { name: "白石栏", color: "#f3dec6", shape: "fence" },
  brass: { name: "黄铜钉", color: "#e0a54f", pattern: "metal" },
  iron: { name: "锻铁", color: "#363141", pattern: "metal" },
  lit: { name: "油灯", color: "#ffce6e", glow: 0.92 },
  rung: { name: "登楼梯", color: "#d6994a" },
  needles: { name: "青藤", color: "#4b7b2f", pattern: "leaf" },
  tips: { name: "新梢", color: "#a0b93d", pattern: "leaf" },
  rose: { name: "蔷薇", color: "#ff8074", pattern: "leaf" },
  grain: { name: "麦捆", color: "#e6ac3d", texture: 0.28 },
  cask: { name: "面粉桶", color: "#a46a40", pattern: "plank" },
  sheet: { name: "水轮清流", color: "#5ccfcf", pattern: "water", opacity: 0.86 },
  froth: { name: "水轮飞沫", color: "#e0f8f7", pattern: "water" },
  wake: { name: "水轮涟漪", color: "#adf2e8", pattern: "water" },
}

function facets(local: Sample["local"]) {
  const [x, y, z] = local.map(Math.floor)
  const a = Math.max(Math.abs(x), Math.abs(z))
  const b = Math.min(Math.abs(x), Math.abs(z))
  const diag = (a + b) * Math.SQRT1_2
  const along = a >= diag ? b : (a - b) * Math.SQRT1_2
  const r = Math.round(Math.max(a, diag))
  return { x, y, z, along, r, post: Math.abs(a - diag) < 0.72, face: a >= diag }
}

// 八个结构面和收分逐层对齐；窗、主桅和外廊都借同一根中线。
export function shell({ local, random }: Sample) {
  const { x, y, z, along, r, post, face } = facets(local)
  if (y < 0) {
    if (r > 16 || r < 13) return
    return y === -1 || random() > 0.65 ? "basalt" : "wall"
  }
  const foot = y < 18
  const radius = foot ? 15 : Math.round(15 - (y - 18) * 0.154)
  const edge = radius - r
  if (y === 0 && r <= 16) return r > 13 ? "pale" : !(x % 5) ? "weather" : "maple"
  if (y === 18 && r <= 20) return r === 20 ? "tallow" : r >= 18 ? "weather" : "shingle"
  if (r === 20 && y > 18 && y <= 21) {
    // 南栏略低，叶端垂直经过时仍有净空。
    const top = z === 20 ? 20 : 21
    if (y > top) return
    if (y === top) return post || along < 0.6 ? "tallow" : "shingle"
    if (post || along < 0.6) return "tallow"
    return "chalk"
  }
  if (edge < -1) {
    if (foot && y >= 10 && (post || along < 0.5)) {
      if (r <= 19 && y === 17) return "sill"
      if (Math.abs(r - y - 3) < 1.5 && r <= 19) return "brace"
    }
    return
  }
  if (y === 30 || y === 42 || y === 52) {
    if (edge < 0) return post ? "brace" : "sill"
    if (edge === 0) return post || along < 0.6 ? "brass" : "pecan"
    return z % 5 === 0 ? "sill" : "shingle"
  }
  const passage = face && along <= 2 && (Math.abs(x) > Math.abs(z) ? x > 0 : z < 0 || y >= 19)
  if (passage && ((y <= 7 && x > 0) || (y <= 6 && z < 0) || (y > 18 && y <= 24))) return
  if (edge > 1) {
    if (y === 17 && (Math.abs(x) === 6 || Math.abs(z) === 6)) return "sill"
    if (y % 12 === 5 && Math.abs(z) === 5) return "sill"
    return
  }
  if (passage && (y === 8 || y === 25)) return "sill"
  if (foot && face && along === 3 && y <= 8 && (Math.abs(x) > Math.abs(z) ? x > 0 : z < 0)) return "brace"
  const sill = y >= 43 ? 44 : y >= 31 ? 33 : y >= 19 ? 20 : 5
  const h = y - sill
  if (h >= 0 && h <= 6 && along < 2.6 && face && !(passage && sill <= 20)) {
    if (h === 0 || h === 6 || along > 1.5) return edge <= 0 ? "tallow" : "brace"
    if (edge < 0) return
    if (edge === 0 && (along < 0.5 || h === 3)) return "maple"
    if (edge === 1) return h === 2 && along === 1 && z > 0 ? "lit" : undefined
    return z > 0 || x < 0 ? "casement" : "blue"
  }
  if (foot) {
    if (post) return y <= 2 ? "basalt" : "sill"
    if (y === 2 || y === 15) return edge < 0 ? "basalt" : "wall"
    if (y >= 16) return edge < 0 ? "brace" : "weather"
    if (edge < 0) return
    return random() < 0.21 ? "pale" : random(1) < 0.25 ? "basalt" : "wall"
  }
  if (post) return edge <= 0 ? "brace" : "sill"
  if (edge < 0) return
  if (y % 3 === 0) return "pecan"
  const board = Math.sin(Math.floor((x * 2 + z + 5 * Math.floor(y / 3)) / 7) * 7 + y * 0.05)
  return board < -0.6 ? "weather" : board < 0.35 ? "shingle" : "maple"
}

export function bonnet({ local, random }: Sample) {
  const [x, y, z] = local.map(Math.floor)
  const t = (y - 53) / 14
  const r = Math.hypot(x, z * 0.87)
  const radius = 13.3 * Math.sqrt(Math.max(0, 1 - t * t))
  const edge = radius - r
  if (edge < 0 || (edge >= 2.5 && t < 0.85)) return
  if (y === 53) return "sill"
  if (y === 54) return "brass"
  if (Math.abs(Math.sin(Math.atan2(x, z * 0.87) * 4)) * r < 3 || y % 3 === 0) return "brace"
  if (edge > 1.5) return "sill"
  return random() < 0.32 ? "pecan" : "sill"
}
