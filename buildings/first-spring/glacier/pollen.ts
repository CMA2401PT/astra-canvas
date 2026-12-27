import type { Point } from "astra-canvas"
import { dist, hash, noise, smooth } from "../survey.ts"
import { leaves, petals, swatch, flowers, soil } from "./colors.ts"
import { type Grotto, centre, islet } from "./passage.ts"
import { attached } from "./minerals.ts"
import type { Section } from "./strata.ts"

const { round, ceil, abs, sin, cos, max, PI } = Math
const tau = PI * 2

function bead(c: Section, p: Point, r: number, color: string) {
  const [x, y, z] = p
  if (r < 0.5) {
    c.set(round(x), round(y), round(z), color)
    return
  }
  for (let i = ceil(x - r); i <= x + r; i++)
    for (let j = ceil(z - r); j <= z + r; j++)
      for (let k = ceil(y - r); k <= y + r; k++)
        if ((i - x) ** 2 + (j - z) ** 2 + (k - y) ** 2 <= r * r) c.set(i, k, j, color)
}

// 单格宽的器械臂在连续两次跨越网格时补上拐点。
function stroke(c: Section, a: Point, b: Point, key: string, radius = 0) {
  const n = max(2, ceil(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) * 5))
  const p: [number, number, number] = [...a]
  for (let k = 0; k <= n; k++) {
    for (let d = 0; d < 3; d++) {
      p[d] = a[d] + ((b[d] - a[d]) * k) / n
      if (radius < 0.5) bead(c, p, 0, key)
    }
    if (radius > 0.5) bead(c, p, radius, key)
  }
}

function radial(x: number, y: number, z: number, r: number, angle: number): Point {
  return [x + r * sin(angle), y, z + r * cos(angle)]
}

// 花盘朝向洞口，花萼围住一圈测温灯。两轮花被由纵向弧线与侧向卷边放样。
function petalPoint(u: number, v: number, w: number): Point {
  return [-219 + 0.97 * u + 0.13 * v - 0.2 * w, 24 + 0.85 * v + 0.53 * w, -508 + 0.24 * u - 0.51 * v + 0.82 * w]
}
function corolla(c: Section) {
  for (const inner of [0, 1]) {
    const n = inner ? 5 : 7
    for (let k = 0; k < n; k++) {
      const base = (tau * k) / n + (inner ? 0.39 : 0.05)
      const length = (inner ? 4.8 : 8.55) * (0.92 + 0.19 * hash(k, inner, 430))
      const width = (inner ? 1.56 : 2.17) * (0.85 + 0.29 * hash(k, inner, 436))
      for (let j = 0; j <= 42; j++) {
        const t = j / 42,
          a = base + 0.25 * t * t
        const u = sin(a),
          v = cos(a)
        const d = length * t
        for (let i = -12; i <= 12; i++) {
          const q = i / 12
          const s = q * width * sin(PI * t) ** 0.57
          const lift = (inner ? 2.6 : 1.23) * t + 1.4 * t ** 4 + (0.85 * q * q - 0.68) * sin(PI * t)
          const p = petalPoint(d * u + s * v, d * v - s * u, lift)
          const luminous = 0.46 - 0.31 * t + 0.19 * q * q + 0.29 * inner + 0.22 * t ** 7
          const key = swatch(petals, luminous + 0.08 * sin(base) + 0.072 * sin(t * 6))
          bead(c, p, 0.65, key)
        }
      }
    }
  }
  for (let k = 0; k < 8; k++) {
    const a = (tau * k) / 8,
      r = 2.56 + 0.32 * cos(3 * a)
    const base = petalPoint(1.1 * sin(a), 1.1 * cos(a), 1)
    const tip = petalPoint(r * sin(a), r * cos(a), k % 3 === 0 ? 3.24 : 2.56)
    stroke(c, base, tip, "brass")
    bead(c, tip, 0.77, k % 2 ? "flame" : "cream")
  }
  bead(c, petalPoint(0, 0, 1.4), 1.93, "flame")
  bead(c, petalPoint(0, 0, 2.76), 1.16, "cream")
}

function stem(c: Section) {
  const path: Point[] = [
    [-219, 12, -508],
    [-220, 15, -508],
    [-219, 18, -509],
    [-218, 20, -509],
    [-219, 24, -508],
  ]
  for (let k = 0; k < 4; k++) stroke(c, path[k], path[k + 1], leaves[1], 1.06)
  for (const [index, angle, height, length] of [
    [0, 5.5, 5.2, 8.24],
    [1, 1.66, 4.5, 8.1],
    [2, 4.25, 4.2, 6.5],
    [0, 2.72, 2, 5.5],
  ]) {
    const [x, y, z] = path[index]
    for (let k = 0; k <= 31; k++) {
      const t = k / 31
      const a = angle - 0.27 * t
      for (let j = -8; j <= 8; j++) {
        const w = j / 8,
          s = 1.46 * w * sin(PI * t) ** 0.69
        const p = radial(
          x + s * cos(a),
          y + height * t + 1.68 * sin(PI * t) - abs(w) * 0.52,
          z - s * sin(a),
          t * length,
          a,
        )
        bead(c, p, 0.67, swatch(leaves, 0.09 + 0.38 * t + 0.44 * (1 - abs(w))))
      }
    }
  }
}

function island(g: Grotto) {
  const c = g.garden
  for (let x = -235; x <= -204; x++)
    for (let z = -525; z <= -489; z++) {
      const y = g.floor(x, z),
        r = islet(x, z),
        m = hash(x, z, 415)
      if (r > 11.4 + 3 * (m - 0.5) || y < 9 || !g.open(x, y, z)) continue
      const clump = noise(x, z, 3.6, 12)
      const color = noise(x, z, 5.3, 17)
      const heat = smooth(13, 4, r)
      const damp = 0.46 * clump + 0.17 * m + 0.31 * heat
      c.set(x, y - 1, z, swatch(soil, max(0.25, damp)))
      if (m + clump * 0.3 < 0.3 || damp < 0.26) continue
      const bud = color < 0.29 ? 3 : color < 0.58 ? 1 : color < 0.69 ? 2 : 4
      c.set(x, y, z, flowers[m > 0.91 ? 0 : m < 0.36 ? 5 : bud])
    }
  // 观花的小平台留有两格净深。田野日记由全图独立放置。
  for (let x = -224; x <= -219; x++)
    for (let z = -501; z <= -498; z++) {
      const y = g.floor(x, z)
      if (y !== 11) continue
      c.set(x, y - 1, z, z === -501 || x === -224 ? "teak" : "birch")
      c.set(x, y, z, "")
    }
  for (let x = -216; x <= -212; x++)
    for (let z = -506; z <= -503; z++) {
      c.set(x, 10, z, x === -216 || z === -503 ? "teak" : "birch")
      c.set(x, 11, z, "")
    }
  // 一圈薄的铜质土温探针从茎部散开。
  for (let i = -4; i <= 4; i++)
    for (let j = -4; j <= 4; j++) {
      const radius = dist(i, j)
      if (radius > 3.4) continue
      c.set(-219 + i, 10, -508 + j, radius > 2.6 ? "bronze" : "gunmetal")
      c.set(-219 + i, 11, -508 + j, radius > 2.8 ? "pearl" : radius > 2 ? "brass" : "fibre")
      if (radius < 1.87) c.set(-219 + i, 12, -508 + j, "flame")
    }
  for (let n = 0; n < 4; n++) {
    const a = PI / 4 + (tau * n) / 4
    const a0 = radial(-219, 11, -508, 3.3, a)
    const a1 = radial(-219, 12, -508, 4.75, a)
    const a2 = radial(-219, 11, -508, 7.46, a)
    stroke(c, a0, a1, "bronze")
    stroke(c, a1, a2, "brass")
    bead(c, a2, 0.98, "flame")
  }
}

function instruments(c: Section) {
  // 西侧的分光镜，视轴微微仰向花心。
  for (const [x, z] of [
    [-228, -503],
    [-226, -505],
    [-226, -501],
  ]) {
    stroke(c, [x, 11, z], [-227, 14, -503], "rail")
    c.set(x, 11, z, "gunmetal")
  }
  c.set(-227, 14, -503, "brass")
  c.set(-227, 15, -503, "gunmetal")
  c.set(-228, 15, -503, "titanium")
  c.set(-228, 15, -502, "night")
  c.set(-227, 16, -503, "pearl")
  c.set(-226, 16, -503, "pearl")
  c.set(-226, 16, -504, "bronze")
  c.set(-226, 17, -504, "pearl")
  c.set(-225, 17, -504, "brass")
  c.set(-225, 17, -505, "dial")
  c.set(-225, 18, -505, "lens")
  c.set(-227, 15, -502, "fibre")
  // 带有细刻度的双金属弧沿花茎背面转过。三个探头分别对着花托和侧叶。
  for (let k = 0; k <= 48; k++) {
    const a = 1.69 + (k * (tau - 3.02)) / 48
    const y = 14.83 + 1.61 * sin(a) + 0.51 * cos(a * 2)
    const p = radial(-219, y, -508, 6.12, a)
    const b = a - 0.071
    const prev = radial(-219, 14.83 + 1.61 * sin(b) + 0.51 * cos(2 * b), -508, 6.12, b)
    stroke(c, prev, p, k % 11 === 1 ? "pearl" : "bronze")
    if (k % 23 === 1) {
      bead(c, p, 0.96, "brass")
      bead(c, [p[0], p[1] + 1, p[2]], 0.87, "cream")
    }
    if (k % 21 === 2) {
      const foot = radial(-219, 11, -508, 6.12, a)
      stroke(c, foot, p, "rail")
      bead(c, foot, 0, "titanium")
    }
  }
  // 东侧采样台和折叠天线，高低两套设备之间留一条窄过道。
  for (let x = -215; x <= -212; x++) {
    c.set(x, 11, -505, x % 3 ? "gunmetal" : "titanium")
    c.set(x, 12, -505, "pearl")
    if (x !== -212) c.set(x, 13, -505, x === -215 ? "dial" : x === -214 ? "gunmetal" : "flame")
  }
  c.set(-215, 13, -506, "gunmetal")
  c.set(-214, 13, -506, "titanium")
  c.set(-214, 12, -504, "night")
  c.set(-214, 13, -504, "lens")
  c.set(-215, 12, -504, "gunmetal")
  c.set(-215, 13, -504, "brass")
  c.set(-212, 11, -506, "brass")
  stroke(c, [-212, 12, -506], [-212, 16, -506], "rail")
  stroke(c, [-213, 16, -506], [-211, 16, -506], "pearl")
  c.set(-212, 17, -506, "fibre")
  c.set(-212, 18, -506, "cream")
  c.set(-212, 11, -503, "teak")
  c.set(-213, 11, -503, "birch")
}

function guide(g: Grotto) {
  const c = g.garden
  // 两列岩钉在转角处交替出现，穿过狭廊后灯光停在观景肩台。
  for (const [n, z] of [-400, -407, -415, -424, -434, -445, -454, -462].entries()) {
    const x = round(centre(z)) + (n % 2 ? 4 : -4)
    const y = g.floor(x, z)
    c.set(x, y - 1, z, "gunmetal")
    const step = n % 2 ? 1 : -1
    for (let u = 1; u <= 2; u++)
      c.set(x + step * u, g.floor(x + step * u, z) - 1, z, u === 1 ? "titanium" : "gunmetal")
    c.set(x, y, z, "bronze")
    c.set(x, y + 1, z, "flame")
    if (!n || n === 7) {
      c.set(x, y + 1, z, "rail")
      c.set(x, y + 2, z, "brass")
      c.set(x, y + 3, z, "cream")
      c.set(x, y + 4, z, "fibre")
      c.set(x + step, y + 2, z, "bronze")
      c.set(x + step, y + 3, z, "lens")
      c.set(x, y + 5, z, "gunmetal")
    }
  }
}

export function blossom(g: Grotto) {
  island(g)
  stem(g.garden)
  corolla(g.garden)
  instruments(g.garden)
  guide(g)
  attached(g, "garden")
}
