import { defineBuilding, type Sample } from "astra-canvas"
import { camera, clamp, Workshop } from "../../joinery.ts"
import { enamels } from "../../lacquer.ts"

// 平舱上开两处五格宽的码头。收艏快，收艉缓，浮水线在格号 0。
export function station(x: number) {
  const u = x > 0 ? clamp((x - 12) / 15) : clamp((-x - 12) / 18)
  const beam = Math.max(1, Math.round(9 - 8.35 * u ** 1.8))
  const deck = 4 + (x > 18 ? Math.ceil((x - 18) / 2.4) : x < -21 ? Math.ceil((-21 - x) / 2.6) : 0)
  const keel = -2 + Math.round(7 * u ** 3)
  return { beam, deck, keel }
}

function inlay(x: number, z: number, beam: number) {
  const r = Math.abs(z)
  if (Math.abs(x) <= 3 && r <= 3) {
    const d = r + Math.abs(x)
    if (d === 0) return "candle"
    if (d === 1 || (d === 2 && (!r || !x))) return "velvet"
    if (d === 3) return "brass"
    return "wine"
  }
  if (r === beam) return Math.abs(x) < 3 ? "oak" : "brass"
  if (Math.abs(x) <= 3) {
    if (Math.abs(x) === 3) return r % 4 ? "wood" : "lamp"
    return Math.abs(x) === 2 ? "lacquer" : "yellowWood"
  }
  if (r <= 1 && Math.abs(x) < 20) {
    const w = (Math.abs(x) + 1) % 6
    if (w === 0) return r ? "wine" : "brass"
    if (w === 1 || w === 5) return r ? "ochre" : "velvet"
    if (w === 3 && !r) return "candle"
    return r ? "cinnabar" : "berry"
  }
  if (r === 2 || r === beam - 1) return "wood"
  if (r === beam - 2 && x % 6 === 0) return "candle"
  return (x + 4) % 7 === 0 ? "board" : "oak"
}

function hull({ local: [X, Y, Z], params: { beam, deck } }: Sample) {
  const x = Math.floor(X),
    y = Math.floor(Y),
    z = Math.abs(Math.floor(Z))
  const h = deck - y
  const side = Math.max(0, beam - (h < 2 ? 0 : h < 4 ? 1 : h < 5 ? 2 : h < 6 ? 3 : 5))
  if (z > side) return
  if (h === 0) return inlay(x, z, beam)
  if (y <= 0) return z === side || !z ? "soot" : "wood"
  if (z < side) return h === 1 ? "wine" : "wood"
  if (h === 1) return x % 6 === 0 ? "lamp" : x % 3 === 0 ? "ochre" : "wine"
  if (h === 2) return x % 6 === 0 ? "teal" : x % 2 === 0 ? "brass" : "lacquer"
  if (h === 3) return x % 6 === 0 ? "candle" : "tile"
  return "ink"
}

export default defineBuilding({
  name: "金鳞舷 · 迎客甲板",
  namespace: "meiting-hull",
  environment: "ink",
  palette: enamels(
    "berry brass candle cinnabar ink lacquer lamp oak ochre rail soot teal tile velvet wine wood board yellowWood lantern",
  ),
  fills: { strakes: { name: "乌木龙骨与铜包舷", preview: "wood", apply: hull } },
  build() {
    const s = new Workshop()
    for (let x = -29; x <= 27; x++) {
      const p = station(x),
        { beam, keel, deck } = p
      s.box("strake-" + x, "strakes", [x, keel, -beam], [x, deck, beam], p)
      if (Math.abs(x) <= 2 || beam < 3) continue
      for (const k of [-1, 1]) {
        const id = x + "." + k,
          z = k * beam
        if (Math.abs(x) % 5 === 3) {
          s.box("block-" + id, "lacquer", [x, deck + 1, z])
          s.box("cap-" + id, "brass", [x, deck + 2, z])
          if (Math.abs(x) <= 18) s.box("lamp-" + id, "lantern", [x, deck + 3, z])
        } else {
          s.box("rail-" + id, beam === station(x - 1).beam && beam === station(x + 1).beam ? "rail" : "cinnabar", [
            x,
            deck + 1,
            z,
          ])
        }
      }
    }
    return s.parts
  },
  cameras: [
    camera("deck", "甲板", [41, 35, 54], [0, 3, 0], 44),
    camera("lines", "龙骨", [6, 3.5, -80], [0, 3, 0], 30, 23),
  ],
})
