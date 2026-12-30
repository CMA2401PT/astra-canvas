import { defineBuilding, type Point } from "astra-canvas"
import wing from "../wing/scene.ts"
import lantern from "../lantern/scene.ts"
import { Frame, eye, gallery, profile, steps, tau } from "../shape.ts"
import { ceramic, indigo, garden, library, lights, paint } from "../paints.ts"
import { lamp, rose, trim } from "../reading.ts"

export default defineBuilding({
  name: "候鸟书城 · 未竟之城",
  namespace: "rookery-archive",
  seed: 768,
  environment: "coast",
  params: { height: 133 },
  normalize: ({ height }) => ({ height: Math.min(140, Math.max(128, Math.round(height))) }),
  palette: paint(ceramic, lights, library, garden, indigo),
  fills: trim,
  cameras: gallery(
    eye("main", "双翼", [-34, 54, 273], [-2, 55, 0], 42),
    eye("pearl", "光种", [-29, 81, 82], [0, 69, -1], 47),
    eye("gate", "抵达", [-6, 27, 48], [0, 53, -6], 72),
  ),
  build({ place, params: { height }, seedFor }) {
    const g = new Frame()
    for (const s of [-1, 1]) {
      const id = s === 1 ? "east" : "west"
      g.add(
        place(id, wing, {
          seed: seedFor(id),
          params: { west: s === 1 ? 0 : 1, height: height + (s === 1 ? 0 : 1) },
          transform: s === 1 ? {} : { scale: [-1, 1, 1], translate: [1, 0, 0] },
        }),
      )
    }
    // 书廊前方两层平台。上层以小券拱跨入翼下的第二层阅览室。
    for (const level of [0, 24]) {
      const deck = g.group("floor-" + level, "光庭 · " + (level === 0 ? "下层" : "上层"), [0, level, 0])
      if (!level) {
        for (const s of [-1, 1]) {
          deck.disc("pier" + s, "stone", [10 * s, -23, 0], 2.84, 16, 2.37)
          deck.disc("cap" + s, "shell", [10 * s, -8, 0], 2.56, 6, 7)
        }
      }
      deck.disc("plinth", "shade", [0, -4, 0], 11.3, 2, 15.7)
      deck.disc("trim", "gold", [0, -3, 0], 15.93)
      deck.disc("court", "ivory", [0, -2, 0], 16.55, 2)
      deck.disc("inlay", "pavement", [0, -1, 0], 14.48)
      deck.box("bridge", "shell", [-24, -3, -6], [24, -1, 6])
      deck.box("border", "rim", [-24, -1, -5], [24, -1, 5])
      deck.box("crossing", "pavement", [-24, -1, -4], [24, -1, 4])
      deck.box("door", "air", [-24, 0, -2], [24, 4, 2])
      rose(deck, 9, -1)
      for (const s of [-1, 1]) {
        deck.arc("rail-" + s, "post", [0, 0, 0], 16.16, s * 0.528, s * 1.12)
        lamp(deck.group("lamp-" + s, "门灯"), [9 * s, 0, 12], 4)
      }
      deck.arc("rail", "post", [0, 0, 0], 16.02, tau * 0.32, tau * 0.68)
    }
    for (const s of [-1, 1]) {
      const frame = g.group("groin-" + s, "连梁")
      for (const z of [-7, 7]) {
        frame.line(
          "arch-" + z,
          "ivory",
          steps(12, (t) => [s * (14 - 5 * Math.sin(t * Math.PI * 0.57)), 22 * t, z]),
          1.38,
        )
        frame.line(
          "rise-" + z,
          "gold",
          steps(12, (t) => [s * (13 - 5 * Math.sin(t * Math.PI * 0.57)), 22 * t, z + 1]),
          0.92,
        )
      }
      for (let j = 0; j < 3; j++) {
        const sx = profile([5 + j * 3, 6 + j * 3, 12 + j * 4, 15 + j * 5.5, 11 + j * 5, j === 1 ? 0 : 4 + j * 4])
        const profilePoint = (t: number, off = 0): Point => [
          s * (sx(t) + off),
          24 + (68 + j * 6) * t,
          -4 + j * 4 - 2.5 * Math.sin(t * tau),
        ]
        frame.line(
          "lyre-" + j,
          "gold",
          steps(28, (t) => profilePoint(t)),
          j === 1 ? 1.09 : 0.84,
        )
        if (j === 1)
          frame.line(
            "curl",
            "brass",
            steps(24, (t) => profilePoint(t, 0.82)),
            0.87,
          )
      }
      frame.line(
        "tie",
        "gold",
        steps(22, (t) => [s * (34 * t - 2 * Math.sin(t * Math.PI)), 95 + 9 * (1 - (1 - t) ** 2), -6 * t]),
      )
      frame.line(
        "loop",
        "gold",
        steps(20, (t) => [s * 22 * t, 104 - 16 * t * t, -2 - 7 * t]),
        0.93,
      )
      frame.line(
        "stem",
        "brass",
        steps(10, (t) => [s * 5 * t ** 1.8, 35 + 22 * t, 0]),
        1.15,
      )
    }
    g.add(place("seed", lantern, { transform: { translate: [0, 74, 0] } }))
    g.disc("thread", "gold", [0, 91, 0], 0.92, 14)
    g.bulb("clasp", "lamp", [0, 104, -1], [1.5, 1.45, 2.2])
    g.disc("pedestal", "rim", [0, 0, 0], 2.3, 22, 1.85)
    g.disc("root", "gold", [0, 24, 0], 1.55, 12, 0.56)
    g.disc("stem", "gold", [0, 34, 0], 0.9, 26)
    g.bulb("spark", "honey", [0, 45, 0], [1.25, 2, 1.25])
    return g.parts
  },
})
