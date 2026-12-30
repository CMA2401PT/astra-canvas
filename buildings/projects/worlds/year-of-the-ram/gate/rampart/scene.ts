import { defineBuilding, type Node } from "astra-canvas"
import { at, box, paint, signs, terraceEdge, type Paint } from "../mason.ts"
import { bronze, stone, wood } from "../paint.ts"
import hall from "../hall/scene.ts"
import lamp from "../ornaments/scene.ts"
import roof from "../roof/scene.ts"

// 流云一侧以卷叶收尾，另一侧伸向券顶。三道门洞各有金券、玉券和深处的暗券。
const cloud = [
  "    **    ",
  "   *  * **",
  " **  * *  ",
  "*   *  * *",
  "* *  ** * ",
  " **       ",
]

const carving: Paint = (u, y, v, { side }, random) => {
  const x = Math.abs(u), z = Math.abs(v)
  const a = side ? 13 : 22, b = side ? 12 : 14
  const height = side ? 22 : 26
  const radius = side ? 7.35 : 12.35
  const ring = Math.hypot(x, Math.max(0, y - 6)) - radius
  const d = b - z, e = a - x
  const stroke = side ? 9 - x : x - 10
  const relief = cloud[(side ? 20 : 24) - y]?.[stroke] === "*"
  if (!y) {
    if (d < -3) return
    if (x > radius) return d >= 0 ? "grey" : "jasper"
    if (Math.abs(x - Math.floor(radius) + 1) === 0) return z % 6 === 0 ? "ember" : "gilt"
    if (z === b || !z || x === Math.floor(radius) - 2) return "pearl"
    if (x === 2 && z % 4 === 0) return "sun"
    const r = Math.round(Math.hypot(x, z))
    if (r === (side ? 4 : 7)) return "turquoise"
    if (r === (side ? 3 : 6)) return "gilt"
    return (x + z) % 6 ? "marble" : "ash"
  }
  if (y > height) {
    if (d === -1 && x <= a) return terraceEdge(x, y - height)
    return
  }
  if (y === height) return d < -2 ? undefined : d <= 0 ? "pearl" : "marble"
  if (ring < 0) return
  if (d < 0) {
    if (d === -1 && relief) return (x + y) % 3 ? "gilt" : "ember"
    if (ring < 2.9 && d > -4) {
      if (ring >= 2) return d === -1 ? "plum" : undefined
      if (d === -3) {
        if (ring >= 1) return
        return (x + y) % 4 ? "gilt" : "sun"
      }
      return ring < 1 ? "sun" : "ember"
    }
    if (e <= 1 && d >= -2) {
      if (y <= 2) return y === 1 ? "seal" : "pearl"
      if (y >= height - 3) return y === height - 1 ? "marble" : "gilt"
      return e ? "plum" : "vermilion"
    }
    if (y === height - 1 && d >= -2) return d === -2 ? "ash" : "grey"
    if (y === height - 2 && d === -1) return x % 6 ? "plum" : "ember"
    return
  }
  if (ring < 2.9) {
    if (d <= 1) return ring < 1 ? "ochre" : ring < 2 ? "gilt" : "vermilion"
    if (ring < 1) {
      if (!z) return (x + y) % 3 ? "gilt" : "ember"
      if (z % 5 === 0) return (x + y) % 5 ? "turquoise" : "sun"
      if (z % 5 === 1 || z % 5 === 4) return "umber"
      if (y === 2 || y === 8 || (y > 8 && x % 6 === 0)) return "ember"
      return y < 3 ? "seal" : "vermilion"
    }
    return "plum"
  }
  if (d > 1 && e > 0 && y < height - 1) return
  if (y === 1 || y === height - 1) return "grey"
  if (y === 2) return "jasper"
  if (d === 1) return "plum"
  if (d === 0 && (y === 3 || y === height - 2)) return "vermilion"
  if (e === 0) return "plum"
  return random() < 0.11 ? "vermilion" : "carmine"
}

const endWall: Paint = (u, y, v, {}, random) => {
  const x = Math.abs(u), z = Math.abs(v), n = Math.abs(x - 64)
  const e = Math.min(77 - x, 10 - z)
  if (y > 13) {
    if (!e && !(v === -10 && x >= 53 && x <= 59)) return terraceEdge(z === 10 ? x - 52 : z, y - 13)
    return
  }
  if (y === 13) return e > 0 ? "marble" : "pearl"
  if (e > 1 && y < 12) return
  if (y <= 0) {
    if (y === -13 || y === 0) return "grey"
    if (n % 7 === 0 || z % 7 === 0) return "seal"
    return random() < 0.2 ? "quartz" : "jasper"
  }
  if (y === 12 || y === 1) return "carved"
  if (y === 11 || y === 2) return "plum"
  if (y === 3 && !e) return "gilt"
  const knot = Math.abs(y - 7) + Math.abs(n - 5)
  if (z >= 9 && knot < 4) {
    if (!knot) return "sun"
    if (knot === 1) return "turquoise"
    if (knot === 2) return "gilt"
    return "plum"
  }
  if (n % 5 === 0 && !e && y === 9) return "ember"
  return n > 11 ? "plum" : "carmine"
}

// 云津。门额放在卷棚前沿，背面不透，坐在对面的楼上也不会看到反字。
const inscription = [
  "              #    #   ",
  "  #########    # ##### ",
  "                   # # ",
  "              # #######",
  "  #########    #   # # ",
  "      #          ##### ",
  "     #             #   ",
  "    #    #     # ##### ",
  "   #      #   #    #   ",
  "  ##########  # #######",
  "           #       #   ",
]
const plate: Paint = (u, y, v) => {
  if (v === -1) return "umber"
  if (Math.abs(u) === 13) return y === 0 || y === 12 || y === 6 ? "ember" : "bronze"
  if (y === 0 || y === 12) return "gilt"
  if (inscription[11 - y]?.[u + 12] === "#") return "sun"
  return "navy"
}

// 观景台分三跑登楼，斗拱下保持三格净高。
const ladder: Paint = (u, y, z, { run }) => {
  const x = Math.abs(u)
  const upper = run === 2
  const crest = run === 0 ? z + 24 : upper ? 49 - x : 72 - x
  const level = crest - y
  const rim = run === 0 ? Math.abs(x - 56) : Math.abs(z)
  if (level < 0) return rim === 3 ? level === -1 ? "rail" : level === -2 ? "marbleStep" : undefined : undefined
  if (level > 1 && rim < 3) return
  if (level > 1) return level === 2 ? "gilt" : "jasper"
  if (level === 1) return "grey"
  if (rim === 3) return crest % 4 ? "marble" : "sun"
  return !run ? "south" : u < 0 ? "east" : "west"
}

export default defineBuilding({
  name: "开泰三券与五座灯楼",
  namespace: "kaitai-arches",
  environment: "ink",
  palette: { ...stone, ...wood, ...bronze, quartz: { name: "原石", color: "#a4a7b4", texture: 0.6 } },
  fills: {
    gateway: paint("三重门券", "carmine", carving),
    bastion: paint("两翼锦结", "vermilion", endWall),
    plate: paint("云津金匾", "navy", plate),
    stair: paint("登楼石磴", "marble", ladder),
  },
  build() {
    const nodes: Node[] = [
      box("centre", "gateway", [-22, 0, -17], [22, 30, 17], { side: 0 }),
      box("inscription", "plate", [-13, 0, -1], [13, 12, 0], {}, [0, 20, 18]),
      at("hood", roof, [0, 33, 16], { a: 14, b: 5, rise: 4, kick: 2, finial: 0, gable: 0 }),
      at("heart", hall, [0, 26, 0], { rise: 6 }),
    ]
    for (const s of signs) {
      const id = s < 0 ? "west" : "east"
      nodes.push(
        box(id + "-vault", "gateway", [-13, 0, -15], [13, 26, 15], { side: 1 }, [s * 36, 0, 0]),
        box(id + "-wing", "bastion", [50 * s, -14, -10], [77 * s, 17, 10]),
        at(id + "-knots", lamp, [14 * s, 32, 20], { kind: 4 }),
        at(id + "-pearl", hall, [38 * s, 22, 0], { a: 12, b: 11, rise: 5, chamber: 0 }),
        at(id + "-watch", hall, [68 * s, 13, 0], { a: 10, b: 10, h: 7, rise: 5, upper: 0, kind: 3, chamber: 0 }),
        box(id + "-first", "stair", [53 * s, 0, -23], [59 * s, 15, -11], { run: 0 }),
        box(id + "-second", "stair", [50 * s, 13, -3], [58 * s, 24, 3], { run: 1 }),
        box(id + "-third", "stair", [23 * s, 22, -3], [26 * s, 28, 3], { run: 2 }),
      )
      for (const f of signs) {
        const name = id + (f > 0 ? "-south" : "-north")
        nodes.push(
          at(name + "-flame", lamp, [18 * s, 0, 19 * f], { kind: 3 }),
          at(name + "-lamp", lamp, [47 * s, 0, 17 * f], { kind: 0 }),
          at(name + "-plumb", lamp, [0, 18, 8 * f], { kind: 2 }),
          at(name + "-chain", lamp, [36 * s, 13, 7 * f], { kind: 1 }),
        )
      }
    }
    return nodes
  },
  cameras: [
    { id: "front", name: "南望", eye: [0, 26, 183], target: [0, 17, 0], fov: 32, rect: [0, 0, 1, 1] },
    { id: "under", name: "仰看券顶", eye: [3, 2.5, 32], target: [0, 11, 0], fov: 70, rect: [0, 0, 1, 1] },
    { id: "rear", name: "后庭登楼", eye: [87, 42, -64], target: [45, 18, 0], fov: 42, rect: [0, 0, 1, 1] },
  ],
})
