import { defineBuilding, type Node } from "astra-canvas"
import cloudTree from "../../../../../shared/nature/trees/cloud-tree/scene.ts"
import { Workshop } from "../../joinery.ts"
import { at, box, paint, signs, type Paint } from "../../gate/mason.ts"
import { bronze, garden, stone, wood } from "../../gate/paint.ts"
import lamp from "../../gate/ornaments/scene.ts"
import roof from "../../gate/roof/scene.ts"

// 扇面听席。正对鼓轴的中央走道保持开敞，两弧座位都可从侧面进出。
const gallery: Paint = (x, y, z) => {
  const r = Math.round(Math.hypot(x, z))
  const d = Math.abs(x + z)
  if (r < 25 || r > 38 || x > -8 || z < 16) return
  const side = d > 7
  if (!side || z <= 16 || x >= -9) {
    if (y) return
    if (r === 38 || r === 25) return "pearl"
    if (d === 7) return r % 5 === 0 ? "sun" : "gilt"
    if (d === 6) return "navy"
    if (!d && r % 4 === 0) return "ember"
    return "ash"
  }
  const row = Math.floor((r - 25) / 4)
  const rise = +(row >= 2)
  const band = (r - 25) % 4
  const remote = x <= -34 || z >= 35
  if (y < rise) return "jasper"
  if (y === rise) {
    if (d === 8 || remote) return (x - z) % 4 ? "maple" : "ember"
    return "warm"
  }
  if (remote || d <= 10) {
    if (y === rise + 1 && band === 3 && row === 1) return "marbleStep"
    return
  }
  if (band === 1 && row < 3 && y === rise + 1) return "shelf"
  if (band === 2 && row < 3 && y === rise + 1) return d % 3 ? "scarlet" : "gilt"
  if (r === 38 && y === 2) return "lacquer"
}

const booth: Paint = (u, y, z, { side }) => {
  const x = Math.abs(u)
  if (!y) {
    if (x === 6 || Math.abs(z) === 4) return "carved"
    return (x + z) % 3 ? "warm" : "maple"
  }
  if (x === 5 && Math.abs(z) === 3) {
    if (y === 1) return "marble"
    return y === 2 || y === 7 ? "gilt" : "carmine"
  }
  if (y === 8) {
    if (x >= 5 || Math.abs(z) >= 3) return "mulberry"
    if (x % 4 === 0 || !z) return "maple"
    if (x === 2 && Math.abs(z) === 2) return "ember"
    return "umber"
  }
  // 茶寮染青，糕铺染绯。案后垂帘两端比正中低一层。
  if (x <= 4 && z === -1 && y >= 5) {
    if (y === 7) return "umber"
    if (y === 6) return x % 4 === 0 ? "gilt" : side ? "turquoise" : "silk"
    if (x === 4) return "ember"
    if (x === 3) return side ? "jade" : "scarlet"
  }
  if (z === -3 && x <= 4) {
    if (y === 1 || y === 6) return "umber"
    if (x === 3 || y === 3) return "lattice"
    if (!x || x === 4) return "maple"
    return y === 4 ? "glass" : "sun"
  }
  if (x === 4 && Math.abs(z) < 3) {
    if (u === 4 && z === -2) return
    if (y === 1) return "maple"
    if (y === 2 && !z) return side ? "fernPot" : "tulip"
    if (y === 2 && z === -1) return side ? "books" : "pastry"
    if (y === 2 && z === 2) return "candle"
  }
  if (z === 0 && x <= 3) {
    if (y === 1) return x % 2 ? "maple" : "ingot"
    if (y === 2 && x === 2) return side ? "bamboo" : "azalea"
    if (y === 2 && x === 1) return side ? "tea" : "candle"
    if (y === 2 && !x) return side ? "tea" : "pastry"
  }
  if (z === -2 && x <= 2) {
    if (y === 1) return "mulberry"
    if (y === 2 && !x) return side ? "books" : "pastry"
    if (y === 2 && x === 2) return side ? "fernPot" : "tulip"
  }
  if (z === 2 && x % 2 === 1 && y === 1) return "frame"
}

const planter: Paint = (u, y, z, {}, random) => {
  const d = Math.hypot(u, z)
  if (d > 4.1) return
  if (!y) return d > 3 ? "jasper" : "moss"
  if (y === 1) return d > 3 ? "marbleStep" : d < 2.6 ? "moss" : random() < 0.5 ? "flower" : "shrub"
  if (y === 2 && d < 3 && d > 1.9 && random() < 0.36) return random(2) < 0.3 ? "ruby" : "bloom"
}

export default defineBuilding({
  name: "听春席与茶寮",
  namespace: "drum-gallery",
  environment: "ink",
  palette: {
    ...stone, ...wood, ...bronze, ...garden,
    books: { name: "茶经", color: "#976543", pattern: "plank" },
    bamboo: { name: "清竹", color: "#a5cc45", shape: "fence" },
    tulip: { name: "小绒花", color: "#d24334", shape: "fence" },
    fernPot: { name: "盆栽", color: "#397438", shape: "fence" },
    azalea: { name: "小杜鹃", color: "#f8abba", shape: "fence" },
    candle: { name: "烛焰", color: "#e65f3e", shape: "fence", glow: 0.6 },
    tea: { name: "茶瓯", color: "#ae7457", shape: "fence" },
    pastry: { name: "糕点", color: "#f8e4bf", shape: "slab" },
  },
  fills: {
    gallery: paint("扇形听席", "maple", gallery),
    booth: paint("茶案与坐榻", "warm", booth),
    planter: paint("花坞", "moss", planter),
  },
  build({ seedFor }) {
    const nodes: Node[] = [
      box("seating", "gallery", [-35, 0, 15], [-8, 2, 35]),
      box("tea-apron", "ash", [7, 0, 24], [10, 0, 34]),
      box("cake-apron", "ash", [-37, 0, 0], [-26, 0, 1]),
      box("tea-threshold", "gilt", [9, 0, 25], [9, 0, 33]),
      box("cake-threshold", "gilt", [-36, 0, 0], [-28, 0, 0]),
    ]
    for (const [i, [x, z]] of [[-32, -5], [15, 29]].entries()) {
      const id = i ? "tea" : "cakes"
      const stall = new Workshop()
      stall.box("counter", "booth", [-6, 0, -4], [6, 8, 4], { side: i })
      stall.put("cover", roof, [0, 9, 0], { a: 8, b: 5, rise: 4, kick: 3, gable: 1, finial: 0 })
      for (const s of signs) stall.put("lamp-" + s, lamp, [4 * s, 8, 4], { kind: 1 })
      nodes.push({
        id, kind: "group", children: stall.parts.map(p => ({ ...p, id: id + "-" + p.id })),
        transform: i ? { translate: [x + 1, 0, z], rotate: -90 } : { translate: [x, 0, z] },
      })
    }
    for (const [i, [x, z, height, width]] of [
      [-32, -14, 18, 15], [-16, -21, 14, 13], [24, 21, 18, 17], [30, 12, 13, 12],
      [28, -16, 17, 15], [21, -25, 21, 17], [8, -30, 16, 13],
    ].entries()) {
      const name = "blossom-" + i
      nodes.push(
        box(name + "-bed", "planter", [-4, 0, -4], [4, 2, 4], {}, [x, 0, z]),
        at(name + "-tree", cloudTree, [x, 2, z], { width, height, blossom: +(i % 4 !== 1) }, seedFor(name)),
        at(name + "-light", lamp, [x - Math.sign(x) * 3, 0, z], { kind: 5 }),
      )
    }
    for (const [i, [x, z]] of [[-33, 18], [-31, 22], [-20, 32], [-10, 35]].entries())
      nodes.push(at("light-" + i, lamp, [x, 1, z], { kind: 5 }))
    return nodes
  },
})
