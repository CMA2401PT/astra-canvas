import { forestRoads } from "../roads.ts"
import { zones } from "../zones.ts"
import { depth, dry, paintPolygon, Region, shoreline, width, type XY } from "./coast.ts"

export const count = width * depth
export const clamp = (n: number) => Math.min(1, Math.max(0, n))
const smooth = (t: number) => t * t * (3 - 2 * t)

export function hash(x: number, z: number, salt: number) {
  let n = Math.imul(x, 461845907) ^ Math.imul(z, 1103515245) ^ Math.imul(salt, 73415717)
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d)
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}
export function noise(x: number, z: number, size: number, salt: number) {
  const u = x / size,
    v = z / size
  const a = Math.floor(u),
    b = Math.floor(v)
  const s = smooth(u - a),
    t = smooth(v - b)
  return (
    (1 - t) * ((1 - s) * hash(a, b, salt) + s * hash(a + 1, b, salt)) +
    t * ((1 - s) * hash(a, b + 1, salt) + s * hash(a + 1, b + 1, salt))
  )
}

export const areas: { id: string; name: string; edge: XY[] }[] = [
  {
    id: "ridge",
    name: "北岭混交林",
    edge: [
      [0, 0],
      [1063, 0],
      [1070, 64],
      [1004, 79],
      [987, 123],
      [979, 158],
      [966, 202],
      [844, 168],
      [804, 145],
      [755, 138],
      [694, 100],
      [630, 103],
      [560, 119],
      [532, 155],
      [488, 156],
      [441, 166],
      [433, 216],
      [410, 224],
      [438, 305],
      [392, 318],
      [383, 389],
      [129, 507],
      [191, 635],
      [232, 616],
      [241, 654],
      [96, 690],
      [0, 742],
    ],
  },
  {
    id: "estuary",
    name: "东岸丘林",
    edge: [
      [1060, 0],
      [1280, 0],
      [1280, 516],
      [1240, 496],
      [1191, 451],
      [1137, 425],
      [1093, 393],
      [1080, 361],
      [1103, 327],
      [1097, 258],
      [1060, 203],
      [1050, 189],
      [1058, 139],
      [1070, 120],
    ],
  },
  {
    id: "cape",
    name: "西南岬林地",
    edge: [
      [102, 759],
      [179, 695],
      [253, 674],
      [287, 682],
      [295, 703],
      [319, 721],
      [347, 755],
      [406, 739],
      [448, 747],
      [473, 762],
      [426, 912],
      [354, 927],
      [124, 931],
      [90, 902],
    ],
  },
  {
    id: "spit",
    name: "河口防风林",
    edge: [
      [1190, 588],
      [1223, 598],
      [1267, 610],
      [1275, 633],
      [1183, 626],
    ],
  },
]

// 在给定高度的横向山脊上叠加小尺度起伏。最后两项为山脊高度和走向。
const peaks = [
  [85, 60, 86, 46, 42, 0.37],
  [201, 77, 127, 59, 67, 0.43],
  [320, 69, 98, 44, 54, -0.48],
  [161, 149, 82, 42, 40, -0.66],
  [356, 157, 75, 42, 40, 1.2],
  [91, 271, 129, 56, 26, -0.35],
  [171, 352, 110, 53, 32, 1.04],
  [64, 486, 114, 63, 24, -0.79],
  [45, 604, 67, 48, 13, 1.2],
  [486, 34, 112, 35, 30, 0],
  [626, 47, 115, 39, 38, -0.04],
  [770, 53, 111, 41, 29, 0.12],
  [880, 97, 101, 60, 27, 0.8],
  [1207, 179, 139, 91, 27, -0.65],
  [1228, 291, 91, 59, 42, 1.12],
  [1167, 324, 118, 51, 15, 0.98],
  [321, 830, 91, 61, 15, 0.45],
].map(([cx, cz, w, d, h, angle]) => ({ cx, cz, w, d, h, c: Math.cos(angle), s: Math.sin(angle) }))

function elevation(x: number, z: number) {
  const wx = x + 37 * (noise(x, z, 50, 1) - 0.5)
  const wz = z + 43 * (noise(x, z, 42, 2) - 0.5)
  let summit = 0
  for (const { cx, cz, w, d, h, c, s } of peaks) {
    const a = wx - cx,
      b = wz - cz
    if (Math.abs(a) > w + d || Math.abs(b) > w + d) continue
    const u = (a * c + b * s) / w,
      v = (b * c - a * s) / d
    const f = 1 - u * u - v * v
    if (f > 0) summit = Math.max(summit, h * f * f)
  }
  const fold = 1 - Math.abs(2 * noise(wx, wz, 29, 4) - 1)
  return 2 + 7 * noise(wx, wz, 48, 2) + 2 * fold + summit * (0.54 + 0.34 * fold + 0.22 * noise(x, z, 12, 41))
}

// 两趟距离变换，直线一格记 3，斜线一格记 4。海底等深线与坡脚都按此生成。
function spread(d: Uint8Array) {
  for (let z = 0; z < depth; z++)
    for (let x = 0; x < width; x++) {
      const i = x + z * width
      if (!d[i]) continue
      if (x) d[i] = Math.min(d[i], d[i - 1] + 3)
      if (z)
        d[i] = Math.min(
          d[i],
          d[i - width] + 3,
          x ? d[i - width - 1] + 4 : 255,
          x + 1 < width ? d[i - width + 1] + 4 : 255,
        )
    }
  for (let z = depth - 1; z >= 0; z--)
    for (let x = width - 1; x >= 0; x--) {
      const i = x + z * width
      if (!d[i]) continue
      if (x + 1 < width) d[i] = Math.min(d[i], d[i + 1] + 3)
      if (z + 1 < depth)
        d[i] = Math.min(
          d[i],
          d[i + width] + 3,
          x ? d[i + width - 1] + 4 : 255,
          x + 1 < width ? d[i + width + 1] + 4 : 255,
        )
    }
}

function prepare() {
  const region = shoreline()
  const biome = new Uint8Array(count)
  const shoals = new Uint8Array(count)
  const clearance = new Uint8Array(count)
  const hills = new Float32Array(count)
  for (const [i, area] of areas.entries()) paintPolygon(biome, area.edge, i + 1)
  for (const zone of zones) paintPolygon(biome, zone.hull, 0, false)
  for (let i = 0; i < count; i++) {
    if (!dry(region[i])) shoals[i] = 255
    if (region[i] !== Region.Mainland && region[i] !== Region.East) biome[i] = 0
    if (biome[i]) clearance[i] = 255
  }

  // 先给路基与西南圆塔留出空地，再从这些边缘逐渐抬高山地。
  const clear = (x: number, z: number, r: number) => {
    for (let b = Math.max(0, Math.floor(z - r)); b < Math.min(depth, z + r + 1); b++)
      for (let a = Math.max(0, Math.floor(x - r)); a < Math.min(width, x + r + 1); a++)
        if ((a + 0.5 - x) ** 2 + (b + 0.5 - z) ** 2 <= r * r) clearance[a + b * width] = 0
  }
  clear(188, 851, 31)
  clear(1207, 62, 10)
  for (const road of forestRoads) {
    const p = road.points
    for (let i = 1; i < p.length; i++) {
      const [x, z] = p[i - 1]
      const a = p[i][0] - x,
        b = p[i][1] - z,
        n = Math.ceil(Math.hypot(a, b))
      for (let t = 0; t < n; t++) clear(x + (a * t) / n, z + (b * t) / n, road.width / 2 + 1)
    }
  }
  spread(shoals)
  spread(clearance)
  for (let i = 0; i < count; i++)
    if (clearance[i] > 6) {
      const x = i % width,
        z = Math.floor(i / width)
      const bound = (clearance[i] / 3 - 2) * (biome[i] === 3 ? 0.35 : 1.05)
      const peak = elevation(x, z)
      hills[i] = Math.min(bound, peak * (biome[i] === 3 ? 0.6 : 1))
    }
  return { region, biome, shoals, clearance, hills }
}
let field: ReturnType<typeof prepare> | undefined
export function landscape() {
  return (field ??= prepare())
}
export function heightAt(x: number, z: number, relief = 1) {
  if (x < 0 || z < 0 || x >= width || z >= depth) return 0
  const i = Math.floor(z) * width + Math.floor(x)
  const { region, hills } = landscape()
  return dry(region[i]) ? 1 + Math.round(hills[i] * relief) : 0
}
