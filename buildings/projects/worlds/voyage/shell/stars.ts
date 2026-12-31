import type { Fill, Part, Point } from "astra-canvas"
import { abs, sin, cos, floor, hypot, degree, tau, min, max, cells, weave, cord, group, trace, plus, disk, sub, unit, cross } from "./loom.ts"

export const shellSeed = 240108
export const zenith: Point = [-1.5, 8.5, -0.5]
export const porch = 28 * degree
export const radii = [5.4, 7.7, 10, 12.3, 14.6, 16.9, 19.2]
const counts = [5, 8, 13, 19, 26, 38, 51]
export const starCount = counts.reduce((s, n) => s + n, 0)
const [cx, cy, cz] = zenith
const left = zenith[0] - 0.54, right = zenith[0] + 0.54
export const pair: Point[] = [[left, 8.48, cz], [right, 8.48, cz]]

function gateHalf(h: number) {
  if (h < 10) return 3.08
  if (h > 13.08) return 0
  return Math.sqrt(max(0, 3.08 ** 2 - (h - 10) ** 2))
}

/** 对每片星壳分别取样。开门处的圆弧收在同一高度，便于走到中央再仰望。 */
function latitude(radius: number, u: number, v: number): Point {
  const phi = Math.asin((7 - cy) / radius) * (1 - v) + Math.PI * v / 2
  const r = radius * cos(phi), h = cy + radius * sin(phi)
  const open = Math.asin(min(1, gateHalf(h) / max(0.001, r)))
  const a = porch + open + u * (tau - open * 2)
  return [cx + r * cos(a), h, cz + r * sin(a)]
}

// 按层、按点独立撒星。与建筑实例名、相机、观察者和全图平移无关。
function draw(seed: number, layer: number, index: number, channel = 0) {
  let n = Math.imul(seed, 17389) ^ Math.imul(layer + 11, 0x27d4eb2f) ^ Math.imul(index + 3, 0x9e3779b9) ^ channel
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d)
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}
export interface Star {
  number: number
  layer: number
  cell: Point
  key: string
}
export function skyAtlas(seed = shellSeed) {
  const stars: Star[] = []
  const occupied = new Set<string>()
  radii.forEach((r, k) => {
    const n = counts[k]
    for (let i = 0; i < n; i++) {
      // 每段保留自己的高度带。若恰落在通道，转过黄金角再尝试。
      for (let attempt = 0; attempt < 24; attempt++) {
        const salt = 7 * attempt
        const angle = (i + attempt + 0.38 * draw(seed, k, i, salt)) * 2.39996323 + tau * draw(seed, k, 0, 3)
        const y = (0.1 + 0.89 * (i + 0.09 + draw(seed, k, i, salt + 1) * 0.82) / n) * r
        const rest = Math.sqrt(r * r - y * y)
        const x = rest * cos(angle), z = rest * sin(angle)
        const cell: Point = [floor(cx + x), floor(cy + y), floor(cz + z)]
        if (cos(angle - porch) > 0 && abs(sin(angle - porch) * rest) < gateHalf(cy + y) + 0.95 && cy + y < 13.8) continue
        if (occupied.has(cell.join())) continue
        occupied.add(cell.join())
        const hue = draw(seed, k, i, 4)
        const key = hue < 0.075 ? "rust" : hue < 0.22 ? "warm" : hue < 0.48 ? "cool" :
          hue < 0.61 ? "violet" : hue < 0.88 ? "pearl" : "glint"
        stars.push({ number: i + 1 + counts.slice(0, k).reduce((a, b) => a + b, 0), layer: k + 1, cell, key })
        break
      }
    }
  })
  return stars
}

/** 会随星图转动的暗色云带，铺在第七片玻璃背后。 */
export const silk: Fill = {
  name: "鲸背星云", preview: "indigo",
  apply({ local: [X, Y, Z], params }) {
    const heading = (draw(params.night, 0, 0) - draw(shellSeed, 0, 0)) * tau
    const x = (X - cx) * cos(heading) + (Z - cz) * sin(heading)
    const z = (Z - cz) * cos(heading) - (X - cx) * sin(heading)
    const y = Y - cy
    const wave = x + z * 0.47 + sin(0.35 * y + 0.2 * z) * 2.56 + 1.7 * cos(0.38 * x + 0.13 * z)
    const wisp = 0.33 * cos(1.5 * x + 0.2 * z) + 0.67 * sin(1.3 * z + y * 0.91)
    const n = draw(params.night, floor(X) * 33 + floor(Y), floor(Z), 990)
    const haze = abs(wave) + 2.44 * wisp + 3.6 * n
    if (n < 0.021 + (haze < 4.2 ? 0.079 : 0)) return n < 0.01 ? "pearl" : "cool"
    if (haze < 0.5) return "salt"
    if (haze < 3.2) return "nebula"
    if (haze < 6.6) return "blue"
    if (haze < 10.1 || y < 1) return "indigo"
    return "ink"
  },
}

export const starFloor: Fill = {
  name: "天青罗盘", preview: "deep",
  apply({ local: [X, , Z] }) {
    const x = X - cx, z = Z - cz, r = hypot(x, z)
    const a = Math.atan2(z, x) - porch
    if (r > 20.5) return
    const offset = r * sin(a), run = r * cos(a)
    if (run >= 4 && abs(offset) <= 3.4) {
      if (radii.some(v => abs(v - r) < 0.52)) return abs(offset) < 1.2 ? "flame" : "champagne"
      if (abs(offset) >= 2.55) return "tile"
      return sin(2.5 * run) > 0 ? "sea" : "deep"
    }
    if (r > 5) return radii.some(v => abs(v - r) < 0.69) ? "indigo" : "blue"
    if (r > 4.16) return "brass"
    if (r > 3.4) return "sea"
    if (z === 0 && abs(x) === 1) return "flame"
    if (r <= 1.2) return "gilt"
    return abs(x) === 2 || z === 2 ? "tile" : "deep"
  },
}

// Java 原版玻璃每格都有边。把七层朝向观测席的上半球留空，
// 让星点悬在各自的球面上，只保留矮墙、门拱和背向的小半扇弧顶。
export const skylight: Fill = {
  name: "半开的星纱", preview: "veil",
  apply({ local: [x, y, z] }) {
    const dx = x - cx, dz = z - cz
    const along = dx * cos(porch) + dz * sin(porch)
    const side = dz * cos(porch) - dx * sin(porch)
    if (y < 10 || (along > 2.25 && y < 14 && abs(side) < 4.2)) return "veil"
    if (side > 0.32 * (y - cy) && abs(along) < 0.92) return "veil"
  },
}

export function chamber(seed: number, focus: number) {
  const room: Part[] = [
    disk("floor", "starFloor", [cx, 6.5, cz], 20.5, 1),
    weave("dusk", "deep", 64, 24, (u, v) => latitude(21.4, u, v)),
    { ...weave("milky-way", "silk", 64, 24, (u, v) => latitude(20.5, u, v)), params: { night: seed } },
  ]
  const at = (r: number, d: number, y: number): Point =>
    [cx + r * cos(porch) - d * sin(porch), y, cz + r * sin(porch) + d * cos(porch)]
  radii.forEach((r, k) => {
    const items: Part[] = [
      weave("glass", "skylight", 45, 20, (u, v) => latitude(r, u, v)),
    ]
    // 壳上的七盏小灯标出隧道深度。贴边灯宽一格，给正中留下四格宽的路。
    for (const side of [-1, 1]) {
      const support = Math.sqrt(r * r - 3.3 * 3.3)
      const h = k % 2 ? 8.45 : 9.51
      items.push(cord("stem-" + side, "brass", [at(support, side * 3.45, 7.1), at(support, side * 3.45, h - 0.36)], 0.73))
      items.push(cord("lamp-" + side, k === 0 || k === 6 ? "flame" : "honey",
        [at(support, side * 3.45, h - 0.15), at(support, side * 3.45, h + 0.15)], 0.73))
    }
    room.push(group("vault-" + (k + 1), "第 " + (k + 1) + " 层星壳", items))
  })
  const atlas = skyAtlas(seed)
  const marked = atlas.find(s => s.number === focus)
  if (marked) {
    const [x, y, z] = marked.cell
    const center: Point = [x + 0.5, y + 0.5, z + 0.5]
    const normal = unit(sub(center, zenith))
    const across = unit(cross(normal, abs(normal[1]) < 0.95 ? [0, 1, 0] : [0, 0, 1]))
    const up = cross(across, normal)
    room.push(cord("marker", "gilt", trace(32, v => plus(plus(center, across, 1.98 * cos(tau * v)), up, 1.98 * sin(tau * v)))))
  }
  for (const { cell, number, key } of atlas) {
    room.push(cells("s-" + number, key, ...cell))
  }
  room.push(
    cells("wool", "wool", -4, 7, 2, 0, 7, 2),
    cells("left-cushion", "red", -4, 8, 2, -3, 8, 2),
    cells("right-cushion", "red", -1, 8, 2, 0, 8, 2),
    cells("pearl-pillow", "china", -2, 8, 2),
  )
  return group("idle", "闲星室 · 七层星空", room)
}
