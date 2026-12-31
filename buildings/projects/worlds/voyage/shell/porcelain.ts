import type { Part, Point } from "astra-canvas"
import { cos, sin, degree, tau, through, weave, cord, group, trace, plus, sub, unit, cross, mix, globe, min } from "./loom.ts"

// 从后沿翻到螺心，每条轨道记录壳在五个生长期的轮廓。
// 大口朝右前方；正面能从同一条金线上看出宽阔的穹顶和收紧的螺心。
const rails: Point[][] = [
  [[-7, 14, -28], [5, 18, -31], [19, 25, -32], [33, 29, -24], [39, 32, -13]],
  [[-24, 8, -22], [-31, 29, -28], [-19, 52, -31], [14, 64, -28], [36, 61, -13]],
  [[-34, 11, -11], [-43, 35, -13], [-30, 63, -18], [-2, 79, -19], [27, 79, -6]],
  [[-33, 10, 0], [-46, 32, 0], [-35, 63, -1], [-11, 81, 0], [14, 85, 6]],
  [[-31, 12, 15], [-43, 32, 17], [-33, 59, 18], [-15, 71, 20], [1, 75, 21]],
  [[-21, 14, 25], [-31, 29, 29], [-25, 47, 29], [-16, 55, 30], [-6, 56, 30]],
  [[-10, 12, 30], [-22, 20, 33], [-22, 33, 35], [-14, 38, 35], [-5, 38, 34]],
  [[-6, 14, 31], [-13, 14, 33], [-17, 20, 34], [-14, 27, 35], [-6, 29, 35]],
]
function leaf(t: number, v: number, rise = 0) {
  const p = through(rails.map(path => through(path, t)), v)
  const relief = rise * (0.32 + 0.68 * sin(Math.PI * (v * 0.95 + 0.05)) ** 0.65)
  return plus(p, unit(sub(p, [2, 28, 0])), relief)
}

export function canopy() {
  const shell: Part[] = []
  const folds = 10
  for (let i = 0; i < folds; i++) {
    const flutes: Part[] = []
    const buds = [0, 0.13, 0.35, 0.6, 0.81, 0.95, 1]
    const glazes = ["blush", "nacre", "china", "lip", "nacre", "lilac"]
    const at = (t: number, v: number, extra = 0) =>
      leaf((i + t) / folds, v, (2.1 + 0.24 * cos(i)) * sin(Math.PI * t) + extra)
    glazes.forEach((key, j) => {
      flutes.push(weave("coat-" + j, key, 1, 26, (u, v) => at(buds[j] + (buds[j + 1] - buds[j]) * u, v)))
    })
    flutes.push(cord("fillet", i % 3 === 0 ? "champagne" : "blush", trace(42, v => at(0.085, v, 0.63))))
    if (i % 2 === 1) flutes.push(cord("thread", "champagne", trace(44, v => at(0.14, v, 0.92))))
    shell.push(group("petal-" + i, "第 " + (i + 1) + " 轮生长纹", flutes))
  }
  // 独立镶边使最薄的卷唇在逆光下依然清晰。内侧以两条收小的拱为玻璃压条。
  const rim = (v: number) => leaf(1, v * 0.955)
  shell.push(cord("rolled-lip", "china", trace(56, rim), 1.95))
  shell.push(cord("outside-gold", "champagne", trace(56, v => leaf(1, v * 0.955, 2.1)), 0.75))
  const opening = (t: number): Point => through([
    [39.1, 32, -13], [37, 49, -12], [32.6, 65, -9.7], [25, 76, -3],
    [14, 80, 6], [4, 73, 17], [-2.8, 61, 25], [-5, 46, 30], [-5.2, 32, 31],
  ], t)
  const at = (v: number, recess: number) => plus(mix(opening(v), [14, 32, 6], 0.074 * recess), [-5.7, 0, -5.1], recess)
  const inner = trace(56, t => at(t, 0))
  shell.push(weave("reveal", "nacre", 1, 54, (u, v) => mix(rim(v), at(v, 0), u)))
  shell.push(cord("inner-lip", "brass", inner, 0.97))
  shell.push(cord("inner-light", "gilt", trace(56, v => plus(at(v, 0), [0.3, -0.6, 0.34])), 0.7))
  shell.push(weave("skylight", "glass", 3, 40, (u, v) => at(v, u * 2.8)))
  for (let k = 1; k <= 3; k++) {
    const line = trace(44, v => at(v, k))
    shell.push(cord("arch-" + k, "ivory", line, 1.1), cord("arch-gold-" + k, "brass", trace(52, v => plus(at(v, k), [0.55, -0.45, 0.12])), 0.62))
  }
  for (let j = 1; j < 10; j++) {
    const t = j / 10
    shell.push(cord("glass-bar-" + j, j % 2 === 0 ? "champagne" : "china", [at(t, 0), at(t, 3)], 0.79))
    shell.push(globe("knop-" + j, j % 2 === 0 ? "flame" : "gilt", at(t, 0), [1.24, 1.26, 1.24]))
  }
  return group("fan", "十道珠母生长纹", shell)
}

function coil(t: number): Point {
  const a = (492 - 419 * t) * degree, r = 1.5 + 9.1 * t ** 1.53
  return [-9 + r * cos(a), 20 + r * sin(a), 36.2 - 1.5 * t]
}
const snout: Point[] = [coil(1), [0, 29.3, 35.3], [6, 22, 36.1], [12.8, 16.4, 35.8], [21, 14, 34]]
function center(t: number) { return t <= 1 ? coil(t) : through(snout, t - 1) }
function section(t: number, a: number, lift = 0) {
  const along = unit(sub(center(min(2, t + 0.002)), center(t - 0.002 < 0 ? 0 : t - 0.002)))
  const outward = unit(cross([0, 0, 1], along))
  const radial = plus(plus([0, 0, 0], outward, cos(a)), cross(along, outward), sin(a))
  const r = (t < 1 ? 0.75 + t * (1.25 + 2.72 * t) : 0.28 + 4.44 * (2 - t) ** 0.85)
  return plus(center(t), radial, r * (1 + lift))
}
export function volute() {
  const curl: Part[] = []
  for (let k = 0; k < 26; k++) {
    const lo = k < 15 ? k / 15 : 1 + (k - 15) / 11
    const hi = k < 15 ? (k + 1) / 15 : 1 + (k - 14) / 11
    const inlay = k % 3 === 0 ? "champagne" : "blush"
    curl.push(weave("shell-" + k, k % 2 === 0 ? "china" : "nacre", 4, 13,
      (u, v) => section(lo + u * (hi - lo), v * tau, 0.13 * sin(u * Math.PI))))
    curl.push(cord("band-" + k, inlay, trace(18, v => section(lo, v * tau, 0.073))))
  }
  const inner = trace(80, v => section(v * 2, Math.PI * 0.79, 0.11))
  curl.push(cord("fluted", "champagne", inner, 0.72))
  curl.push(cord("horn-edge", "lip", trace(56, v => section(0.7 + v * 1.3, Math.PI * 0.36, 0.14)), 0.74))
  curl.push(globe("seed", "flame", plus(coil(0), [0, 0, 0.74]), [1.45, 1.45, 1.45]))
  return group("whorl", "金螺与流唇", curl)
}
