import type { Fill, Part, Point } from "astra-canvas"
import { dioramaColumnSpans, isDioramaFloor } from "@/shared/lib/relief.ts"
import { clamp, grain, mix, wave } from "@/shared/lib/joinery.ts"
import { lighthouse, streets, terraces } from "./quarter.ts"
import { headwater, crown, gallery, groundPath, highPath, wind } from "./site.ts"

const width = 415
const depth = 465
const length = width * depth
export const BASE_Y = -16
const PLINTH_H = 3
const TILE_STRIDE = 24
export const index = (x: number, z: number): number => (z + 225) * width + x + 207

/** 用同一列数据约束地表、泉水、坡上的花木和过桥的净高。 */
export interface Hillside {
  street: Int16Array
  kerb: Float32Array
  height: Int16Array
  bottom: Int16Array
  distance: Float32Array
  frost: Float32Array
  flow: Float32Array
  grade: Float32Array
}
const ramps: Point[][] = [groundPath, highPath]
const ridges: Point[][] = [
  [[-186, 101, -78], [-154, 176, -123], [-133, 151, -147], [-86, 258, -156], [-52, 207, -181], [-18, 159, -193]],
  [[-86, 253, -156], [-79, 205, -137], [-110, 146, -98], [-140, 107, -75], [-161, 92, -17]],
  [[-91, 244, -159], [-40, 164, -126], [-34, 141, -88], [-13, 85, -66], [-27, 35, -36]],
  [[-185, 89, 21], [-155, 91, -38], [-117, 51, -39], [-92, 33, -18]],
  [[-36, 134, -169], [24, 168, -190], [65, 131, -179], [98, 169, -185], [157, 95, -157]],
  [[120, 139, -160], [143, 112, -111], [143, 85, -71], [164, 50, -35], [157, 30, 8]],
  [[-5, 123, -133], [22, 103, -121], [41, 77, -95], [24, 50, -53], [28, 29, -7]],
  [[170, 29, 0], [129, 30, -61], [77, 58, -97], [53, 43, -72], [38, 26, -31]],
]

function blend(lo: number, hi: number, value: number): number {
  const t = clamp((value - lo) / (hi - lo))
  return t * t * (3 - 2 * t)
}

/** 先求最近的线段和相应标高，山脊与山道因此共用端点的高度。 */
export function survey(path: Point[], x: number, z: number): { distance: number; height: number; along: number } {
  let nearest = Infinity,
    height = 0,
    along = 0,
    start = 0
  for (let i = 1; i < path.length; i++) {
    const [u, a, v] = path[i - 1],
      [p, b, q] = path[i]
    const dx = p - u,
      dz = q - v,
      l2 = dx * dx + dz * dz
    const t = clamp(((x - u) * dx + (z - v) * dz) / l2)
    const d2 = (x - u - t * dx) ** 2 + (z - v - t * dz) ** 2
    const d = Math.sqrt(l2)
    if (d2 < nearest) {
      nearest = d2
      height = mix(a, b, t)
      along = start + d * t
    }
    start += d
  }
  return { distance: Math.sqrt(nearest), height, along }
}

// 山脊在水平方向错开，向阳面比背阴面陡。明确的脊线给各层雪色留出整块岩面。
function crests(x: number, z: number): number {
  const u = x + 22 * (wave(x / 35, z / 27, 250) - 0.5) + 6 * (wave(x / 12, z / 16, 17) - 0.5)
  const v = z + 14 * (wave(x / 31, z / 51, 45) - 0.5) + 7 * (wave(x / 13, z / 9, 22) - 0.5)
  let top = 0
  for (let n = 0; n < ridges.length; n++) {
    const p = survey(ridges[n], u, v)
    top = Math.max(top, p.height - p.distance * (1.6 + 0.72 * grain(n, 13)))
  }
  const cracks = Math.abs(wave(u / 16, v / 27, 1) - 0.5) * 27 + Math.abs(wave(u / 8, v / 12, 6) - 0.5) * 10
  const teeth = (wave(x / 3.7, z / 5.3, 21) - 0.5) * 5
  return top + (6 - cracks + teeth) * blend(20, 80, top)
}

function bank(x: number, z: number): number {
  const cove = (a: number, b: number, w: number, h: number): number =>
    (1 - Math.hypot((x - a) / w, (z - b) / h)) * Math.min(w, h)
  const indent = wave(x / 28, z / 32, 28) * 20 + wave(x / 9, z / 9, 49) * 7 - 13
  const shelf = Math.max(
    cove(-7, -51, 181, 173),
    cove(-98, -88, 101, 113),
    cove(88, -96, 93, 111),
    cove(-53, 64, 142, 128),
    cove(85, 23, 98, 134),
    cove(81, 142, 55, 44),
    cove(-68, 172, 41, 41),
    cove(-135, 116, 47, 47),
    cove(-129, 172, 22, 29),
    cove(9, 193, 24, 36),
    cove(-125, 167, 44, 27),
    cove(12, 177, 33, 45),
    cove(133, 126, 18, 14),
    cove(-173, 93, 13, 22),
  )
  return Math.min(shelf + indent, 1.8 * Math.min(x + 205, 205 - x, z + 223, 237 - z))
}

/** 泉水从钟楼下的崖口跌进小湖，绕过花市，最后从两座桥下流进海湾。 */
function spring(x: number, z: number): number {
  const [a, , b] = headwater
  const stream = x - a + 10 * Math.sin((z - b - 31) / 26) - 14 * blend(155, 200, z)
  const pond = 29 - Math.hypot((x - a) * 1.18, (z - b) * 0.82)
  const falls = Math.min(z + 14, 6 - Math.abs(x - a - 4 * Math.sin(z / 21)), 65 - z)
  const outlet = Math.min(z - b - 15, 8.25 - Math.abs(stream), 211 - z)
  return Math.max(falls, pond, outlet) + (wave(x / 16, z / 15, 62) - 0.5) * 5
}

function waterline(z: number): number {
  if (z <= 23) return 67 - 19 * blend(-1, 3, z) - 21 * blend(11, 15, z) - 13 * blend(20, 23, z)
  return z < 160 ? 14 : z < 191 ? 9 : 4
}

function summit(x: number, z: number, water: number, margin: number): number {
  if (margin < -2) return -1
  const [a, , b] = headwater
  const radial = Math.hypot(x - a, z - b)
  const foot = 16 + 12 * wave(x / 55, z / 42, 240) + 7 * (wave(x / 13, z / 27, 41) - 0.5)
  const ridge = crests(x, z) * blend(0, 19, margin)
  let y = mix(foot, Math.max(ridge, foot), blend(72, 114, radial))
  y = mix(y, 21.5 + 1.4 * Math.sin(x / 8) * Math.sin(z / 7), 1 - blend(85, 98, radial))
  for (const [west, east, north, south, level] of terraces) {
    const d = Math.max(west - x, x - east, north - z, z - south)
    if (d < 8) y = mix(y, level - 1, 1 - blend(0, 8, d))
  }
  const shore = Math.hypot(x - lighthouse[0], z - lighthouse[2])
  y = mix(y, lighthouse[1] - 1, 1 - blend(17, 24, shore))
  const quay = Math.max(-153 - x, x + 60)
  if (z > 180 && quay < 0) y = mix(y, Math.min(y, 9), blend(180, 194, z))
  const channel = 1 - blend(1, z < 40 ? 6 : z > 130 ? 10 : 8, -water)
  y = mix(y, waterline(z) + Math.min(4, Math.max(-water, 0) * 1.4), channel)
  y = mix(y, 17, 1 - blend(17, 24, Math.hypot(x - gallery[0], z - gallery[2])))
  for (const [sx, level, sz] of [wind, crown]) {
    y = mix(y, level, 1 - blend(11, 22, Math.hypot(x - sx, z - sz)))
  }
  const dx = Math.max(0, Math.abs(x - 28) - 12),
    dz = Math.max(0, Math.abs(z + 164) - 10)
  const terrace = 1 - blend(0, 14, Math.hypot(dx, dz))
  y = mix(y, 114, terrace)
  // 房前留下让视线下探的崖口。
  if (z > -154 && z < -41) {
    const mouth = (1 - blend(20, 45, Math.abs(x - 26 + (z + 154) * 0.29))) * (1 - blend(-66, -41, z))
    y = mix(y, Math.min(y, 114 - (z + 154) * 0.72 + (wave(x / 20, z / 11, 91) - 0.5) * 7), mouth)
  }
  return Math.floor(Math.min(y, 2 + margin * 5.4))
}

function waterDepthAt(flow: number): number {
  if (flow <= 0) return 0
  return Math.min(4, 1 + Math.floor(flow / 4))
}

function compute(): Hillside {
  const street = new Int16Array(length),
    kerb = new Float32Array(length).fill(-1000)
  // 先逐条放坡，取离石板路边缘最远的一条作为路面，交叉口由此自然连通。
  for (const lane of streets) {
    const xs = lane.route.map(([x]) => x),
      zs = lane.route.map(([, , z]) => z)
    for (let z = Math.min(...zs) - 12; z <= Math.max(...zs) + 12; z++) {
      for (let x = Math.min(...xs) - 12; x <= Math.max(...xs) + 12; x++) {
        const p = survey(lane.route, x, z)
        const i = index(x, z),
          edge = lane.width - p.distance
        if (edge > kerb[i]) {
          street[i] = Math.round(p.height)
          kerb[i] = edge
        }
      }
    }
  }
  const height = new Int16Array(length),
    bottom = new Int16Array(length)
  const distance = new Float32Array(length),
    flow = new Float32Array(length)
  const grade = new Float32Array(length),
    frost = new Float32Array(length)
  for (let z = -225; z < 240; z++)
    for (let x = -207; x < 208; x++) {
      const i = index(x, z)
      const margin = bank(x, z)
      const d = spring(x, z)
      let h = summit(x, z, d, margin)
      distance[i] = 1000
      for (const path of ramps) {
        const ramp = survey(path, x, z)
        distance[i] = Math.min(distance[i], ramp.distance)
        const ease = 1 - blend(6, 13, ramp.distance)
        h = Math.floor(mix(h, Math.min(h, ramp.height - 2), ease))
      }
      const edge = kerb[i],
        floor = street[i] - 2
      if (edge > -5) {
        const raised =
          (z > 59 && z < 85 && x > -90 && x < 5) || (z > 157 && z < 183 && x > -72 && x < -1) || d > 0
        const sole = raised || h === -1 ? Math.min(h, floor) : floor
        h = Math.floor(mix(h, sole, blend(-5, -1, edge)))
        distance[i] = Math.min(distance[i], 5 - edge)
      }
      const snowline = 79 - 23 * blend(65, 154, Math.abs(x)) + 27 * (wave(x / 23, z / 18, 86) - 0.5)
      frost[i] = blend(snowline - 10, snowline + 11, h)
      height[i] = Math.max(-1, h)
      flow[i] = d
    }
  // 西岛全岛封底至 BASE_Y (-16)，码头低地全实心贯通，山体配 12 格连续岩层与 24×24 六面封闭隔墙
  for (let z = -224; z < 239; z++)
    for (let x = -206; x < 207; x++) {
      const i = index(x, z),
        h = height[i]
      if (h < 0) continue
      const j = x + 207,
        k = z + 225
      const bulkhead =
        j % TILE_STRIDE === 0 ||
        j % TILE_STRIDE === TILE_STRIDE - 1 ||
        k % TILE_STRIDE === 0 ||
        k % TILE_STRIDE === TILE_STRIDE - 1
      let lowSolid = h - waterDepthAt(flow[i]) - 1
      let touchesSea = false
      for (let dz = -1; dz <= 1; dz++)
        for (let dx = -1; dx <= 1; dx++) {
          const ni = index(x + dx, z + dz)
          const nh = height[ni]
          if (nh < 0) {
            touchesSea = true
            lowSolid = Math.min(lowSolid, BASE_Y)
          } else {
            const ns = nh - waterDepthAt(flow[ni]) - 1
            if (ns < lowSolid) lowSolid = ns
          }
        }
      const cand = Math.max(BASE_Y, lowSolid - 12)
      bottom[i] = touchesSea || bulkhead || h <= 16 || cand <= BASE_Y + PLINTH_H + 3 ? BASE_Y : cand
      grade[i] = Math.hypot(height[i + 1] - height[i - 1], height[i + width] - height[i - width]) * 0.5
    }
  return { height, bottom, distance, flow, grade, frost, kerb, street }
}

// 按照固定地形只生成一套只读列数据，所有叶片与场地物件共用。
let terrain: Hillside | undefined
export function hillside(): Hillside {
  return (terrain ??= compute())
}

function ground(x: number, y: number, z: number, i: number, hill: Hillside): string | undefined {
  const h = hill.height[i]
  if (h < 0 || y < BASE_Y || y > h + 1) return
  if (isDioramaFloor(y, BASE_Y, PLINTH_H)) return y <= BASE_Y + 1 ? "rock0" : "rock2"
  if (y < hill.bottom[i]) return
  const slope = hill.grade[i],
    flow = hill.flow[i],
    snow = hill.frost[i]
  const t = grain(x, z, y + 39)
  if (flow > 0) {
    if (y > h) return
    const wd = waterDepthAt(flow)
    const bedY = h - wd
    if (y <= bedY) {
      return y === bedY ? (flow < 4 ? "gravel" : "rock1") : "rock0"
    }
    const foam = wave(x / 6, z / 3, 314)
    const edge = flow < 1.5 || Math.abs(z - 159) < 2 || Math.abs(z - 190) < 2 || (z < 32 && slope > 1)
    if (y === h && edge && foam + t * 0.4 > 0.68) return t < 0.8 ? "surf" : "pearl"
    const depthVal = flow + (h - y) * 3.5 + 7 * foam - 4 * wave(x / 12, z / 5, 318)
    return depthVal < 2 ? "surf" : depthVal < 6 ? "rivulet" : depthVal < 10 ? "pond" : depthVal < 15 ? "brook" : "deep"
  }
  if (y < h || slope > 1.46 || h < 7) {
    if (y > h) return
    const cover = 1.7 + 3.8 * wave(x / 14 + y * 0.023, z / 20, 117) + (h - 94) * 0.011
    if (snow > 0.4 && slope < cover + t && h - y < 0.89 * (cover - slope + 0.66)) {
      if (h - y > 1) return "frost"
      return hill.height[i - 1] > hill.height[i + 1] + 2 ? "dawn" : "powder"
    }
    const vein = wave((x + y * 0.28) / 9, (z - y * 0.1) / 15, 142) + 0.15 * Math.sin(0.48 * y + x / 9)
    const r = 0.54 * vein + 0.22 * wave(x / 28, z / 22, 235) + 0.18 * t + 0.05
    return r < 0.22 ? "rock0" : r < 0.42 ? "rock1" : r < 0.63 ? "rock2" : r < 0.8 ? "rock3" : "rock4"
  }
  if (snow > t * 0.87) {
    if (y > h) return
    const sheen = (hill.height[i - 1] - hill.height[i + 1]) * 0.13 + 0.45 * t + 0.55 * wave(x / 18, z / 16, 246)
    return sheen > 0.99 ? "rime" : sheen > 0.73 ? "dawn" : sheen > 0.28 ? "powder" : "frost"
  }
  if (flow > -1.5) return y === h ? "gravel" : undefined
  const wet = wave(x / 10, z / 17, 65) + 0.44 * wave(x / 4, z / 4, 15)
  if (y === h) return wet < 0.35 ? "moss" : wet < 0.82 ? "grass" : wet < 1.12 ? "meadow" : "sun"
  if (hill.distance[i] < 5.6 || snow > 0.15) return
  const flower = wave(x / 8 + wet, z / 5, 50) * 0.7 + wave(x / 17, z / 15 + wet, 155) * 0.3
  if (t < 0.27 && flower > 0.41 && flower < 0.64) return "foliage"
  if (flower > 0.72 && t < 0.82) return t < 0.25 ? "peach" : t < 0.47 ? "rose" : t < 0.68 ? "coral" : "ruby"
  if (flower < 0.32 && t < 0.79) return t < 0.11 ? "ivory" : t < 0.44 ? "wisteria" : "iris"
  if (t < 0.05) return "saffron"
}

export const cliff: Fill = {
  name: "雪线与花汀",
  preview: "powder",
  columnSpans(x, z) {
    if (x < -207 || x >= 208 || z < -225 || z >= 240) return
    const hill = hillside()
    const i = index(x, z)
    const h = hill.height[i]
    if (h < 0) return
    return dioramaColumnSpans(hill.bottom[i], h + 1, BASE_Y, PLINTH_H)
  },
  apply({ local: [x, y, z] }) {
    const ix = Math.floor(x),
      iy = Math.floor(y),
      iz = Math.floor(z)
    if (ix < -207 || ix >= 208 || iz < -225 || iz >= 240) return
    return ground(ix, iy, iz, index(ix, iz), hillside())
  },
}

/** 每个 24×24 西岛分块均从水下基岩 BASE_Y (-16) 直达山脊顶面，六面完整封闭。 */
export function relief(): Part[] {
  const list: Part[] = []
  const { height } = hillside()
  for (let x = -207; x < 208; x += TILE_STRIDE) {
    const w = Math.min(TILE_STRIDE, 208 - x)
    for (let z = -225; z < 240; z += TILE_STRIDE) {
      const d = Math.min(TILE_STRIDE, 240 - z)
      let hi = -Infinity
      for (let u = x; u < x + w; u++)
        for (let v = z; v < z + d; v++) {
          const i = index(u, v)
          if (height[i] < 0) continue
          hi = Math.max(hi, height[i] + 2)
        }
      if (hi < BASE_Y) continue
      list.push({
        id: "bank-" + x + "-" + z,
        kind: "box",
        fill: "cliff",
        center: [x + w / 2, (BASE_Y + hi) / 2, z + d / 2],
        size: [w, hi - BASE_Y, d],
      })
    }
  }
  return list
}
