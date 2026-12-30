import { defineBuilding, type Node } from "astra-canvas"
import { box, limit, paint, type Paint } from "../mason.ts"
import { bronze, tile, wood } from "../paint.ts"

const defaults = { a: 20, b: 11, rise: 7, kick: 4, skirt: 0, gable: 1, finial: 0 }

function plan({ a, b, rise, kick, skirt, gable, finial }: Record<string, number>) {
  a = limit(a, 4, 36)
  b = limit(b, 4, a)
  rise = limit(rise, 3, 16)
  return { a, b, rise, kick: limit(kick, 0, rise + 1), skirt: limit(skirt, 0, b - 2), gable: +!!gable, finial: +!!finial }
}

// 正脊之下，歇山先留一面竖立山花。副檐收进裙墙。檐尖和脊吻均沿各自屋面生长。
const course: Paint = (u, y, v, { a, b, rise, kick, skirt, gable, finial }) => {
  const x = Math.abs(u), z = Math.abs(v)
  const i = a - x, j = b - z
  const inset = Math.min(i, j), corner = Math.max(i, j)
  const along = i < j ? z : x
  const shoulder = !skirt && gable ? Math.floor(b * 0.47) : b
  const t = Math.min(1, (inset >= shoulder ? j : inset) / (skirt || b))
  const sweep = kick * Math.max(0, 1 - corner / (0.8 * b)) ** 2
  const line = 1.6 + (rise - 1.6) * (0.16 * t + 0.84 * t ** 2.15) + sweep
  const hip = i === j && i <= shoulder
  const crest = !skirt && !z && i >= shoulder
  const rake = !skirt && i === shoulder && j >= shoulder
  const lip = !inset || hip || crest || rake
  const rib = along % 3 === 0 && Math.abs(i - j) > 1
  const steps = Math.round(2 * line) + (hip || crest || rake ? 2 : rib && !lip ? 1 : 0)
  const top = Math.ceil(steps / 2) - 1, d = y - top
  const tip = i - shoulder
  if (!skirt && !z && tip >= -2 && tip < 2 && a - shoulder >= 3) {
    const h = y - rise
    if (tip === 0 && h === 1) return "gilt"
    if (tip === 1 && h === 1) return "giltStep"
    if (tip === -1 && h >= 0 && h <= 2) return h === 2 ? "pin" : "gilt"
    if (tip === -2 && h === 1) return "giltStep"
  }
  if (skirt && inset >= skirt) {
    if (inset === skirt) {
      if (y === rise) return "umber"
      if (y === rise - 1) return "gilt"
      if (y < rise - 1) return "maple"
    }
    return
  }
  if (d > 0) {
    if (finial && !x && !z && d <= 5) return ["", "chin", "gilt", "sun", "gilt", "pin"][d]
    if (!corner && d <= 2) return d === 2 ? "pin" : "gilt"
    if (hip && inset === 2 && d === 1 && b >= 8) return "giltStep"
    if (crest && x % 5 === 0 && d === 1 && (x || !finial)) return "giltStep"
    return
  }
  if (!d) {
    if (lip) return !inset && !hip && along % 6 === 0 ? "ember" : "gilt"
    if (corner - inset === 1 && inset < shoulder) return steps % 2 ? "chinStep" : "chin"
    if (rib) return steps % 2 ? "ribStep" : "rib"
    return steps % 2 ? "tealStep" : "teal"
  }
  if (!inset) {
    if (d === -1) return along % 4 ? "vermilion" : "ochre"
    if (d === -2 && along % 2 === 0) return "mulberry"
    if (!corner && d > -5) return d === -3 ? "ember" : "pin"
    return
  }
  if (rake && y >= 1) {
    if (d === -1) return "turquoise"
    if (d === -2) return "umber"
    if (z === 0 || y === 1) return "maple"
    if (z === y - 1) return "gilt"
    return "white"
  }
  if (d === -1) return lip ? "chin" : "teal"
  if (d === -2 && (line > 3 || i === j)) return lip ? "turquoise" : "ridge"
  if (d === -3 && line > 5) return "ridge"
  if (inset < 3 && d > -5 && along % 3 === 0) return "maple"
}

export default defineBuilding({
  name: "抱月披金檐",
  namespace: "kaitai-tiles",
  environment: "ink",
  params: defaults,
  normalize: plan,
  palette: { ...bronze, ...tile, ...wood },
  fills: {
    course: paint("举折与飞檐", "teal", course),
    soffit: paint("贴金井字平棊", "umber", (u, _y, v, { a, b }) => {
      const i = a - Math.abs(u), j = b - Math.abs(v)
      if (Math.min(i, j) === 2) return (i + j) % 4 === 2 ? "ochre" : "maple"
      const x = Math.abs(u) % 4, z = Math.abs(v) % 4
      if (!x || !z) return x + z ? "mulberry" : "turquoise"
      if (x === 2 && z === 2) return (u + v) % 8 ? "ingot" : "ember"
      return "maple"
    }),
  },
  build({ params: p }) {
    const { a, b, rise, skirt, finial } = p
    const nodes: Node[] = [
      box("ceiling", "soffit", [2 - a, 0, 2 - b], [a - 2, 0, b - 2], p),
    ]
    const extent = Math.max(rise + (finial ? 5 : 2), p.kick + 4)
    if (!skirt) {
      nodes.push(box("crown", "course", [-a, 0, -b], [a, extent, b], p))
    } else {
      for (const side of [-1, 1]) {
        const end = a - skirt, edge = b - skirt
        nodes.push(
          box("lower-" + side, "course", [-a, 0, side * b], [a, extent, side * edge], p),
          box("hip-" + side, "course", [side * a, 0, 1 - edge], [side * end, extent, edge - 1], p),
        )
      }
    }
    return nodes
  },
})
