import { land, iceEdge } from "../basin/land.ts"
import { dist, hash, index, mix, noise, smooth } from "../survey.ts"
import { firn, frost, halo, layers, silt, swatch, vein } from "./colors.ts"
import { Section, at, width, count, inside, high, x0, x1, z0, z1, plane } from "./strata.ts"

const { sin, cos, abs, round, min, max } = Math

/** 两个弯道错开视线，沿冰河靠近时只能看见第一盏灯。 */
export function centre(z: number) {
  return -238 + 23 * smooth(-409, -435, z) - 17 * smooth(-439, -461, z) + 2 * sin((z + 398) * 0.09)
}
export function lake(x: number, z: number) {
  return (
    dist((x + 218) * 0.954, (z + 496) * 1.07) + 2 * sin(z * 0.24 + x * 0.13) + 4.4 * (noise(x, z, 10, 409) - 0.5)
  )
}
export function islet(x: number, z: number) {
  return (
    dist((x + 219) * 1.05, (z + 507) * 0.9) + 0.93 * sin(z * 0.33 - x * 0.48) + 2.3 * (noise(x, z, 5, 407) - 0.5)
  )
}
function relief(x: number, z: number, cx: number) {
  const west = noise(x, z, 8, 816)
  const scale = noise(x, z, 4, 817)
  const flutes = 3.7 * west + 1.8 * scale + 4 * noise(x, z, 17, 665) - 3.1
  const curve = abs(x - cx)
  const rise = 1 + 16 * smooth(-405, -463, z)
  const cut = smooth(4, 12, curve) * (flutes + max(0, curve - 8) * 0.31) * smooth(-391, -412, z)
  const shelf = 9 * smooth(-478, -462, z)
  const shore = lake(x, z)
  const banks = smooth(-461, -482, z) * smooth(23, 39, shore) * (flutes + 0.52 * max(0, shore - 28))
  const path = mix(rise + cut, 8 + shelf + banks, smooth(-456, -468, z))
  return round(max(1, path, z < -485 ? 8 + 3 * smooth(14.1, 8.8, islet(x, z)) : 0))
}

// 一线天与地表共用高度场。入口削开冰舌，裂缝只在大厅顶部穿出，其他位置留足冰盖。
export function fissure(x: number, z: number, y: number) {
  const a = (x + 224) * 0.75 - (z + 500) * 0.6614
  const b = (x + 224) * 0.6614 + (z + 500) * 0.75
  const centre = 1.3 * sin(a * 0.21) + 0.5 * sin(a * 0.65) + 0.98 * sin(y * 0.19 + a * 0.13)
  const rim = 4 + 0.85 * cos(a * 0.36) + 1.46 * sin(y * 0.11) + 3 * smooth(74, 46, y)
  return rim * smooth(29, 14, abs(a)) - abs(b - centre)
}
function airfield(x: number, y: number, z: number, h: number, cx: number, a: number, b: number) {
  if (z < -470 && y > 36 && fissure(x, z, y) > 0) return true
  if (z < -418 && y >= h - 3) return false
  // 弯曲的裂隙，外弯比内弯宽。风蚀刻出的折线与倾斜冰层相交。
  if (z > -475 && z < -381) {
    const mouth = smooth(-414, -399, z)
    const turn = smooth(-402, -432, z)
    const sill = 1 + 16 * smooth(-405, -463, z)
    const ht = 11.8 + 9 * turn + 2.7 * sin(0.17 * z + 1) + 9 * smooth(-452, -466, z)
    const v = (y - sill) / ht
    const bow = sin(0.23 * y + 0.27 * z) + cos(0.38 * y - 0.12 * z)
    const u = x - cx + 2 * sin(0.12 * y + 0.14 * z) + bow * 0.64
    const r =
      11.1 + 6.4 * mouth + 1.9 * cos(0.28 * z) + 3.5 * (a - 0.5) + 2.6 * (b - 0.5) + 6 * smooth(-444, -465, z)
    const arch = (u / r) ** 2 + ((v - 0.29) / 0.72) ** 2 + 0.064 * sin(0.32 * x + 0.5 * y)
    if (arch < 1) return true
  }
  if (z > -450 || y > 72) return false
  // 双穹互相咬合。向上收束的峡壁留出两翼侧龛，透过斜切的天隙可见层层冰檐。
  const up = y - 22
  const normal = 1.4 * sin((y + x) * 0.218 + z * 0.047) + 1.83 * sin(z * 0.139 + y * 0.128)
  const u = x + 220 + 0.05 * up + normal + 1.5 * cos(0.13 * z)
  const v = z + 497 - 2.6 * cos(x * 0.16 + 0.06 * y) + 0.47 * normal
  const ridge = 1 + 0.1 * sin(0.39 * up + 0.12 * z) + 0.21 * (a - 0.49) + 0.14 * (b - 0.52)
  const dome = (u / 36.6) ** 2 + (v / 41.6) ** 2 + (up / 41.8) ** 2
  const corner = ((u + 10) / 23) ** 2 + ((v - 18) / 28) ** 2 + ((up - 2) / 30) ** 2
  const apse = ((u - 8) / 25.4) ** 2 + ((v + 16) / 24.5) ** 2 + ((up - 8) / 36.6) ** 2
  return min(dome, corner, apse) < ridge
}

const ortho = [1, -1, width, -width, plane, -plane]
const shell: number[] = []
for (const y of [-plane, 0, plane])
  for (const z of [-width, 0, width]) for (const x of [-1, 0, 1]) if (x || y || z) shell.push(x + y + z)

/** 向洞外增厚，第一层封住所有面，第二层包住棱和角。保留裂隙两端的实心冰桥。 */
function coat(mask: Uint8Array) {
  const edge: number[] = []
  for (let k = plane; k < count - plane; k++) {
    if (mask[k] !== 1) continue
    for (const d of ortho)
      if (!mask[k + d]) {
        mask[k + d] = 2
        edge.push(k + d)
      }
  }
  for (const k of edge) for (const d of shell) if (mask[k + d] === 0) mask[k + d] = 3
  // 迎光面较厚，让冰盖的剖面随风积雪脊收放。
  for (let k = plane; k < count - plane; k++) {
    if (mask[k] !== 3) continue
    const y = Math.floor(k / plane),
      z = Math.floor((k % plane) / width) + z0,
      x = (k % width) + x0
    if (noise(x + 0.3 * y, z - 0.61 * y, 13, 330) > 0.44) for (const d of ortho) if (!mask[k + d]) mask[k + d] = 4
  }
}

function enamel(x: number, y: number, z: number, floor: number, top: number, first: boolean) {
  const local = noise(x + 0.2 * y, z + 0.59 * y, 4, 645)
  const cell = hash(x + y * width, z, 256)
  const broad = noise(x - 0.73 * y, z - 0.31 * y, 15, 443)
  const flow = 1.9 * sin(0.22 * x + 0.09 * z) + 2.4 * sin(0.078 * x - 0.12 * z) + 3.4 * broad
  const v = y + 0.19 * x - 0.15 * z + flow + 0.82 * local
  const shale = abs(sin(v * 0.27 + 1.15 * sin(0.1 * v + 0.035 * z)))
  const light = smooth(26, 1, top - y) + smooth(39, 65, y) * 0.4
  const wind = 0.26 * local + 0.38 * broad + 0.1 * cell
  if (z > -392 && y === floor - 1) {
    const edge = iceEdge(x + local * 2, z + broad * 3, 35)
    if (edge < 0.59) return swatch(layers, 0.32 + 0.21 * local)
    return swatch(frost, 0.08 + 0.75 * wind + (edge < 1.31 ? 0.26 : 0))
  }
  if (top - y === 1 && (z < -419 || local + 0.2 * cell > 0.36)) return swatch(frost, 0.31 + wind)
  if (top - y <= 2 && z < -419) return swatch(frost, wind)
  if (y < floor) {
    const near = z < -456 ? lake(x, z) : abs(x - centre(z)) * 2
    const wear = sin(0.29 * x + 0.19 * z + 0.19 * flow + 0.7 * local)
    if (near > 27 && broad + local * 0.38 < 0.47) return swatch(silt, wind)
    const gleam = 0.17 * wear * wear + 0.45 * broad + 0.24 * local - 0.19 * smooth(17, 36, near)
    const light = smooth(-434, -395, z)
    const crust = 0.14 * sin(0.06 * x - 0.22 * z + 0.23 * flow) + 0.64 * light
    if (floor - y > 2) return swatch(layers, 0.2 + gleam * 0.28)
    if (gleam + crust < 0.22) return swatch(layers, 0.24 + 0.57 * gleam)
    return swatch(firn, gleam + crust - 0.15 * smooth(1, 4, floor - y))
  }
  if (shale < 0.078 && first && broad + 0.16 * local > 0.62) return cell > 0.37 ? vein : halo
  const fold = 0.12 * sin(0.31 * v) + 0.1 * cos(0.81 * v) + 0.11 * sin(0.12 * x - 0.15 * z + 0.08 * y)
  const window = z < -465 ? 0.34 * smooth(-28, -1, fissure(x, z, y)) * smooth(11, 53, y) : 0
  const tint = -0.056 + 0.76 * wind + 0.38 * light + fold + window + 0.25 * (1 - shale) ** 6
  return swatch(layers, tint + (first ? 0.02 : -0.08))
}

export class Grotto {
  ice = new Section()
  crystal = new Section()
  garden = new Section()
  cavity = new Uint8Array(count)
  bed = new Uint8Array(plane)
  roof = new Uint8Array(plane)
  floor(x: number, z: number) {
    return this.bed[at(x, 0, z)]
  }
  open(x: number, y: number, z: number) {
    return inside(x, y, z) && this.cavity[at(x, y, z)] === 1
  }
  all(x: number, y: number, z: number) {
    return this.garden.get(x, y, z) || this.crystal.get(x, y, z) || this.ice.get(x, y, z)
  }

  excavate() {
    const { level, bottom } = land()
    const mask = this.cavity
    for (let z = z0; z <= z1; z++)
      for (let x = x0; x <= x1; x++) {
        const i = at(x, 0, z)
        const top = level[index(x, z)],
          cx = centre(z)
        let cover = top
        for (let u = -1; u <= 1; u++)
          for (let v = -1; v <= 1; v++) cover = min(cover, 1 + level[index(x + u, z + v)])
        const base = relief(x, z, cx)
        this.bed[i] = base
        if (x <= x0 + 2 || x >= x1 - 2 || z <= z0 + 2 || z > -381) continue
        const a = noise(x, z, 11, 851),
          b = noise(x, z, 4, 852)
        for (let y = base; y < min(high - 1, top + 2); y++) {
          if (!airfield(x, y, z, cover, cx, a, b)) continue
          mask[i + y * plane] = 1
          this.roof[i] = y + 1
        }
      }
    coat(mask)
    for (let z = z0; z <= z1; z++)
      for (let x = x0; x <= x1; x++) {
        const g = index(x, z),
          i = at(x, 0, z)
        const top = level[g]
        for (let y = 0; y < min(high, top + 2); y++) {
          const m = mask[i + y * plane]
          if (!m) continue
          if (m === 1) {
            if (y >= bottom[g]) this.ice.set(x, y, z, "air")
          } else if (y < top) {
            this.ice.set(x, y, z, enamel(x, y, z, this.bed[i], top, m === 2))
          }
        }
      }
  }
}
