import { defineBuilding, type Sample } from "astra-canvas"
import { box, cells, clamp } from "../joinery.ts"
import { timber, festival, grove, wares, lotus } from "../materials.ts"

const goods = [
  ["garnish", "brass", "lime", "crate", "brass"],
  ["cake", "candle", "cake", "jug", "pot"],
  ["floret", "lotus", "rhodo", "peony", "fern"],
  ["pot", "jug", "crate", "peony", "pot"],
  ["book", "candle", "book", "pot", "jug"],
]

function trade(p: Sample) {
  const [x, y, z] = cells(p)
  const { a, kind, tone } = p.params
  const u = Math.abs(x), v = Math.abs(z)
  const canopy = ["scarlet", "ribbon", "tangerine", "rose"][tone]
  const tip = u === a - 1 && v === 2
  const ceiling = 6 - Math.max(0, v - 1) + +(u === a - 1 || u === a)
  if (y === ceiling) return u === a ? "case" : (x + 12) % 4 < 2 ? canopy : "cream"
  if (y === ceiling - 1 && v === 3) return x % 2 ? "gilt" : canopy
  if (tip && y === ceiling + 1) return "gold"
  if (v === 0 && u <= a - 1 && y === 5) return "beam"
  if (!v && u === a - 1 && y >= 1 && y < ceiling) return "cedar"
  if (y > ceiling) return
  if (tip) return y === 1 || y === ceiling - 1 ? "gold" : "beam"
  if (v === 2 && u === a - 2 && y === ceiling - 1) return "pendant"
  if (z === 2 && u <= a - 2) {
    if (y === 1) return u === a - 2 ? "crate" : x ? "wood" : canopy
    if (y === 2) return goods[kind][(x + 10) % 5]
  }
  if (z === -2 && u < a - 1) {
    if (y === 1) return "crate"
    if (y === 2 && x % 2 === 0) return kind === 2 ? "lotus" : kind === 4 ? "book" : "pot"
  }
  if (x === a && v < 2 && y === 1) return "crate"
  if (x === a && !z && y === 2) return "lamp"
  if (x === -a && !z && y === 1) return "crate"
  if (x === -a && !z && y === 2) return kind === 0 ? "garnish" : "rhodo"
  if (!z && u === a - 1 && y === 1) return "bundle"
}

export default defineBuilding({
  name: "年货担 · 彩布晴棚", namespace: "ram-fair-stall",
  palette: { ...timber, ...festival, ...grove, ...wares, ...lotus },
  params: { a: 5, kind: 0, tone: 0 },
  normalize(p) {
    return { a: clamp(p.a, 4, 8), kind: clamp(p.kind, 0, goods.length - 1), tone: clamp(p.tone, 0, 3) }
  },
  fills: { trade: { name: "年货与条纹伞", preview: "scarlet", apply: trade } },
  build({ params }) { return [box("store", "trade", [-params.a, 1, -3], [params.a, 8, 3], params)] },
})
