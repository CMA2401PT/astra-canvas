import { defineBuilding } from "astra-canvas"
import { Detail, range, assembly } from "../../works.ts"

export default defineBuilding({
  name: "鹡鸰 · 履带雪车",
  namespace: "spring-cat",
  palette: range(
    "onyx",
    "dark",
    "carbon",
    "amber",
    "stripe",
    "brass",
    "cream",
    "silk",
    "screen",
    "teal",
    "blueSteel",
    "steel",
    "red",
    "wire",
    "noon",
    "pipe",
    "snow",
    "cyan",
    "whiteCap",
  ),
  build() {
    const c = new Detail()
    c.rect("axle", "dark", -3, 1, -5, 4, 3, 6)
    for (const s of [-1, 1]) {
      const t = new Detail()
      t.box("belt", "onyx", [0, 1.5, 0], [2, 3, 11])
      t.box("top", "carbon", [0, 2, 0], [2, 2, 13])
      t.box("frame", "blueSteel", [1 * s, 1.5, 0], [0.9, 1, 11])
      for (let j = -4; j < 6; j += 2) t.box("gear" + j, "steel", [1 * s, 1.5, j], [1.3, 1, 1])
      t.box("mudguard", "stripe", [0, 3.5, 0], [2, 1, 13])
      t.box("frost", "whiteCap", [0.2, 4.5, -2], [1.4, 1, 6])
      t.box("marker", "cream", [0, 3.5, 6.5], [2, 1, 1])
      t.tube(
        "push",
        "blueSteel",
        [
          [0, 2, 5],
          [0, 1, 8],
        ],
        0.75,
      )
      c.add("track" + s, t, { translate: [0.5 + 3 * s, 0, 0.5] })
    }
    c.rect("base", "pipe", -2, 2, -5, 3, 5, 6)
    c.rect("cabin", "screen", -2, 5, 0, 3, 8, 6)
    c.rect("roof", "silk", -2, 8, 0, 3, 9, 6)
    for (const x of [-2, 2])
      for (const z of [0, 5]) c.box("pillar" + x + "-" + z, "stripe", [x + 0.5, 6.5, z + 0.5], [1, 3, 1])
    c.rect("rack", "teal", -2, 5, -5, 3, 6, 0)
    c.rect("locker", "steel", -1, 6, -4, 2, 8, -1)
    c.rect("belt", "amber", 0, 6, -4, 1, 8, -1)
    c.box("grille", "dark", [0.5, 3.5, 6.5], [3, 1, 1])
    c.box("flash", "red", [0.5, 9.5, 1.5], [1, 1, 1])
    c.tube("whip", "wire", [
      [-1.5, 8, 0.5],
      [-1.5, 12, 0.5],
    ])
    c.box("blade", "steel", [0.5, 1, 8], [11, 2, 1.5])
    c.box("cut", "amber", [0.5, 0.5, 9.5], [11, 1, 1])
    for (const i of [-3, 0, 3]) c.box("chevron" + i, "stripe", [i + 0.5, 1.5, 9.5], [1, 1, 1])
    return [assembly("plow", c.list)]
  },
})
