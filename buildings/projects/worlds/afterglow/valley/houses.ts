import type { Fill, Part } from "astra-canvas"
import { Joinery, grain } from "@/shared/lib/joinery.ts"
import { houses } from "./quarter.ts"

const walls = ["chalk", "apricot", "silk", "honey", "porcelain", "chalk", "sand", "silk"]
const shutters = ["green", "wine", "jade", "green", "lacquer", "verdigris", "glaze", "persimmon"]
const flowers = ["rose", "sakura", "peach", "saffron", "wisteria", "coral", "foliage"]

/** 错落的两层瓦盖住每道台阶的竖缝。穿过脊线的小烟囱和老虎窗辨认出每一户。 */
function tiles(
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  style: number,
): string | undefined {
  const u = Math.abs(x), v = Math.abs(z)
  const slope = style % 3 === 0 ? .65 : .88
  const height = Math.floor((w + 2 - u) * slope)
  const patina = [2, 4, 7].includes(style)
  const cap = patina ? "jade" : "tangelo"
  const tile = patina ? "green" : "persimmon"
  const seam = patina ? "glaze" : "wine"
  if (v > d + 2 || u > w + 2) return
  const chimney = Math.max(Math.abs(x + 3), Math.abs(z + d - 4))
  if (chimney <= 1 && y >= height - 1 && y <= w + 5) {
    if (y === w + 5) return chimney === 0 ? "ink" : "copper"
    if (y === w + 4 || y === w + 1) return "stone"
    return "brick"
  }
  const gable = Math.abs(z - 1), cheek = x >= w - 3 && x <= w
  if (cheek && gable <= 2 && y >= height - 1 && y <= 6 - gable && w > 6) {
    if (y > 4 - gable) return x === w ? "edge" : tile
    if (x === w && gable < 2 && y >= 2) return gable ? "amber" : "oak"
    return "chalk"
  }
  if (height === y - 1 && !u) return v % 4 === 0 ? "gold" : cap
  if (y > height) return
  if (y >= height - 1) {
    if (v === d + 2) return y === height ? cap : "silk"
    if (u === w + 2) return seam
    if (v === d + 1) return seam
    if (!u || z % 6 === 0) return cap
    return grain(x, z, 42) < .37 ? tile : patina ? "verdigris" : "terracotta"
  }
  if (v === d && u < w) {
    if (Math.abs(y - 2) + u < 2) return "amber"
    return u < 1 ? "umber" : walls[style]
  }
}

/** 老城每层七格。临街一侧有拱门，转上西墙的折梯就能进上层阁楼。 */
export const villa: Fill = {
  name: "沿街石屋与花窗", preview: "chalk",
  apply({ local: [xx, yy, zz], params: { a, b, floors, style }, seed }) {
    const x = Math.floor(xx), z = Math.floor(zz), y = Math.floor(yy)
    const u = Math.abs(x), v = Math.abs(z), end = b - v, side = a - u
    const edge = Math.min(side, end), post = Math.max(side, end)
    const front = end <= side, along = front ? x : z
    const pane = Math.abs((Math.abs(along) + 2) % 5 - 2)
    const rise = floors * 7
    if (y < 0) {
      if (y === -1 && u < 3 && end === -2) return "ashwood"
      if (y === -1 && edge >= -1) return edge < 1 ? "stone" : "umber"
      if (edge === 0) return y === -2 ? "rock1" : "ash"
      return
    }
    if (y >= rise) return style % 2 === 0 ? tiles(x, y - rise, z, a, b, style) : tiles(z, y - rise, x, b, a, style)
    const t = y % 7, level = Math.floor(y / 7)
    const shutter = shutters[style]
    const door = !level && front && Math.abs(x) <= 1
    if (edge < 0) {
      if (edge < -2) return
      if (y === rise - 1) return edge === -1 ? "oak" : "copper"
      if (edge === -1 && post < 1) return t === 0 || t === 5 ? "silk" : "stone"
      if (post < 1) return
      if (door) {
        if (t < 3) return "air"
        if (t === 5 || t === 4 && edge === -2) return x === 0 ? "ivory" : shutter
        if (t === 3 && edge === -2 && !x) return "amber"
        return
      }
      if (t === 6 && edge === -1) return "stone"
      if (pane === 2 || post === 1) {
        if (edge === -1 && t >= 1 && t <= 4) return shutter
        return
      }
      if (t === 0 && edge === -1) return "umber"
      if (t === 1 && edge === -1) {
        const blossom = grain(x, z, seed + level)
        return blossom > .6 ? "foliage" : flowers[Math.floor(blossom * 10)]
      }
      if (t === 5 && edge === -1 && pane === 0) return "silk"
    } else if (!edge) {
      if (!post) return t % 2 ? "chalk" : "stone"
      if (door && t <= 4 - Math.abs(x)) return "air"
      if (t === 6 || t === 0) return "stone"
      if (pane === 2 || post < 2 || t === 5 && pane) return walls[style]
      if (pane === 0 && t < 5 || t === 3) return "umber"
      return grain(Math.round(along / 5), level, seed) > .31 ? t === 4 ? "flame" : "amber" : "azure"
    } else {
      // 折返梯的上、下两段各占一列，转角处才能留下两格净空。
      const steps = x === 1 - a + level % 2 && v <= 3, stair = level % 2 ? 3 - z : z + 3
      if (steps && level < floors - 1 && t === stair) return "ashwood"
      if (t === 6 && !(steps && level < floors - 1 && stair >= 3)) return edge === 1 ? "keel" : "umber"
      if (edge === 1 && (t === 1 || t === 2) && v === b - 1 && u === a - 1) return "oak"
      if (z === 2 - b && x > -2 && x <= 2) {
        if (!t) return "cherry"
        if (t === 1 && !x) return level % 2 ? "tealMug" : "postcard"
      }
      if (u === 0 && v === 0 && t >= 4) return t === 5 ? "iron" : "amber"
      if (x === a - 1 && v < b - 2 && t < 5) return t % 2 ? "books" : "oak"
      if (!t && x === a - 3 && v <= 2) return level % 2 ? "bluebell" : "velvet"
      return "air"
    }
  },
}

export function dwellings(): Part {
  const g = new Joinery()
  const quarter = g.group("village", undefined, "若有人在家")
  for (const { x, y, z, a, b, floors, style } of houses) {
    const height = floors * 7 + Math.max(a, b) + 13
    quarter.add({
      id: "home-" + x + "-" + z,
      name: ["杂货铺", "裁缝铺", "钟表店", "糖果屋", "山海旅店", "书屋", "面包店", "小邮局"][style],
      kind: "box", fill: "villa", seed: Math.floor(grain(x, z, 35) * 1e6),
      center: [.5, height / 2 - 7, .5], size: [2 * a + 5, height, 2 * b + 5],
      transform: { translate: [x, y, z] }, params: { a, b, floors, style },
    })
  }
  return g.parts[0]
}
