import { defineBuilding, type Sample, type Node } from "astra-canvas"
import { finish, stone } from "../stone.ts"

// 所有标高指铺地的上表面。北殿、桥和观测台同高，镜池再比下院沉两格。
export const upper = 16, lower = 8, pool = 122, wing = 118
export const pondRadius = 49, islandRadius = 37
const oct = (x: number, z: number) => Math.max(x, z, Math.round((x + z) / Math.SQRT2))

function dial(x: number, z: number, night: number) {
  const { tile, shade, lamp, ashlar } = finish(night)
  const r = Math.round(Math.hypot(x, z))
  const theta = Math.atan2(x, z)
  const spoke = Math.abs(Math.sin(4 * theta)) * r / 4
  const tick = Math.abs(Math.sin(24 * theta)) * r / 24
  if (r === 12 || r === 16 || r === 29 || r === 36) return "gold"
  if (r < 12) return tile
  if (r < 29) {
    if (spoke < 0.8) return r % 6 ? "gold" : lamp
    if (spoke * 3 + r < 32) return shade
    if (r === 27 && tick < 0.5) return lamp
    return r < 16 ? "lapis" : ashlar
  }
  if (r < 36) return tick < 0.45 && r <= 32 ? "brass" : "lapis"
  return spoke < 1 ? "gold" : spoke < 5 ? tile : ashlar
}

function terrace({ local, params: { night } }: Sample) {
  const x = Math.abs(Math.floor(local[0])), y = Math.floor(local[1]), z = Math.floor(local[2])
  const { ashlar, bevel, tile, shade, lamp } = finish(night)
  const hall = oct(x, Math.abs(z)) - 54
  const dx = Math.abs(x - wing), dz = Math.abs(z - 11)
  const deck = oct(dx, dz) - 44
  const span = Math.max(54 - x, x - 74, Math.abs(z - 7) - 13)
  const north = Math.min(hall, deck, span)
  const rim = Math.max(26 - z, z - 206, x + z - 277, x - 136, Math.min(x - 115, x + z - 211))
  const edge = Math.min(north, rim)
  const entry = z > 206 && z <= 222 && x <= 32
  if (edge > 0 && !entry) return
  // 三条轴线都用两格宽的踏步，沿桥下把基座剖成通券。
  const stair = x <= 20 && z > 54 && z <= 70
  const sideStair = dx <= 13 && z > 55 && z <= 71
  const top = north <= 0 ? upper - 1 : lower - 1
  const level = entry ? Math.floor((222 - z) / 2)
    : stair ? Math.floor((70 - z) / 2) + lower
    : sideStair ? Math.floor((71 - z) / 2) + lower : top
  if (y > level) return
  if (entry || stair || sideStair) {
    const margin = entry ? 32 - x : stair ? 20 - x : 13 - dx
    if (y < level - 1 && y > 0 && margin > 0) return
    if (margin === 0) return y === level && z % 4 === 1 ? lamp : shade
    if (margin === 1 || margin === 5) return "gold"
    if (margin <= 4) return tile
    return (entry || stair) && x < 6 ? (x === 5 ? "brass" : "slate") : ashlar
  }
  if (span <= 0 && x > 54 && x < 74) {
    const lip = Math.hypot(x - 64, Math.max(0, y - 3))
    if (lip < 8.3) return
    if (y < 13 && lip < 9.5) return "gold"
  }
  const v = Math.abs(z - pool), r = Math.hypot(x, v), ring = Math.round(r)
  if (r <= pondRadius) {
    if (!y) return "slate"
    // 莲灯自带石底和内池，外圈只在精确的圆周外补水。
    if (r <= islandRadius) return y === 3 ? "azure" : undefined
    if (y === 4) return ring === 40 || ring === 47 ? "moon" : (x + v) % 9 === 0 ? "jade" : "azure"
    if (y === 5) return ring === 48 || (ring === 38 && (x + v) % 5 === 0) ? "foam" : "sea"
    return
  }
  if (y < top) {
    // 空腔只留地梁、承重肋和贴面的两层砌石。
    const outside = y < lower ? edge : north
    if (!y) return "slate"
    if (outside < -1 && r > pondRadius + 2 && x % 20 && z % 20) return
    if (y === 1 || y === 6 || y === 13) return "brass"
    if (y === 5 || y === 14) return ashlar
    if ((x + Math.abs(z)) % 10 <= 1) return y === 3 || y === 10 ? lamp : bevel
    return y < lower ? "slate" : shade
  }
  if (north <= 0) {
    if (span <= 0 || (x > 35 && x < 92 && Math.abs(z - 7) < 12)) {
      const t = Math.abs(z - 7)
      if (t === 12 || t === 6) return "gold"
      if (t < 6) return x % 8 === 0 && t === 0 ? lamp : shade
      return ashlar
    }
    if (north >= -1) return !north ? tile : "gold"
    if (hall <= 0) return dial(x, Math.abs(z), night)
    if (deck === -4 || deck === -8) return deck === -4 ? shade : "brass"
    return dial(dx, dz, night)
  }
  if (rim === 0) return (x + z) % 6 === 0 ? lamp : shade
  if (rim === -1 || rim === -5) return "gold"
  if (rim > -5) return ashlar
  if (ring <= 61) {
    const a = Math.atan2(x, v)
    const point = Math.abs(Math.sin(8 * a)) * r / 8
    const mark = Math.abs(Math.sin(32 * a)) * r / 32
    if (ring === 50 || ring === 57 || ring === 61) return "gold"
    if (ring === 51) return tile
    if (ring < 57) return mark < 0.5 ? (point < 1 ? lamp : "brass") : "lapis"
    return ashlar
  }
  // 子午线与斜交的八芒星拼花，在门前让出一条深色御道。
  const meridian = Math.min(Math.abs(x - 6), Math.abs(x - 21), Math.abs(x - 82), Math.abs(v - 38))
  if (!meridian) return (x + v) % 16 ? "gold" : lamp
  if (meridian === 1) return shade
  if (x < 6) return "lapis"
  const u = Math.abs((x % 24) - 12), w = Math.abs((v % 24) - 12)
  const star = Math.max(u, w) + 2 * Math.min(u, w)
  if (star < 2) return "gold"
  if (star < 7) return ashlar
  if (u + w === 12) return bevel
  if (u + w === 11) return tile
  return (u + w < 11) ? "slate" : "ink"
}

export default defineBuilding({
  name: "天衡 · 水镜与子午台",
  environment: "ink",
  params: { night: 0 },
  palette: stone,
  fills: {
    paving: { name: "八方石台、双桥、镜池与星盘", preview: "slate", apply: terrace },
    rail: {
      name: "望柱与桥灯", preview: "jade",
      apply({ local, params: { night } }) {
        const x = Math.abs(Math.floor(local[0])), h = Math.floor(local[1]) - upper
        const { ashlar, tile, lamp } = finish(night)
        const post = Math.abs(x - 64) % 8 < 2
        if (post) return h === 4 ? lamp : h === 3 ? "gold" : ashlar
        if (h < 3) return h === 2 ? "gold" : tile
      },
    },
  },
  build({ params: { night } }) {
    const nodes: Node[] = [
      { id: "north", kind: "box", fill: "paving", size: [325, upper, 126], center: [0.5, upper / 2, 9], params: { night } },
      { id: "south", kind: "box", fill: "paving", size: [273, lower, 151], center: [0.5, lower / 2, 147.5], params: { night } },
    ]
    for (const x of [-64, 64]) for (const z of [-5, 19]) {
      nodes.push({
        id: "rail-" + x + "-" + z, kind: "box", size: [19, 5, 3],
        center: [x + 0.5, upper + 2.5, z + 0.5], fill: "rail", params: { night },
      })
    }
    return nodes
  },
})
