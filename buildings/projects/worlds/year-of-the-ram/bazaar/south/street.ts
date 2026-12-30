import type { Sample } from "astra-canvas"
import { cells } from "../joinery.ts"

// 焦点是梅花，曲线从两条金边里长出来，最后盘成半圈如意。
function inlay(x: number, z: number) {
  const row = Math.floor((z - 114) / 21)
  const dx = row % 2 ? -x : x
  const y = (z - 114) % 21
  const u = dx + 2, v = y - 6
  const a = Math.atan2(v, u)
  const r = Math.sqrt(u * u + v * v)
  if (r <= 0.6) return "light"
  if (r <= 1.45) return (u * v === 0) ? "yellow" : "petalTip"
  const rim = 3.65 + 0.78 * Math.cos(5 * a + row)
  if (r <= rim) return r > rim - 0.62 ? "rose" : r < 2 ? "petalTip" : "petal"
  const hx = dx - 1.5, hz = y - 15.5
  const radius = Math.sqrt(hx * hx + hz * hz)
  const curl = 3.2 - Math.atan2(hz, hx) * 0.49
  const dist = Math.min(Math.abs(radius - curl), Math.abs(radius - curl + 3.08))
  if (dist < 0.52) return "turquoise"
  if (dist < 1.26) return "gold"
  if (y > 3 && y < 12 && Math.abs(dx - 4 + 1.6 * Math.cos(0.55 * (y - 3))) < 0.76) return "river"
}

export function flags(x: number, z: number, random: number) {
  if (x % 5 === 0 && z % 5 === 0) return x % 10 || z % 10 ? "slate" : "wick"
  if (x % 5 === 0 || z % 5 === 0) return "pave"
  return random > 0.95 ? "pave" : random > 0.63 ? "stone" : "ash"
}

function water(x: number, z: number) {
  const near = (cx: number, cz: number, a: number, b: number) => ((x - cx) / a) ** 2 + ((z - cz) / b) ** 2 < 1
  return near(-58, 173, 11.6, 13.4) || near(-52, 178, 8, 7.5) || near(-64, 163, 9.7, 5.6)
    || (x >= 39 && x <= 75 && z >= 144 + Math.cos(x * 0.25) * 2 && z <= 153 + Math.sin(x * 0.24) * 2)
    || near(68, 151, 7.6, 10.6)
}

const greens = [
  [-70, 183, 7, 11], [-55, 191, 14, 5], [-12, 155, 4.3, 4], [29, 153, 7, 4],
  [43, 139, 4.5, 5], [70, 126, 6, 11], [72, 166, 5, 4], [-28, 121, 13, 5],
  [-48, 118, 14, 2.5], [26, 192, 5, 3], [-22, 192, 7, 5],
]

export function floor(p: Sample) {
  const [x, y, z] = cells(p)
  const u = Math.abs(x)
  if (water(x, z)) return y === 64 ? "pool" : (x + 5 * z) % 13 ? "tile" : "ice"
  if (y !== 64) return
  if (u < 7) return inlay(x, z) || (p.random() < 0.67 ? "stone" : "pave")
  if (u === 7) return "slate"
  if (u === 8) return z % 8 === 0 ? "wick" : z % 4 === 0 ? "foil" : "gold"
  if (u === 9) return "river"
  if (greens.some(([cx, cz, a, b]) => ((x - cx) / a) ** 2 + ((z - cz) / b) ** 2 <= 1)) return "grass"
  if (u > 39 && [[x, z + 1], [x, z - 1], [x + 1, z], [x - 1, z]].some(([i, j]) => water(i, j)))
    return (x + z) % 6 === 0 ? "ice" : "ivory"
  return flags(x, z, p.random())
}
