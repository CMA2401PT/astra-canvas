import { type FloorPlate, type Sample } from "astra-canvas"
import { mass, pitch } from "./plan.ts"

// 主墙、石线、门窗框、窗玻璃、檐口。同一条街重复其中一两种材质。
export const schemes = [
  ["brick", "limestone", "ebony", "jade", "patina"],
  ["sandstone", "porcelain", "wood", "amber", "clay"],
  ["celadon", "marble", "graphite", "curtain", "clinker"],
  ["limestone", "sandstone", "bronze", "jade", "patina"],
  ["claret", "granite", "ebony", "amber", "clay"],
  ["marble", "tile", "slate", "curtain", "lapis"],
]

// 每个叶节点采样时共用一份参数对象。只保留刚访问的这栋楼，切换种子或尺寸后重建。
// 不依赖实例 ID 或 build() 执行顺序，同一份规则也能独立采样任意楼层。
let last: Sample["params"] | undefined,
  key = "",
  plates: FloorPlate[] = []
function geometry(p: Sample["params"]) {
  if (p !== last) {
    const k = [p.houseSeed, p.width, p.depth, p.floors, p.form].join("/")
    if (k !== key) {
      plates = mass(p.houseSeed, p.width, p.depth, p.floors, p.form).plates
      key = k
    }
    last = p
  }
  return plates
}

const mod = (a: number, n: number) => ((a % n) + n) % n

export function shell({ params: p, local }: Sample) {
  const x = Math.floor(local[0]),
    h = Math.floor(local[1]),
    z = Math.floor(local[2])
  const { level: i, stage, style, links, bay, tone } = p,
    levels = geometry(p)
  const plate = levels[i],
    below = levels[i - 1]
  const [wall, trim, frame, pane, cap] = schemes[tone]
  const edge = plate?.inset(x, z) ?? -1
  const passage = i === 1 ? links & (x < 0 ? 1 : 2) : i > 1 && i === (x < 0 ? p.west : p.east)
  if (passage && z >= 2 && z <= 4 && h >= 1 && h < 5) return
  if (stage === 1) return !h && edge >= 0 ? (edge ? "silver" : "limestone") : undefined
  if (edge < 0) {
    if (!below?.inside(x, z)) return
    // 退层留下的屋面和天台。花池与石栏只在下层实有的外沿生长。
    const rim = below.inset(x, z)
    const garden = mod(3 * x + 7 * z + i + p.houseSeed, 11)
    if (!h) return rim === 0 ? trim : rim === 1 ? cap : "silver"
    if (!rim && h === 1) return (x + z) % 5 ? "lattice" : wall
    if (!plate && rim === 2 && garden < 7 && h <= 2) return h === 1 ? "moss" : "spruce"
    if (rim === 1 && h === 1 && garden < 5) return "pine"
    return
  }
  if (!h) {
    if (i && p.interiors && x >= -4 && x < 0 && z >= -4 && z <= 0) return
    if (edge === 0) return !i ? "slate" : style === 1 ? wall : trim
    if (edge === 1) return frame
    return !i || p.kind === 3 ? (mod(x + z, 7) ? "marble" : "tile") : p.kind === 0 ? "birch" : "oak"
  }
  if (edge >= 2) return

  // 首层入口向南；连廊在二层横向穿过两个墙皮。
  if (!i && z > 0 && x >= 0 && x <= 1 && h < 5) return
  const front = !(plate.side(x, z) % 2)
  const s = front ? x : z
  const offset = mod(s + Math.floor(bay / 2), bay)
  const axis = offset === 0,
    flank = offset === 1 || offset === bay - 1
  const lit = mod(
    Math.floor((s + Math.floor(bay / 2)) / bay) * 7 + i * 11 + plate.side(x, z) * 5 + p.houseSeed,
    17,
  )
  const top = i === p.floors - 1
  if (edge === 1) {
    if (axis || h === 5) return frame
    if (h === 1 && i && style !== 1) return wall
    if (h === 4 && lit < 4) return "light"
    return lit < 3 ? "amber" : pane
  }
  if (!i) {
    if (h === 5) return cap
    if (axis || (front && z > 0 && (x === -1 || x === 2))) return h === 1 || h === 4 ? trim : frame
    if (h === 4 && flank) return "brass"
    if (h === 1) return wall
    return
  }
  if (top && h === 5) return cap
  switch (style) {
    case 0: // 弧拱、窗台、交替的小花箱
      if (axis) return h === 4 ? trim : wall
      if (h === 5) return wall
      if (h === 4 && flank) return trim
      if (h === 1) return trim
      if (h === 2 && lit <= 4) return flank ? "pine" : "leaf"
      return
    case 1: // 竖向通长壁柱
      if (axis) return trim
      if (offset === 1) return h === 1 && i % 3 === 0 ? "brass" : wall
      if (h === 1) return frame
      if (h === 5 && top) return trim
      return
    case 2: // 横向带窗，嵌色腰线
      if (h === 1) return wall
      if (h === 5) return i % 3 === 0 ? cap : trim
      if (axis && lit % 3 === 0) return frame
      return
    default: // 半开放的格栅与阳台
      if (axis) return wall
      if (h === 5) return frame
      if (h === 1) return lit < 3 ? "pine" : lit < 9 ? "lattice" : trim
      if (h === 4 && flank) return lit < 5 ? "lantern" : cap
      if (i % 2 && offset === 2 && bay > 4) return "baluster"
  }
}

export function awning({ local: [u, v, w], params: { tone } }: Sample) {
  const y = Math.floor(v),
    z = Math.floor(w),
    x = Math.floor(u)
  const [wall, trim, , , cap] = schemes[tone]
  if (y === (z < 2 ? 1 : 0)) return mod(x, 4) < 2 ? trim : cap
  if (!y && !z) return x % 4 ? wall : "light"
}

// 塔冠取同一套色板，可长出钟楼、阶梯式尖顶、铜水塔或折板机房。
export function crown({ local: [u, v, w], params: { tone, crown } }: Sample) {
  const [wall, trim, frame, pane, cap] = schemes[tone]
  const x = Math.abs(u),
    z = Math.abs(w),
    r = Math.max(x, z),
    h = Math.floor(v)
  const face = Math.abs(x - z) > 0 && (x > z ? w : u)
  if (crown === 0) {
    if (h === 0 && r < 6) return frame
    if (h < 9 && r < 5) {
      if (r < 4) return
      if (h === 0 || h === 8 || Math.min(x, z) > 3) return wall
      const a = Number(face),
        b = h - 4
      if (Math.hypot(a, b) > 3.2) return trim
      if ((Math.abs(a) < 1 && b >= 0) || (b === 0 && a > 0 && a < 3)) return frame
      return "light"
    }
    if (h === 9 && r < 6) return trim
    if (h >= 10 && h <= 16 && r < Math.max(1, 6 - (h - 10))) return h >= 15 ? "brass" : cap
  } else if (crown === 1) {
    const k = Math.floor(h / 4)
    if (k < 5 && r < 6 - k) return h % 4 === 3 ? trim : Math.min(z, x) < 1 ? "light" : k > 2 ? cap : wall
    if (h >= 20 && r < 1) return h > 24 ? "lantern" : "brass"
  } else if (crown === 2) {
    const d = Math.hypot(x, z)
    if (h < 4) return x > 2 && x < 4 && z > 2 && z < 4 ? frame : undefined
    if (h < 11 && d < 5) return h === 4 || h === 9 ? frame : "cedar"
    if (h >= 11 && d < 6 - (h - 11) * 2) return cap
  } else {
    if (h < 4 && x < 6 && z < 4) return z > 3 && h > 0 && x < 5 ? pane : wall
    if (h >= 4 && x < 7 && z < 5 && h === 8 - Math.floor(z)) return Math.floor(x) % 3 ? cap : frame
    if (h >= 4 && x < 6 && z < 8 - h) return trim
  }
}
