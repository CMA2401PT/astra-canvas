import type { Fills, Sample } from "astra-canvas"
import { TAU, cos, sin, Assembly, polar } from "./shapes.ts"

export const outer = (a: number) => 126 + 4.2 * cos(5 * a + 0.3) + 3.3 * sin(10 * a)
export const inner = (a: number) => 75 + 3.5 * sin(5 * a - 0.3) - 2.6 * cos(9 * a - 0.3)
export const pool = (a: number) => 45.5 + 3.2 * sin(2 * a) + 4 * cos(4 * a - 0.4) + 1.8 * sin(9 * a)
export const trail = (a: number) => 61.5 + 3 * sin(4 * a + 0.7)
export const road = (a: number) => 139.5 + 2.5 * cos(4 * a) - 1.7 * sin(7 * a)
export const brook = (z: number) => 18 - 10 * Math.exp(-(((z - 39) / 15) ** 2))
export const width = (z: number) => (z >= 140 ? 8 : 7 + 1.2 * cos(z * 0.18) + 2 * Math.sin(z * 0.045) ** 2)

const mix = (a: number, b: number, x: number, t: number) =>
  0.4 * sin((a + 0.4 * b) * 0.29 + x) + 0.28 * cos(b * 0.61 - a * 0.12) + 0.32 * t
export function freshet(x: number, z: number, depth: number, t: number) {
  const ripple = mix(x, z, depth * 0.24, t)
  const light = Math.sin(0.12 * x - 0.07 * z) + 0.5 * sin(x * 0.25 + z * 0.08)
  if (depth < 1 && t < 0.16) return "foam"
  if (depth < 1.4 + ripple * 1.4 && t < 0.34) return "spray"
  if (depth < 2.5 + 2 * ripple) return "pool3"
  if (depth < 7 + 3 * ripple - light || (ripple > 0.58 && light > 0.6)) return "pool2"
  if (depth < 12 + 2 * ripple - light || light + 2 * ripple > -0.51) return "pool1"
  return "pool0"
}

function turf(s: Sample, x: number, z: number, flowers: boolean) {
  const sun =
    sin(x * 0.17 + z * 0.13) + 0.75 * sin(z * 0.42 - x * 0.16) + 0.46 * cos(0.27 * x + z * 0.58) + s.random(2)
  if (!flowers) return sun < -0.15 ? "moss" : sun > 0.96 ? "clover" : "grass"
  const w = 0.6 * sin(0.37 * x - 0.16 * z) + 0.4 * sin(0.16 * z + 0.24 * x) + 0.16 * sin(0.54 * z + 0.63 * x)
  const t = s.random()
  if (w < -0.54) return t < 0.15 ? "laurel" : t < 0.48 ? "ivy" : t < 0.88 ? "green" : "sage"
  if (w < -0.32) return t < 0.2 ? "sage" : t < 0.42 ? "lime" : t < 0.69 ? "white" : undefined
  if (w < -0.25 || t < 0.16) return
  const c = cos(x * 0.14 + z * 0.18) + 0.65 * sin(z * 0.44 - x * 0.09) + 0.47 * s.random(1)
  if (c > 1.17) return t < 0.46 ? "daffodil" : t < 0.87 ? "yellow" : "white"
  if (c > 0.62) return t < 0.61 ? "yellow" : "red"
  if (c > -0.1) return t < 0.27 ? "coral" : t < 0.74 ? "pink" : "white"
  if (c > -0.73) return t < 0.38 ? "rose" : t < 0.73 ? "pink" : "red"
  return t < 0.35 ? "violet" : t < 0.77 ? "lilac" : "pink"
}

function pavement(s: Sample, width: number, u: number, v: number) {
  const k = Math.floor(v + 0.5)
  if (width < 1) return k % 6 === 0 ? "hotLight" : "brass"
  if (width < 2) return "shell"
  const lane = Math.floor(u)
  if (Math.abs(u) < 1 && k % 8 === 0) return "gilt"
  return (k + Math.floor(lane / 3) * 3) % 6 === 0 ? "titanium" : s.random() < 0.29 ? "shell" : "alum"
}

export const floorFills: Fills = {
  plaza: {
    name: "暖泉、流渠与花径",
    preview: "grass",
    apply(s) {
      const [x, y, z] = s.local,
        r = Math.hypot(x, z),
        angle = Math.atan2(x, z)
      const d = Math.max(pool(angle) - r, z > 32 ? width(z) - Math.abs(x - brook(z)) : -99)
      const onTop = y > 6
      if (y < 5) {
        if (d < -0.8) return
        if (d < 4) return "zinc"
        return d < 13 ? "cyan" : "panel"
      }
      if (d >= 0) {
        if (!onTop) return r > 150.45 ? "pool3" : freshet(x, z, d, s.random()).replace("pool", "pond")
        if (r > 133 || r < 52) {
          const k = Math.sin(0.6 * x + 0.4 * z) + Math.sin(0.56 * z)
          if (d < 2.2 && k > 1.2 && s.random() < 0.52) return "ivy"
          if (d < 3 && k < -1.4 && s.random() < 0.54) return "rose"
        }
        return
      }
      const walk = r - trail(angle),
        street = r - road(angle)
      const sx = z > 49 ? x + 18 : z < -49 ? x : 500
      const path = Math.abs(sx) < 5.5 || (Math.abs(sx) < 9 && r > 69 && r < 132)
      const surface = Math.abs(x) > 53 && Math.abs(z) < 4.5
      if (path) {
        if (onTop) return
        if (Math.abs(sx) < 5.5) return pavement(s, 5.5 - Math.abs(sx), sx, z)
        return Math.abs(sx) < 6.5 ? "steel" : "alum"
      }
      if (surface) return onTop ? undefined : pavement(s, 4.5 - Math.abs(z), z, x)
      if (Math.abs(walk) < 3.75 || Math.abs(street) < 3.25) {
        if (onTop) return
        const near = Math.abs(walk) < 3.75
        return pavement(
          s,
          near ? 3.75 - Math.abs(walk) : 3.25 - Math.abs(street),
          near ? walk : street,
          angle * (near ? 60 : 140),
        )
      }
      if (r >= inner(angle) - 1.5 && r <= outer(angle) + 0.5) {
        if (onTop) return
        const mark = Math.abs(r - 101)
        if (mark < 4.2) return pavement(s, 4.2 - mark, r, angle * 101)
        if (mark < 5.3 || mark > 21) return "navy"
        if (mark < 6.2) return "gilt"
        return r % 8 < 1.1 || Math.abs(sin(36 * angle)) < 0.14 ? "seal" : "steel"
      }
      if (d > -1.75 || (d > -3.5 && sin(x * 199 + z * 188.07) < -0.43)) {
        if (onTop) return s.random(6) < 0.32 ? "granite" : undefined
        return s.random() < 0.44 ? "shale" : "granite"
      }
      return turf(s, x, z, onTop)
    },
  },
  terrace: {
    name: "种植带与屋面环路",
    preview: "shell",
    apply(s) {
      const [x, y, z] = s.local,
        r = Math.hypot(x, z),
        a = Math.atan2(x, z)
      const outerEdge = outer(a) - r,
        innerEdge = r - inner(a)
      const edge = Math.min(outerEdge, innerEdge)
      const onTop = y > 20
      if (edge < 0) return
      if (edge < 1.2) return onTop ? undefined : "pearl"
      const east = Math.abs(x) > 75 && Math.abs(z) < 6
      const front = z > 50 && (Math.abs(x + 18) < 15 || Math.abs(x - 18) < 11)
      if (east || front) return onTop ? undefined : "alum"
      if (edge < 2) return onTop ? undefined : "brass"
      if (edge < 8.9 + 2 * sin(17 * a) + 1.25 * cos(25 * a)) return turf(s, x, z, onTop)
      if (onTop) return
      if (Math.abs(r - 101) < 10.5) return Math.abs(r - 101) % 6 < 2 ? "steel" : "navy"
      if (Math.abs(r - 101) < 11.6) return "lamp"
      return r % 6 < 1 || Math.abs(sin(42 * a)) < 0.18 ? "titanium" : "shell"
    },
  },
  bed: {
    name: "花瀑边坡",
    preview: "rose",
    apply(s) {
      return turf(s, s.local[0] + (s.params.offset ?? 0), s.local[2], s.uvw[1] > 0.5)
    },
  },
  waterfall: {
    name: "三级叠瀑",
    preview: "pool3",
    apply(s) {
      const [x, y, z] = s.local
      const wave = sin(x * 1.53 + y * 0.17) + 0.54 * cos(x * 3.9 - y * 0.1 + z * 0.53) + 0.5 * s.random()
      return wave > 1.53 ? "foam" : wave > 0.91 ? "spray" : wave > 0.17 ? "pool3" : wave > -0.52 ? "pool2" : "pool1"
    },
  },
}

export function base() {
  const g = new Assembly("ground", "暖泉庭与厂区铺地")
  g.disc("spring", "plaza", 0, 0, 4, 7, 151.5)
  return g.node
}

export function deck() {
  const roof = new Assembly("roof", "上层环廊与花园")
  for (const y of [19.5, 20.5])
    roof.skin(y < 20 ? "deck" : "flowers", "terrace", 220, 6, (u, v) => {
      const a = TAU * u,
        start = inner(a) - 0.85
      return polar(a, start + (outer(a) + 0.85 - start) * v, y)
    })
  for (const k of [-1, 1]) {
    const r = k === 1 ? outer : inner
    for (const [j, y, color, pad] of [
      [0, 17.55, "steel", -1.6],
      [1, 18.54, "gilt", -0.54],
      [2, 19.5, "pearl", 0.1],
    ] as const) {
      roof.skin("rim" + k + "-" + j, color, 220, 1, (t, w) =>
        polar(TAU * t, r(TAU * t) + k * (pad - (j === 2 ? 1 : 3.5) * w), y),
      )
    }
  }
  return roof.node
}
