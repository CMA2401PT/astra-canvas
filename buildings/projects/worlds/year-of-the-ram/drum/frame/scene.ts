import { defineBuilding } from "astra-canvas"
import { Workshop, camera } from "../../joinery.ts"
import { paint, signs, type Paint } from "../../gate/mason.ts"
import { bronze, stone, wood } from "../../gate/paint.ts"
import lamp from "../../gate/ornaments/scene.ts"
import roof from "../../gate/roof/scene.ts"
import { anchor, floorPoint, stagePlane } from "../stage.ts"

// 后梁退到鼓腹之后。前柱在外沿，台下能看见完整的春字。
const timber: Paint = (x, y, z) => {
  const { u, v } = stagePlane(x, z)
  const w = Math.abs(u), d = Math.abs(v + 4.95)
  const a = Math.abs(w - 23.3), b = Math.abs(d - 6.35)
  const r = Math.max(a, b)
  if (r < 2.3 && y <= 8) {
    if (y === 5) return "ash"
    if (y === 6) return "carved"
    if (y === 7 && r <= 1.9) return "pearl"
    if (y === 8 && r <= 1.9) return "gilt"
    return
  }
  if (r <= 1.38) {
    if ([9, 16, 22, 25, 32, 38, 40].includes(y)) return "gilt"
    if ([17, 33].includes(y)) return "umber"
    if (y % 8 === 2) return "ingot"
    return a < 0.85 ? "silk" : "vermilion"
  }
  if (r < 1.9 && (y === 9 || y === 18 || y === 32)) return "gilt"
  if (r < 2.3 && (y === 20 || y === 34)) return "ember"
  if (y >= 38 && y < 45) {
    const tier = y - 38
    if (w < 15 && v > -5) return
    if (a + b < 3.2 + tier && r <= tier + 1.6) {
      if (tier === 1 || tier === 3) return r > tier + 0.7 ? "gilt" : "maple"
      if (r < 2.4) return "turquoise"
      return Math.floor(a + b) % 2 ? "gilt" : "navy"
    }
    if (a <= 1.7 && d <= 7.4) return tier % 2 ? "maple" : "umber"
    if (d < 8 && w <= 26 && tier >= 3 && v < -3) return tier === 4 ? "vermilion" : "gilt"
    if (b < 0.9 && w <= 24 && tier >= 2) return tier === 2 ? "vermilion" : tier === 3 ? "gilt" : "umber"
  }
  if (a < 1.3 && d < 7 && (y === 14 || y === 21 || y === 31 || y === 35)) {
    return y === 21 ? "turquoise" : y === 31 ? "gilt" : "umber"
  }
  if (a < 0.65 && d < 6 && (y === 15 || y === 16)) return d < 1 ? "ember" : "lacquer"
  if (a < 1.2 && d < 6 && y >= 27 && y <= 30) {
    const mark = Math.abs(y - 28.5) + Math.abs(d - 2.7)
    return mark < 1.45 ? "sun" : mark < 2.5 ? "turquoise" : "vermilion"
  }
  if (v < -10.4 && v > -12.1 && y > 28 && w < 23) {
    const cap = y - 45 + Math.max(3, 0.76 * (w - 7))
    if (cap < 0) return
    if (cap < 1.6) return "gilt"
    if (cap < 3) return "turquoise"
    if (Math.floor(w) % 6 === 0) return "maple"
    return y % 2 ? "glass" : "ember"
  }
}

const cradle: Paint = (x, y, z) => {
  const { u, v } = stagePlane(x, z)
  const w = Math.abs(u), d = Math.abs(v)
  const beam = Math.abs(d - 5.4)
  if (y <= 7 && w <= 18.5 && d < 8.2) {
    if (y === 5) return "jasper"
    if (y === 6) return d < 7.4 ? "mulberry" : "plum"
    return w < 17.8 ? "gilt" : "umber"
  }
  if (y >= 8 && y <= 18 && beam <= 1.75) {
    const diag = Math.min(Math.abs(w - y + 2), Math.abs(w + y - 23))
    if (w < 18 && y === 8) return "umber"
    if (w < 16 && y === 9) return w % 6 < 1.4 ? "sun" : "ingot"
    if (w > 15 && w < 17 && y < 14) return "vermilion"
    if (diag < 1.7) return diag > 1.1 ? "gilt" : "maple"
    if (w >= 12 && w < 16 && y < 16) return "umber"
  }
  if (y < 15 && d <= 6 && Math.abs(w - 15) < 1.8) return y % 3 ? "vermilion" : "gilt"
}

export default defineBuilding({
  name: "垂花鼓架",
  namespace: "drum-timber",
  environment: "ink",
  palette: { ...bronze, ...stone, ...wood },
  fills: {
    stageFrame: paint("垂花大木与后屏", "vermilion", timber),
    cradle: paint("叉架与托木", "umber", cradle),
  },
  build() {
    const stage = new Workshop()
    stage.box("timber", "stageFrame", [-24, 5, -34], [34, 44, 24])
    stage.box("stand", "cradle", [-14, 5, -24], [24, 18, 14])
    stage.put("crown", roof, [8.5, 45, -8.5], { a: 30, b: 12, rise: 10, kick: 7, gable: 1, finial: 0 }, -45)
    // 斜向格网下补上正脊中宝珠与两处鸱吻的座金。
    stage.bulb("boss-base", "gilt", [8.5, 55, -8.5], [2.1, 1.2, 2.1])
    stage.bulb("boss", "sun", [8.5, 56, -8.5], [1.2, 1.65, 1.2])
    for (const s of signs) {
      const name = s < 0 ? "gong" : "shang"
      stage.box(name + "-ridge", "gilt", anchor(26.16 * s, 54, -4.95))
      stage.put(name + "-eaves", roof, floorPoint(s * 24.2, 21, -5),
        { a: 8, b: 6, rise: 4, kick: 3, gable: 0, skirt: 3, finial: 0 }, -45)
      for (const h of [18, 38]) {
        stage.wire(name + "-arm-" + h, "umber",
          [floorPoint(s * 23.3, h, 1.45), floorPoint(s * 27, h, 5)], 0.83)
        stage.put(name + "-lantern-" + h, lamp, anchor(s * 27, h - 1, 5), { kind: 2 })
      }
      for (const high of [0, 1]) {
        const h = high ? 39 : 19
        stage.wire(name + "-rear-" + h, "maple",
          [floorPoint(s * 23.3, h, -11), floorPoint(s * 23, h, -15)], 0.81)
        stage.put(name + "-bells-" + h, lamp, anchor(s * 23, h - 1, -15), { kind: 1 })
      }
    }
    return stage.parts
  },
  cameras: [camera("frame", "乐台", [-91, 46, 91], [5, 26, -5], 32)],
})
