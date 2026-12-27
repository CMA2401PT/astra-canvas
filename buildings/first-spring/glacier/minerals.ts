import { dist, hash, noise, smooth } from "../survey.ts"
import { facets, halo, layers, shards, swatch, vein } from "./colors.ts"
import { type Grotto, centre, fissure } from "./passage.ts"
import { at, plane, width, count } from "./strata.ts"
import { height } from "../basin/land.ts"

const { abs, floor, ceil, sin, cos, PI, round, min, max } = Math

// 晶面用六个半空间相交。每簇有一条发亮的实心轴和一层薄的透光晶皮。
function shard(
  g: Grotto,
  x: number,
  y: number,
  z: number,
  rise: number,
  leanX: number,
  leanZ: number,
  r: number,
  hue: number,
  phase: number,
) {
  const cuts = Array.from({ length: 6 }, (_, f) => {
    const a = (f * PI) / 3 + phase
    return { a, u: sin(a), v: cos(a), gain: 0.19 * cos(a + 0.67) + 0.142 * sin(a * 3.1 + phase) }
  })
  const h = abs(rise)
  for (let k = 0; k <= h; k++) {
    const t = k / h,
      oy = y + (rise > 0 ? k : -k)
    const ox = x + t * leanX,
      oz = z + t * leanZ
    const cap = min(1, (1 - t) * 3.8)
    const radius = max(0.59, r * min(1, 0.86 + 1.5 * t) * cap)
    const d = ceil(radius * 1.17)
    for (let i = floor(ox) - d; i <= ox + d; i++)
      for (let j = floor(oz) - d; j <= oz + d; j++) {
        if (!g.open(i, oy, j)) continue
        let first = -10000,
          next = -10000,
          face = 0
        for (let f = 0; f < 6; f++) {
          const dot = (i - ox) * cuts[f].u + (j - oz) * cuts[f].v
          if (dot > first) {
            next = first
            first = dot
            face = f
          } else if (dot > next) next = dot
        }
        const axis = i === round(ox) && j === round(oz)
        if (first > radius && !axis) continue
        const angle = cuts[face].gain
        const side = first / radius
        const rim = smooth(0.58, 0, first - next) * smooth(0.34, 0.8, side)
        const polish = 0.041 * sin(0.6 * k + face + 0.18 * i)
        const light = 0.188 + angle + 0.33 * t + 0.29 * (1 - cap) + 0.3 * rim + polish
        let key = swatch(shards[hue], light)
        if (axis && (k === h || (k + floor(phase * 10)) % 4 === 1)) key = hue === 1 ? shards[1][7] : vein
        else if (radius > 1.8 && radius - first < 0.86 && angle > -0.14 && rim < 0.8 && t > 0.08 && t < 0.94)
          key = facets[hue]
        else if (radius - first > 0.92 && side < 0.7 && (face % 2 || k % 3 !== 2))
          key = hue === 1 ? shards[1][6] : vein
        g.crystal.set(i, oy, j, key)
      }
  }
}

type Crown = [x: number, z: number, h: number, r: number, dx: number, dz: number, hue: number, sprouts: number]
const crowns: Crown[] = [
  [-243, -500, 33, 4.4, 5, -5, 0, 5],
  [-241, -487, 15, 2.4, -3, -4, 2, 4],
  [-194, -491, 24, 3.6, -4, -1, 2, 5],
  [-198, -509, 18, 3.3, 6, 1, 1, 5],
  [-200, -520, 25, 3.2, 4, 2, 0, 2],
  [-234, -521, 13, 2.3, -3, 0, 1, 3],
  [-249, -471, 15, 2.7, 3, -1, 2, 4],
  [-204, -468, 10, 1.6, 4, -2, 0, 3],
  [-237, -455, 8, 1.6, -1, -2, 0, 2],
  [-208, -437, 9, 1.4, 1, 2, 2, 3],
  [-231, -428, 6, 1.1, -1, -1, 0, 3],
  [-230, -412, 5, 1.1, 0, -1, 2, 1],
  [-247, -401, 6, 1.2, -1, 1, 2, 3],
]

function crown(g: Grotto, [x, z, h, r, dx, dz, hue, sprouts]: Crown) {
  const a0 = 2 * PI * hash(x, z, 89)
  const y = g.floor(x, z)
  for (let k = 0; k < sprouts; k++) {
    const a = a0 + (2 * PI * k) / sprouts + 0.68 * hash(x + k, z, 99)
    const d = r * (1 + 0.79 * hash(x, z + k, 60))
    const ox = round(x + d * sin(a)),
      oz = round(z + d * cos(a))
    const height = round((0.21 + 0.43 * hash(x, z + k, 666)) * h)
    const spread = smooth(9, 20, dist(ox + 219, oz + 507))
    const angle = (0.17 + 0.38 * hash(x, z + k, 56)) * spread
    const bias = hash(x + k, z, 45)
    const radius = max(0.67, (r * 0.7 * height) / h + 0.26)
    shard(
      g,
      ox,
      min(g.floor(ox, oz), y) - 1,
      oz,
      max(3, height),
      angle * height * sin(a),
      angle * height * cos(a),
      radius,
      bias < 0.29 ? 2 : hue,
      a,
    )
  }
  shard(g, x, y - 1, z, h + 1, dx, dz, r, hue, a0)
}

function drip(g: Grotto, x: number, y: number, z: number, h: number, r: number, q: number) {
  for (let k = 0; k < h; k++) {
    const t = k / h
    const d = r * (1 - t) ** 1.36
    const i0 = ceil(d)
    for (let i = -i0; i <= i0; i++)
      for (let j = -i0; j <= i0; j++) {
        if (!g.open(x + i, y - k, z + j)) continue
        const l = dist(i, j)
        if (l > d) continue
        const tone = 0.3 + 0.35 * q + 0.18 * sin(0.45 * x + 0.52 * i) + 0.24 * t + 0.08 * hash(x + i, z + j, 127)
        const tip = k === h - 1 && q > 0.73 && h > 5
        const base = swatch(layers, tone)
        g.crystal.set(x + i, y - k, z + j, tip ? (q < 0.83 ? halo : vein) : base)
      }
  }
}

function icicles(g: Grotto) {
  for (let x = -260; x < -179; x++)
    for (let z = -541; z < -391; z++) {
      const p = at(x, 0, z)
      const bed = g.bed[p]
      const maxY = g.roof[p]
      if (maxY - bed < 6 || maxY >= height(x, z)) continue
      const bank = abs(x - centre(z))
      const mouth = z > -415
      const abovePath = z > -459 && bank < 5
      const side = z > -459 ? smooth(5, 12, bank) : smooth(20, 36, dist(x + 221, z + 497))
      const rim = z < -468 ? smooth(7, 0, abs(fissure(x, z, maxY))) : 0
      const belt = 0.13 + 0.53 * side + 0.29 * sin(0.44 * x + 0.13 * z + 0.18 * maxY) + 0.48 * rim
      const cluster = smooth(0.21, 0.75, noise(x, z, 5, 585))
      const chance = 0.012 + (0.079 + 0.26 * cluster) * belt + (mouth ? 0.096 : 0)
      if (hash(x, z, 581) > chance) continue
      const s = hash(x, z, 583)
      const length = (1.8 + 8.4 * s ** 2) * (0.61 + cluster) * (maxY > 32 ? 1.29 : 0.83)
      const h = min(maxY - bed - (abovePath ? 7 : 3), round(length))
      if (h < 2) continue
      const q = hash(x, z, 580) * 0.92
      const r = max(0.61, h * (0.092 + 0.08 * hash(x, z, 588)))
      drip(g, x, maxY - 1, z, h, r, q)
    }
}

// 清理锥尖斜穿格角产生的孤格，只有与实冰六向连通的簇得以保留。
export function attached(g: Grotto, which: "crystal" | "garden") {
  const cells = g[which].cells,
    ice = g.ice.cells
  const anchored = new Uint8Array(count)
  const offsets = [-plane, plane, -width, width, -1, 1]
  const adjacent = [0, ...offsets]
  const queue: number[] = []
  for (let k = 0; k < count; k++)
    if (cells[k])
      for (const d of adjacent)
        if (ice[k + d] > 1 || (which === "garden" && g.crystal.cells[k + d])) {
          queue.push(k)
          anchored[k] = 1
          break
        }
  for (const k of queue)
    for (const d of offsets)
      if (cells[k + d] && !anchored[k + d]) {
        queue.push(k + d)
        anchored[k + d] = 1
      }
  for (let k = 0; k < count; k++) if (cells[k] && !anchored[k]) cells[k] = 0
}

export function minerals(g: Grotto) {
  icicles(g)
  for (const [x, z, h, dx, dz, r, c] of [
    [-240, -514, 22, 4, 2, 3.1, 2],
    [-203, -503, 18, -5, -1, 2.6, 2],
    [-228, -477, 13, -1, 1, 2, 0],
    [-244, -507, 12, 3, 0, 2.4, 0],
    [-212, -478, 13, -3, -2, 2.3, 2],
  ]) {
    const top = g.roof[at(x, 0, z)]
    if (top && top < height(x, z)) shard(g, x, top, z, -h, dx, dz, r, c, hash(x, z, 20) * 6)
  }
  for (const entry of crowns) crown(g, entry)
  attached(g, "crystal")
}
