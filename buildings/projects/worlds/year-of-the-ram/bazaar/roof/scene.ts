import { defineBuilding, type Node, type Sample } from "astra-canvas"
import { box, cells, clamp } from "../joinery.ts"
import { festival, timber, tiles } from "../materials.ts"

// 正脊下收弧，四翼上扬。腰檐只取最外三垄，空出侧窗与楼梯。
function slope(p: Sample) {
  const [x, y, z] = cells(p)
  const { a, b, rise, wing, skirt, tone, oct } = p.params
  const u = Math.abs(x), v = Math.abs(z)
  const i = a - u, j = b - v, k = Math.max(i, j)
  const diagonal = oct ? (i + j - oct) * 0.71 : Infinity
  if (diagonal < 0) return
  const course = Math.min(i, j, diagonal)
  if (skirt && course > 2) return
  const run = Math.min(a, b)
  const t = course / run
  const along = course === i ? v : course === j ? u : u - v
  const hip = oct ? Math.abs(Math.min(i, j) - diagonal) < 0.53 || (i === j && i > 2 * oct) : i === j
  const ridge = hip || course === run
  const flare = wing * Math.max(0, 1 - (k - oct / 2) / (run * 0.82)) ** 2
  const rib = along % 3 === 0 && !ridge && course >= 1
  const h = 1.8 + rise * (0.32 * t + 0.68 * t ** 2.3) + flare + (ridge ? 1.2 : rib ? 0.5 : 0)
  const half = Math.round(h * 2)
  const below = Math.ceil(half / 2) - y - 1
  const tile = ["teal", "clay", "blue"][tone]
  if (below < 0) return
  if (!below) {
    if (ridge) return (course + along) % 5 === 0 ? "light" : "gold"
    if (course < 1 && (k - oct <= 2 || along % 5 === 0)) return along % 5 ? "gold" : "wick"
    if (Math.abs(i - j) === 1 && k > 2 && !oct) return "ridge"
    const skin = course < 1 ? (tone === 1 ? "teal" : "ridge") : tile
    return half % 2 ? skin + "Half" : skin
  }
  if (ridge && below <= 2) return below === 2 ? "carve" : "gold"
  if (course < 1) {
    if (below === 1) return k % 4 ? "plum" : "jamb"
    if (below === 2 && along % 2 === 0) return "bamboo"
    return
  }
  if (course < 2 && below === 2) return k % 2 === 0 ? "carve" : "cedar"
  if (below <= Math.ceil(1 + 1.4 * t)) return below === 1 ? tile : "beam"
}

export default defineBuilding({
  name: "檐上听铃 · 织金瓦", namespace: "ram-fair-roof",
  palette: { ...timber, ...festival, ...tiles },
  params: { a: 13, b: 11, rise: 6, wing: 3, skirt: 0, tone: 0, oct: 0 },
  normalize(p) {
    const a = clamp(p.a, 4, 25), b = clamp(p.b, 4, 25)
    return {
      a, b, wing: clamp(p.wing, 1, 4), rise: clamp(p.rise, 2, 13),
      skirt: +!!p.skirt, tone: clamp(p.tone, 0, 2), oct: clamp(p.oct, 0, Math.floor(Math.min(a, b) * 0.6)),
    }
  },
  fills: {
    tops: { name: "垂脊和筒瓦", preview: "teal", apply: slope },
    eaves: { name: "出檐", preview: "ridge", apply: slope },
  },
  build({ params }) {
    const { a, b, wing, rise, skirt, oct } = params
    const parts: Node[] = []
    const last = Math.min(a, b)
    for (let s = 0; s <= Math.min(last, skirt ? oct + 2 : last); s++) {
      const x = a - s, z = b - s
      const top = Math.ceil(3 + wing + rise * (s / last))
      const piece = (id: string, i: number, j: number, k: number, l: number) => {
        if (i <= k && j <= l) parts.push(box(id + s, s < 2 ? "eaves" : "tops", [i, 0, j], [k, top, l], params))
      }
      for (const q of [-1, 1]) {
        if (q > 0 || z) piece(q > 0 ? "front" : "back", -x, q * z, x, q * z)
        if (q > 0 || x) piece(q > 0 ? "east" : "west", q * x, 1 - z, q * x, z - 1)
      }
    }
    for (const i of [-1, 1]) for (const j of [-1, 1]) {
      const id = i + "-" + j
      const x = i * (a - Math.floor(oct / 2)), z = j * (b - Math.ceil(oct / 2))
      const y = wing + (oct ? 0 : 2)
      parts.push(
        box("horn-" + id, "gold", [x, y, z], [x, y + 1, z]),
        box("tip-" + id, "rattan", [x, y + 2, z]),
        box("lantern-" + id, "flame", [x, y - 2, z]),
        box("drops-" + id, "tassel", [x, y - 3, z]),
      )
    }
    if (!skirt) {
      const d = Math.abs(a - b)
      const top = (id: string, t: number, h: number, fill: string) => parts.push(
        box(id, fill, [a > b ? t : 0, rise + h, a > b ? 0 : t]),
      )
      if (d) for (const q of [-1, 1]) {
        top("gilt-" + q, q * d, 3, "gold")
        top("tail-" + q, q * (d + 1), 3, "gold")
        top("wink-" + q, q * (d + 1), 4, "rattan")
        top("wing-" + q, q * (d + 2), 3, "gilt")
      }
      top("cap", 0, 3, "ridge")
      top("flame", 0, 4, "light")
      top("gold", 0, 5, "rattan")
    }
    return parts
  },
  cameras: [{ id: "roof", name: "飞甍", eye: [22, 23, 46], target: [0, 4, 0], fov: 29, rect: [0, 0, 1, 1] }],
})
