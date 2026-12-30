import type { Sample } from "astra-canvas"
import { cells } from "../joinery.ts"

function water(x: number, z: number) {
  const north = Math.hypot((x + 150) / 19.2, (z + 7) / 20.8) + 0.086 * Math.sin(0.4 * x + 0.3 * z)
  const south = Math.hypot((x + 150) / 19.4, (z - 61) / 13) + 0.076 * Math.sin(0.34 * x - 0.51 * z)
  const glen = Math.hypot((x + 93) / 10, (z - 75) / 13) + 0.12 * Math.sin(0.6 * x + 0.45 * z)
  const stream = x + 150 + 6.1 * Math.sin(z * 0.125 - 0.77)
  return (north < 1 && !(Math.abs(z + 10) <= 2 && x > -150)) || south < 1 ||
    (Math.abs(stream) <= 4.5 && z >= 3 && z < 59) || glen < 1
}

function pave(x: number, z: number) {
  const circle = Math.hypot(x + 118, z - 38)
  if (circle <= 12.5) {
    const t = Math.atan2(z - 38, x + 118)
    const petals = 7.7 + 1.7 * Math.sin(t * 5)
    if (circle < 2.4) return circle < 1.2 ? "light" : "gold"
    if (circle <= petals - 1) return circle < 4.1 ? "petalTip" : Math.sin(t * 5) > 0.94 ? "petal" : "crimson"
    if (circle <= petals) return "gold"
    if (circle < 10.5) return "river"
    return circle > 11.5 ? "ivory" : (x + z) % 5 ? "gold" : "light"
  }
  const primary = Math.min(Math.abs(z - 38), Math.abs(x + (z < 38 ? 121 : 115)))
  if (primary <= 5) {
    if (primary === 5) return "ivory"
    if (primary === 4) return (x + z) % 8 ? "river" : "light"
    if (!primary && (x + z) % 6 === 0) return "ring"
    return (x - z) % 4 ? "stone" : "ash"
  }
  const spur = Math.min(
    z <= 38 ? Math.abs(x + 100) : Infinity,
    z <= 19 ? Math.abs(x + 150) : Infinity,
    z >= 38 ? Math.abs(x + 94) : Infinity,
    x < -121 ? Math.abs(z + 10) : Infinity,
  )
  if (spur <= 3) return spur < 3 ? "stone" : "pave"
  if (x > -115 && z >= 8 && z < 29) return (x + z) % 5 ? "ash" : "pave"
  if (x < -121 && z >= 75 && z <= 82) return z === 75 || z === 82 ? "cedar" : "wood"
  if (z <= -21 || x >= -81 || z >= 98 || x < -172) return "pave"
}

export function ground(p: Sample) {
  const [x, y, z] = cells(p)
  if (water(x, z)) {
    if (y === 63) return (x + 5 * z) % 17 ? "tile" : "ice"
    if (y === 64) return "pool"
    return
  }
  if (y === 63) return
  const path = pave(x, z)
  if (path) return y === 64 ? path : undefined
  const rim = water(x, z - 1) || water(x, z + 1) || water(x - 1, z) || water(x + 1, z)
  if (rim) return y === 64 ? ((x - z) % 7 ? "ivory" : "wick") : undefined
  const d = Math.cos(x * 0.2 - z * 0.63) * 0.32 + Math.sin(x * 0.52 + z * 0.16) * 0.48
  if (y === 64) return d < -0.6 ? "pave" : "grass"
  const gallery = Math.abs(x + 100) < 15 && Math.abs(z) < 15
  const theatre = x >= -169 && x <= -133 && z >= 81
  if (gallery || theatre || z >= 28 && z < 50 || x < -105 && x >= -127) return
  if (d > 0.47 && p.random() < 0.64) return p.random(1) < 0.6 ? "leaves" : "green"
}
