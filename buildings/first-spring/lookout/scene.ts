import { defineBuilding, type Point } from "astra-canvas"
import { Detail, range, assembly } from "../works.ts"
import { dist } from "../survey.ts"
import crawler from "./crawler/scene.ts"

function dish() {
  const d = new Detail()
  d.list.push({ id: "parabola", kind: "cylinder", radius: 34, height: 18, center: [0, 5.5, 0], fill: "reflector" })
  d.post("collar", "carbon", 0, -3, 0, 7, 4, 9)
  d.post("ring", "steel", 0, 0, 0, 8, 1)
  d.post("baffle", "teal", 0, 1, 0, 5, 2, 3)
  d.circle("rim", "dark", [0, 12.2, 0], 34, 0.88)
  d.circle("third", "steel", [0, 10.3, 0], 33, 0.83)
  for (let i = 0; i < 28; i++) {
    const a = (i * Math.PI) / 14,
      b = ((i + 0.5) * Math.PI) / 14
    const p = (rad: number, y: number, theta = a): Point => [Math.cos(theta) * rad, y, Math.sin(theta) * rad]
    d.tube("spoke" + i, "blueSteel", [p(3, -2), p(16, 0.2), p(27, 6), p(34, 12.3)], 0.81)
    d.tube("guy" + i, "steel", [p(7, -5), p(16, 0.1, b), p(24, 3, b), p(33, 10.5)], 0.91)
    if (i % 7 === 0) {
      d.tube("brace" + i, "dark", [p(30, 10), p(20, 20), p(2, 35)], 1.04)
      d.tube("lanyard" + i, "gilt", [p(29, 10, a - 0.15), p(20, 20), p(3, 34, a - 0.5)], 0.77)
      d.sphere("clip" + i, "amber", p(30, 10), [1.6, 1.6, 1.6])
    }
    if (i % 2 === 0) d.sphere("beacon" + i, i % 4 === 0 ? "stripe" : "silk", p(34, 12.4), [1.21, 1.2, 1.21])
  }
  d.post("detector", "carbon", 0, 30, 0, 1.2, 7, 3.8)
  d.post("signal", "cyan", 0, 32, 0, 2.6, 1)
  d.post("frame", "stripe", 0, 36, 0, 3.8, 2)
  d.post("nose", "chalk", 0, 38, 0, 3, 3, 1.4)
  d.post("light", "red", 0, 41, 0, 1, 2)
  return d
}
function ballast() {
  const d = new Detail()
  d.post("foot", "blueSteel", 0, 12, 0, 25, 4)
  d.post("skirt", "stripe", 0, 16, 0, 24, 2)
  d.post("deck", "chalk", 0, 18, 0, 24, 1)
  d.circle("rail", "wire", [0, 19.5, 0], 23.6, 0.66)
  d.post("rotor", "dark", 0, 19, 0, 16, 5, 14)
  d.post("rim", "steel", 0, 21, 0, 16, 1)
  d.post("joint", "carbon", 0, 24, 0, 15, 3)
  d.post("axis", "stripe", 0, 25, 0, 15, 1)
  d.post("bearing", "steel", 0, 27, 0, 14, 2)
  d.box("base", "dark", [0, 30, 0], [26, 3, 15])
  for (const s of [-1, 1]) {
    const truss = new Detail()
    for (const j of [-1, 1]) {
      truss.tube(
        "limb" + j,
        "silk",
        [
          [0, 29, j * 9],
          [0, 35, j * 6],
          [0, 48, 0],
        ],
        2.1,
      )
      truss.tube(
        "inset" + j,
        "stripe",
        [
          [2 * s, 30, j * 9],
          [2 * s, 35, j * 6],
          [2 * s, 48, 0],
        ],
        0.81,
      )
    }
    truss.box("cross", "steel", [0, 37, 0], [3, 2, 11])
    truss.sphere("bear", "blueSteel", [0, 48, 0], [3.2, 5, 5])
    truss.sphere("cap", "stripe", [2.5 * s, 48, 0], [2.1, 3.7, 3.7])
    truss.box("notch", "silk", [4.5 * s, 48, 0], [1.2, 1.4, 4])
    d.add("truss" + s, truss, { translate: [s * 12, 0, 0] })
    for (let k = 0; k < 3; k++) d.box("data" + s + "-" + k, "carbon", [s * 19, 20.5, -4 + k * 4], [3, 3, 3])
  }
  d.tube(
    "spindle",
    "dark",
    [
      [-14, 48, 0],
      [14, 48, 0],
    ],
    3.2,
  )
  d.post("turn", "blueSteel", 0, 47, 0, 6, 7, 8)
  d.post("glue", "gilt", 0, 52, 0, 7, 2)
  return d
}
function lab() {
  const l = new Detail()
  l.rect("rack", "dark", -12, 15, 14, 13, 17, 27)
  l.rect("level", "steel", -11, 17, 14, 12, 18, 28)
  l.rect("room", "stripe", -11, 18, 13, 12, 24, 24)
  l.rect("inside", "air", -10, 18, 14, 11, 23, 23)
  l.rect("strip", "screen", -10, 20, 23, 11, 23, 24)
  l.rect("top", "silk", -12, 24, 12, 13, 25, 25)
  l.rect("snow", "whiteCap", -11, 25, 14, 11, 26, 24)
  l.rect("door", "air", -1, 18, 23, 2, 22, 24)
  l.rect("roof", "blueSteel", -2, 22, 23, 3, 23, 26)
  l.rect("lamp", "cream", -1, 22, 25, 2, 23, 26)
  l.rect("desk", "birch", -7, 18, 16, 8, 19, 18)
  for (let i = -8; i <= 8; i += 4) {
    l.rect("brace" + i, "silk", i, 18, 23, i + 1, 25, 24)
    l.rect("screen" + i, "dark", i, 19, 16, i + 3, 22, 17)
    l.rect("plot" + i, "cyan", i, 20, 16, i + 1, 21, 17)
    l.box("bench" + i, "teal", [i + 0.5, 18.5, 19.5], [1, 1, 1])
  }
  l.rect("clear", "air", -1, 18, 23, 2, 22, 24)
  for (let k = 0; k < 3; k++) l.rect("step" + k, "dark", -2, 15, 27 + k, 3, 18 - k, 28 + k)
  l.tube(
    "mast",
    "dark",
    [
      [10.5, 25, 15.5],
      [10.5, 39, 15.5],
    ],
    0.82,
  )
  l.tube("flag", "stripe", [
    [10.5, 39, 15.5],
    [10.5, 42, 15.5],
  ])
  l.box("red", "red", [10.5, 42.5, 15.5], [1, 1, 1])
  for (let k = 0; k < 3; k++) l.box("comm" + k, "chalk", [10.5, 31.5 + 3 * k, 15.5], [7 - 2 * k, 1, 1])
  return l
}
export default defineBuilding({
  name: "听雪 · 射电观测站",
  namespace: "spring-listen",
  palette: range(
    "silk",
    "steel",
    "blueSteel",
    "carbon",
    "gilt",
    "brass",
    "dark",
    "stripe",
    "chalk",
    "cyan",
    "red",
    "amber",
    "teal",
    "screen",
    "wire",
    "whiteCap",
    "cream",
    "birch",
    "bone",
    "snow",
  ),
  fills: {
    reflector: {
      name: "铝镁拼片与辐条",
      preview: "silk",
      apply({ local: [x, y, z] }) {
        const r = dist(x, z),
          p = y - r * r * 0.0109
        if (Math.abs(p) > 0.92) return
        const seam = (Math.abs(Math.sin(14 * Math.atan2(z, x))) * r) / 14
        if (r > 32.7) return "silk"
        if (p < -0.25) return "steel"
        return seam < 0.46 || r % 8 < 0.8 ? "blueSteel" : r > 26 || r < 14 ? "chalk" : "silk"
      },
    },
  },
  build({ place }) {
    return [
      assembly("altitude", ballast().list, { rotate: -54 }),
      assembly("mirror", dish().list, { rotate: [46, -54, 0], translate: [0, 54, 0] }),
      assembly("lab", lab().list),
      place("tender", crawler, { transform: { translate: [-20, 15, 23], rotate: 18 } }),
    ]
  },
  cameras: [
    { id: "dish", name: "雪境信号", eye: [62, 64, 137], target: [0, 45, 0], fov: 39, rect: [0, 0, 0.6, 1] },
    { id: "front", name: "天线", eye: [-76, 169, 80], target: [0, 51, 0], fov: 39, rect: [0.6, 0, 0.4, 1] },
  ],
})
