import { defineBuilding, type Node } from "astra-canvas"
import { at, box, limit, paint, signs, type Paint } from "../mason.ts"
import { bronze, stone, wood } from "../paint.ts"
import hall from "../hall/scene.ts"
import lamp from "../ornaments/scene.ts"

// 从广场北行，依次可以从券中看见三块灯画。西为塔，正中为焰火，东为鲤鱼。
// 图案自上而下。色彩在铺地、门洞两面和殿前垂挂的流苏中重复。
const panels = [
  [
    "      +      ",
    "     #@#     ",
    "   ##@@@##   ",
    "  # +...+ #  ",
    "    #@@@#    ",
    " ####@@@#### ",
    "   #+...+#   ",
    "  ##@@@@@##  ",
    "###++...++###",
  ],
  [
    "  +   #   +  ",
    "   #  +  #   ",
    " #  +   +  # ",
    "  +  @@@  +  ",
    "#+  @@+@@  +#",
    "  +  @@@  +  ",
    " #  + # +  # ",
    "   #  .  #   ",
    "  +   #   +  ",
  ],
  [
    "    ##+      ",
    "   #@@##    +",
    "  @@@++##  ##",
    " @ @@#++##+# ",
    "@@.@@##+@@#  ",
    " @@@##+### + ",
    "  ##++##   ##",
    "   @+#      +",
    "    #        ",
  ],
]
const gem = ["cyan", "silk", "orchid"]
const heart = ["aqua", "ember", "peony"]
const beam = ["sea", "sun", "pearlLight"]
const symbol: Paint = (u, y, z, { route }) => {
  const x = Math.abs(u)
  if (z < 0) return "umber"
  if (x === 8 || y === 0 || y === 10) {
    if (!u || x === 8 && y % 5 === 0) return "sun"
    return "gilt"
  }
  if (x === 7) return gem[route]
  const pixel = panels[route][9 - y][u + 6]
  if (pixel === "+") return beam[route]
  if (pixel === "#") return "gilt"
  if (pixel === "@") return route === 2 ? "ember" : heart[route]
  if (pixel === ".") return route === 2 ? "black" : "sun"
  return gem[route]
}

const ring: Paint = (u, y, v, { route, radius }) => {
  const x = Math.abs(u), z = Math.abs(v)
  const arc = Math.hypot(x, Math.max(0, y - 3))
  if (!y) {
    const r = Math.round(Math.hypot(x, z))
    if (r > radius) return
    if (r === radius || r === radius - 2) return "gilt"
    if (r === radius - 1 || r === 3 || !r) return beam[route]
    if (r <= 2 || u === 0 || x === z) return heart[route]
    return gem[route]
  }
  if (z > 2 || arc < 6) return
  if (arc < 9.3) {
    if (arc < 6.8) return z === 2 ? "gilt" : beam[route]
    if (arc < 7.9) return z === 2 ? heart[route] : "gilt"
    if (z === 2) return
    return (u + y) % 4 ? gem[route] : beam[route]
  }
  if (x <= 10 && x >= 7 && y <= 2) return y === 1 ? "carved" : "giltStep"
  if (x === 9 && !z && y < 12) return y % 4 === 0 ? "gilt" : "maple"
}

const screen: Paint = (u, y, v, { route }) => {
  const x = Math.abs(u), z = Math.abs(v)
  if (!y || !z && y < 2) return
  if (z <= 2) return
  if (y <= 1) return "umber"
  if (y === 2) return "gilt"
  const bead = Math.abs(y - 6) + Math.abs(z - 5)
  if (y < 10) {
    if (!bead) return beam[route]
    if (bead === 1) return "gilt"
    if (bead === 2) return heart[route]
    if (z === 3 || z === 7) return "maple"
    return gem[route]
  }
  if (y === 10) return "umber"
  if (z % 2 === 0) return x % 2 ? "sun" : "lattice"
  return "maple"
}

export default defineBuilding({
  name: "引路灯宫",
  namespace: "kaitai-doors",
  environment: "ink",
  params: { route: 1 },
  normalize: ({ route }) => ({ route: limit(route, 0, 2) }),
  palette: {
    ...stone, ...wood, ...bronze,
    cyan: { name: "碧水", color: "#087685" },
    aqua: { name: "绿松石", color: "#49dec4", glow: 0.18 },
    sea: { name: "琉璃灯", color: "#c4fff0", glow: 0.82 },
    orchid: { name: "绛紫", color: "#673099" },
    peony: { name: "牡丹", color: "#d55bd7", glow: 0.23 },
    pearlLight: { name: "绡灯", color: "#ffceec", glow: 0.8 },
  },
  fills: {
    tablet: paint("三色灯画", "silk", symbol),
    arch: paint("月洞与莲心", "gilt", ring),
    screen: paint("四角画屏", "turquoise", screen),
  },
  build({ params: { route } }) {
    const main = route === 1
    const a = main ? 17 : 14, b = main ? 13 : 11
    const h = main ? 22 : 20
    const nodes: Node[] = [
      at("temple", hall, [0, 0, 0], { a, b, h, rise: main ? 6 : 7, upper: +main, kind: 2, chamber: 0 }),
      box("arch", "arch", [-10, 0, -9], [10, 13, 9], { route, radius: main ? 9 : 7 }),
      box("panel", "tablet", [-8, 0, -1], [8, 10, 0], { route }, [0, h - 10, 4]),
    ]
    for (const s of signs) {
      const key = s < 0 ? "left" : "right"
      nodes.push(
        box(key + "-screen", "screen", [(a - 4) * s, 1, -7], [(a - 4) * s, h - 2, 7], { route }),
        box(key + "-suspension", "pin", [s * 8, h - 1, -4]),
        at(key + "-lamp", lamp, [s * 8, h - 2, -4], { kind: 2 }),
        at(key + "-torch", lamp, [s * 6, 0, b - 1], { kind: 5 }),
        at(key + "-front", lamp, [s * 9, h - 1, b - 1], { kind: 4 }),
        box(key + "-web", "gilt", [s * 9, h - 8, 4], [s * (a - 4), h - 7, 4]),
        box(key + "-stave", "gilt", [s * 9, 8, 0], [s * 9, h - 1, 0]),
        at(key + "-drop", lamp, [s * 7, h - 11, 4], { kind: 1 }),
        box(key + "-link", "pin", [s * 9, h, b - 1], [s * 9, h + 1, b - 1]),
      )
      if (main) {
        nodes.push(
          box(key + "-counter", "mulberry", [s * 10, 1, -5], [s * 11, 1, 5]),
          box(key + "-top", "shelf", [s * 10, 2, -5], [s * 11, 2, 5]),
          at(key + "-desk-lamp", lamp, [s * 11, 1, 4], { kind: 5 }),
        )
      }
    }
    return nodes
  },
})
