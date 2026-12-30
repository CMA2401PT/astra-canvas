import { defineBuilding, type Node, type Sample } from "astra-canvas"
import { cells, box, sit } from "../joinery.ts"
import { festival, stone, timber, wares } from "../materials.ts"
import lantern from "../lantern/scene.ts"
import roof from "../roof/scene.ts"

function gallery(s: Sample) {
  const [x, y, z] = cells(s)
  const u = Math.abs(x), v = Math.abs(z), r = Math.max(u, v)
  const edge = Math.min(9 - r, 15 - u - v)
  if (edge < 0) return
  const post = r === 7 && u + v === 11
  if (!y) {
    if (!edge) return "beam"
    if (post) return "stone"
    if (u === 3 || v === 3) return "bamboo"
    if (u === v) return r < 4 ? "brocade" : "wick"
    return r < 3 ? "crimson" : "wood"
  }
  if (post) return y <= 1 ? "ring" : y === 2 || y === 7 ? "gold" : "jamb"
  if (y === 9) return r === 8 ? "beam" : u % 3 === 0 || v % 3 === 0 ? "cedar" : "wood"
  if (y === 8 && (u === 4 || v === 4 || r === 7)) return (u + v) % 3 ? "plum" : "gold"
  if (edge === 0 && Math.min(u, v) >= 3) {
    if (y === 1) return u + v === 15 ? "gold" : "rail"
    if (y === 2 && u + v === 15) return "lamp"
  }
  if (u === 4 && v === 4) {
    if (y === 3) return "bells"
    if (y === 4) return "beam"
    if (y > 4) return y === 5 ? "flame" : "chain"
  }
  if (u === 6 && v === 1 && y === 1) return "seat"
  if (u === 6 && !v && y <= 2) return y === 1 ? "wood" : "jug"
}

export default defineBuilding({
  name: "四面听春 · 铃水亭", namespace: "ram-fair-bells", environment: "ink",
  palette: { ...timber, ...stone, ...festival, ...wares },
  fills: { hall: { name: "四角铜钟", preview: "plum", apply: gallery } },
  build() {
    const parts: Node[] = [
      box("frame", "hall", [-9, 0, -9], [9, 9, 9]),
      sit("peak", roof, 0, 9, 0, 0, { a: 11, b: 11, rise: 7, wing: 3, oct: 4, tone: 0 }),
    ]
    for (const q of [-1, 1]) for (const j of [-1, 1]) {
      parts.push(sit("lamp-" + q + "-" + j, lantern, q * 4, 8, j * 9, 0, { kind: 0 }))
    }
    return parts
  },
})
