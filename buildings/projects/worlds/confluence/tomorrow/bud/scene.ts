import { defineBuilding, type Point } from "astra-canvas"
import { paint, ceramic, indigo, library, lights, garden } from "../paints.ts"
import { Frame, clamp, eye, gallery, profile, radial, steps } from "../shape.ts"
import { flowerBed, reading, trim } from "../reading.ts"

export default defineBuilding({
  name: "归档花房 · 从线稿到玉兰",
  namespace: "rookery-bud",
  environment: "coast",
  seed: 201,
  params: { radius: 17, rise: 38, draft: 0, turn: 0 },
  normalize: (p) => ({
    radius: Math.round(clamp(p.radius, 10, 22)),
    rise: Math.round(clamp(p.rise, 23, 53)),
    draft: +(p.draft > 0.5),
    turn: clamp(p.turn, -38, 38),
  }),
  palette: paint(ceramic, indigo, library, lights, garden, "glass clear"),
  fills: trim,
  cameras: gallery(
    eye("bud", "待放的花房", [-17, 18, 73], [0, 17, 0], 42),
    eye("books", "书间", [0, 4, 21], [0, 6, 0], 64),
  ),
  build({ params: { radius: r, rise: h, draft, turn }, random }) {
    const g = new Frame()
    g.disc("floor", "pavement", [0, -1, 0], r + 1.25)
    const body = g.group("petals", "花瓣扣合", [0, 0, 0], turn)
    const size = profile([0.8, 0.92, 1, 0.97, 0.85, 0.58, 0.27])
    const arc = profile([0.29, 0.45, 0.52, 0.48, 0.39, 0.23, 0.011])
    for (let i = 0; i < 4; i++) {
      const petal = body.group("blade-" + i, draft ? "经纬稿" : "釉面叶")
      const a = [1.16, 2.48, -2.48, -1.16][i]
      const height = h * [0.87, 1, 0.93, 0.75][i]
      const sway = (random("draft") - 0.5) * 0.16
      const at = (u: number, t: number, d = 0): Point => {
        const ru = size(t) * r + Math.sin(Math.PI * u) * r * 0.12 * Math.sin(t * Math.PI)
        const angle = a + (2 * u - 1) * arc(t) + (sway + 0.37) * t * t
        return radial([0, t * height, 0], ru + d, angle)
      }
      if (!draft) {
        petal.skin("petal", i % 2 ? "ivory" : "white", 6, 17, at)
        petal.line(
          "mid",
          "shell",
          steps(17, (t) => at(0.5, t, 0.6)),
          1.16,
        )
        for (const [k, value] of [0.21, 0.78].entries()) {
          petal.line(
            "rib-" + k,
            "rim",
            steps(17, (t) => at(value, t, 0.09)),
          )
        }
        for (const side of [0, 1]) {
          petal.line(
            "bone-" + side,
            "white",
            steps(17, (t) => at(side, t)),
            1.15,
          )
          petal.line(
            "rim-" + side,
            "gold",
            steps(17, (t) => at(side, t, -1.06)),
          )
        }
        petal.bulb("lamp", "honey", at(0.5, 1), [1.04, 1.2, 1.1])
      } else {
        // 记录未完成的次序，半片叶脉停在空中，另一片刚合到叶尖。
        const finish = [0.45, 0.76, 1, 0.65][i]
        for (let j = 0; j <= 4; j++) {
          const top = finish - (j === 2 ? 0 : 0.05 * random("cut-" + i + "-" + j))
          const color = j % 2 ? "brass" : "gold"
          petal.line(
            "thread-" + j,
            color,
            steps(14, (t) => at(j / 4, t * top)),
          )
          petal.bulb("end-" + j, "lamp", at(j / 4, top), [0.94, 0.94, 0.94])
        }
        for (let j = 0; j <= 8 * finish; j++) {
          const y = j / 8
          petal.line(
            "rung-" + j,
            j % 2 ? "rim" : "gold",
            steps(6, (u) => at(u, y)),
          )
        }
      }
    }
    const j = Math.floor(r * 0.43)
    const x = Math.floor(r * 0.39)
    const h0 = Math.floor(h * 0.17)
    const room = g.group("hall", "借书窗", [0, 0, j])
    if (!draft) {
      reading(room, x, h0, j + 4)
      room.disc("deck", "ivory", [0, h0 + x + 2, -j], r * 0.52, 2)
      room.disc("ring", "gold", [0, h0 + x + 2, -j], r * 0.56)
      room.disc("balcony", "vines", [0, h0 + x + 4, -j], r * 0.42, 1)
      if (h > 30) {
        const top = room.group("lantern", "楼中之楼", [0, h0 + x + 5, -j + 2])
        const w = Math.max(3, x - 2)
        reading(top, w, Math.round(h * 0.1), w)
        top.bulb("bud", "vines", [0, Math.round(h * 0.1) + w + 3, -2], [w * 0.93, 1.87, w * 0.85])
      } else {
        room.disc("heart", "lamp", [0, h0 + x + 5, -j], 1.34, 4)
      }
      for (const side of [-1, 1]) {
        flowerBed(room.group("plants" + side, "窗边", [side * (x + 2), 0, 3]), [0, 0, 0], 1, side === 1 ? 1 : 0)
        const edge = radial([0, 0, 0], r * 0.65, side * 1.09)
        g.line("mast" + side, "rim", [edge, [side * r * 0.37, h0 + x + 2, 0]], 0.93)
      }
    } else {
      const levels = Math.floor(h * 0.44)
      for (const s of [-1, 1]) {
        room.box("pier" + s, "ivory", [s * x, 0, -j - 4], [s * x, levels, -j - 4])
        room.box("truss" + s, "gold", [s * x, 0, -j - 3], [s * x, levels, -j - 3])
        room.box("corner" + s, "white", [s * x, 0, 1], [s * x, h0 + 1, 1])
        room.line(
          "edge" + s,
          "gold",
          [
            [s * x, h0 + 1, 1],
            [s * x, levels, -j - 4],
          ],
          0.91,
        )
      }
      room.box("rafters", "ivory", [-x, levels, -j - 4], [x, levels, -j - 4])
      room.box("workbench", "shelf", [-x + 1, 0, -j - 2], [x - 1, 3, -j - 2], { radius: 0, spring: 0 })
      room.box("ruler", "maple", [-x + 1, 4, -j - 2], [x - 1, 4, -j - 1])
      room.box("drafting", "silk", [-1, 5, -j - 1], [1, 5, -j - 1])
      room.box("torch", "honey", [-x + 2, 5, -j - 2])
      room.line(
        "arch",
        "gold",
        steps(12, (t) => [x * Math.cos(t * Math.PI), h0 + 1 + x * Math.sin(t * Math.PI), 1]),
      )
    }
    return g.parts
  },
})
