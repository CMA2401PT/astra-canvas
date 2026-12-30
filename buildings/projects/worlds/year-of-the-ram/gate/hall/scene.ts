import { defineBuilding, type Node } from "astra-canvas"
import { at, box, limit, paint, signs, type Paint } from "../mason.ts"
import { bronze, stone, wood } from "../paint.ts"
import roof from "../roof/scene.ts"
import lamp from "../ornaments/scene.ts"

// a,b 为含出檐的半宽和半深。下檐围合柱廊，上檐留给悬灯阁。
// kind 0 透亭，1 通堂，2 传灯殿，3 东西角亭。
const defaults = { a: 26, b: 13, h: 7, rise: 7, kind: 1, upper: 1, chamber: 1 }

function plan(p: Record<string, number>) {
  const a = limit(p.a, 7, 36)
  const b = limit(p.b, 7, a)
  const h = limit(p.h, 6, 24)
  return {
    a, b, h, rise: limit(p.rise, 4, 12), kind: limit(p.kind, 0, 3),
    upper: +(!!p.upper && b >= 9), chamber: +(!!p.chamber && b >= 10 && a >= 16),
  }
}

function postDistance(v: number, half: number) {
  const bays = Math.round((half - 4) / 6)
  if (bays < 1) return half - v
  const span = (half - 4) / bays
  return Math.abs(v - Math.round(4 + span * Math.max(0, Math.round((v - 4) / span))))
}

const frame: Paint = (u, y, v, { a, b, h, kind, upper }) => {
  const x = Math.abs(u), z = Math.abs(v)
  const i = a - x, j = b - z
  const e = Math.min(i, j), c = Math.max(i, j)
  const side = i < j
  const along = side ? z : x
  const reach = side ? b : a
  const post = !upper && kind === 2 && !side ? Math.min(Math.abs(along - 6), Math.abs(along - reach)) : postDistance(along, reach)
  const axis = along <= (side ? 2 : kind === 2 ? 4 : 3)
  const underside = h - y
  if (!y) {
    if (e < -1) return
    if (e === -1) return upper ? "gilt" : "carved"
    if (e === 0) return "umber"
    if ((x === 2 && z % 6 === 0 || z === 2 && x % 6 === 0) && !upper) return "ember"
    if (e === 1 || e === 3) return "maple"
    if (!upper && kind !== 2 && (x === 3 || z === 3)) return "mulberry"
    if (kind === 2 && e > 3) return
    return (x + z) % 6 ? "warm" : "maple"
  }

  if (e === 0 && (post === 0 || !c)) {
    if (h >= 17) {
      if (y === 3 || y === h - 6 || y === 9) return "gilt"
      if (y === h - 5) return "turquoise"
      if (y <= 2) return "carved"
    }
    if (y === 1) return upper ? "gilt" : "carved"
    if (underside === 2) return "gilt"
    return "carmine"
  }
  if (underside === 1 && e >= -2 && e <= 3) {
    if (e === -2) return along % 3 ? "maple" : "gilt"
    if (e === -1) return post === 0 ? "sun" : post === 1 ? "turquoise" : "navy"
    if (e === 0) return post === 1 ? "ingot" : "vermilion"
    if (e === 2) return "turquoise"
    return "mulberry"
  }
  if (underside === 2) {
    if (e >= -1 && e <= 1 && (post <= 1 || c < 2)) return post === 1 ? "maple" : "gilt"
    if (e >= -2 && e <= 2 && post === 0) return "shelf"
    if (e === 0) return "umber"
    if (e === 3) return "gilt"
  }
  if (underside === 3 && h >= 7 && e === -1 && (post === 0 || c === 0)) return "turquoise"

  if (!upper && kind !== 1) {
    if (e === 0 && !axis && y === 1 && kind === 0) return "lacquer"
    if (e === 0 && y === 2 && !axis && kind === 0) return "shelf"
    return
  }
  const screen = upper ? 1 : 3
  if (e !== screen && e !== screen - 1) return
  if (axis && !upper) {
    if (underside > 2 && along === (side ? 2 : 3) && h > 7 && y >= h - 3) return "gilt"
    return
  }
  if (e === screen) {
    if (y === 1 && !upper) return "vermilion"
    if (along % 6 === 3 || e === c) return "maple"
    if (y === h - 1) return "ember"
    if (upper || along % 4 === 0) return (along + y) % 4 ? "sun" : "ember"
    return "glass"
  }
  if (e === screen - 1 && c > screen && (!upper || post >= 1)) {
    if (y === 1 && !upper) return "shelf"
    if (y === h - 2 || along % 3 === 0) return "lattice"
  }
}

const furnishings: Paint = (u, y, v, { a, b, h }) => {
  const x = Math.abs(u), z = Math.abs(v)
  const near = Math.abs(z - b + 1)
  if (x > a || z > b || !y) return
  if (x === 0 && z === 0 && y >= h - 3) return y === h - 3 ? "sun" : "pin"
  if (Math.max(x, z) === 1 && y === h - 2) return x * z ? "gilt" : "ember"
  if (x < 4 || z < 2) return
  if (x >= a - 2 && near <= 1) {
    if (y === 1) return "umber"
    if (y === 2) return x === a - 1 ? "ember" : "shelf"
    if (y === 3) return x === a - 1 && near === 0 ? "sun" : undefined
  }
  if (z === b && x < a - 3) return y === 1 ? "shelf" : undefined
  if (z === 3 && x <= 6 && y === 1) return "frame"
  if (x >= 7 && x <= a - 4 && z === 2) {
    if (y === 1) return x % 3 ? "frame" : "maple"
    if (y === 2 && x % 3 === 0) return "chime"
  }
}

export default defineBuilding({
  name: "双檐灯阁",
  namespace: "kaitai-hall",
  params: defaults,
  normalize: plan,
  environment: "ink",
  palette: { ...bronze, ...wood, ...stone, chime: { name: "八音", color: "#996344", pattern: "grain" } },
  fills: {
    timber: paint("丹柱与重栱", "vermilion", frame),
    furniture: paint("坐榻、编钟与团花灯", "warm", furnishings),
  },
  build({ params: { a, b, h, rise, kind, upper, chamber } }) {
    const nodes: Node[] = []
    const skirt = Math.min(6, Math.floor(b * 0.45))
    const upperY = h + 4
    const secondA = a - skirt + 1, secondB = b - skirt + 1
    function tier(id: string, w: number, d: number, base: number, height: number, high: number) {
      const edge = high ? 2 : 4
      const data = { a: w - edge, b: d - edge, h: height, kind, upper: high }
      nodes.push(box(id + "-wood", "timber", [2 - w, 0, 2 - d], [w - 2, height - 1, d - 2], data, [0, base, 0]))
      const apron = upper && !high
      const spire = +(kind === 0 && !apron && w - d <= 2)
      nodes.push(at(id + "-tiles", roof, [0, base + height, 0], {
        a: w, b: d, rise: apron ? 4 : rise, kick: apron ? 5 : Math.min(7, rise + 1),
        skirt: apron ? skirt : 0, gable: +(w - d > 3 && !apron), finial: spire,
      }))
      if (high) return
      for (const s of signs) {
        for (const t of signs) {
          const x = (w - 3) * s, z = (d - 3) * t
          const key = id + "-" + s + "-" + t
          nodes.push(at(key + "-lamp", lamp, [x, base + height - 1, z], { kind: h > 10 ? 2 : 1 }))
          if (w > 15 && kind !== 2) nodes.push(at(key + "-sconce", lamp, [s * 6, base + height - 1, z], { kind: 1 }))
        }
      }
    }
    tier("gallery", a, b, 0, h, 0)
    if (upper) tier("lantern", secondA, secondB, upperY, 6, 1)
    if (chamber) {
      const half = a - 8, deep = b - 8
      nodes.push(box("parlour", "furniture", [-half, 1, -deep], [half, h, deep], { a: half, b: deep, h }))
    }
    return nodes
  },
})
