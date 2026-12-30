import { defineBuilding, type Sample } from "astra-canvas"
import { festival, timber, stone } from "../../bazaar/materials.ts"
import { box, cells, clamp } from "../../bazaar/joinery.ts"
import { porcelain } from "../materials.ts"

function winding(p: Sample) {
  const [x, y, z] = cells(p), { count, back } = p.params
  const k = Math.abs(x), d = Math.abs(z)
  const corner = k === count * 6 + 1
  const post = k % 6 === 0, bay = k % 6 === 3
  if (!y) {
    if (d > 2) return
    if (d === 2) return post ? "ring" : "tileAsh"
    if (!z && post) return "wick"
    return d ? "ash" : bay ? "ivory" : "stone"
  }
  const lift = +(corner && d > 1)
  if (y >= 6) {
    const top = [9, 8, 8, 7][d] + lift
    if (y > top) return
    if (y === top) {
      if (!d) return corner ? "lip" : "lipHalf"
      if (d === 3) return post ? "tileGrey" : "lipHalf"
      if (d === 2) return post ? "capGrey" : "flatGrey"
      return post ? "tileAsh" : "tileGrey"
    }
    if (y === top - 1 && d !== 3) return "tileGrey"
    if (d === 3) return corner || post ? "cedar" : "step"
    if (d === 2 || post) return "beam"
    if (bay && !z && y === 6) return "light"
    return y === 6 ? "case" : undefined
  }
  if (corner) return
  if (d === 2) {
    if (post) {
      if (y === 1) return "ring"
      return y === 5 ? "foil" : "beam"
    }
    if (y === 5) return k % 6 === 1 || k % 6 === 5 ? "carve" : "screen"
    if (z === back * 2 && y === 1) return bay ? "cedar" : "plank"
  }
  if (d === 3 && bay && z * back < 0) {
    if (y === 5 || y === 3) return "crimson"
    if (y === 4) return "flame"
    if (y === 2) return "tassel"
  }
  if (bay && !z && y === 5) return "pendant"
}

export default defineBuilding({
  name: "梅坞 · 观鱼廊", namespace: "ram-plum-walk",
  params: { count: 2, back: -1 },
  normalize: p => ({ count: clamp(p.count, 1, 6), back: p.back < 0 ? -1 : 1 }),
  palette: { ...festival, ...timber, ...stone, ...porcelain },
  fills: { linework: { name: "回廊与坐凳", preview: "beam", apply: winding } },
  build({ params: p }) {
    const r = p.count * 6 + 1
    return [box("walk", "linework", [-r, 0, -3], [r, 9, 3], p)]
  },
  cameras: [
    { id: "walk", name: "回廊", eye: [-21, 10, 18], target: [1, 3.5, 0.5], fov: 38, rect: [0, 0, 1, 1] },
  ],
})
