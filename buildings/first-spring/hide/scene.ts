import { defineBuilding } from "astra-canvas"
import { Detail, range } from "../works.ts"

export default defineBuilding({
  name: "鹿鸣台 · 观鸟亭",
  namespace: "spring-blind",
  palette: range(
    "wood",
    "plank",
    "trim",
    "gilt",
    "teal",
    "dark",
    "brass",
    "goldRail",
    "fern",
    "leaf",
    "amber",
    "rose",
    "cream",
    "cyan",
    "blueSteel",
  ),
  build() {
    const d = new Detail()
    d.rect("deck", "wood", -8, 6, -4, 9, 8, 8)
    d.rect("runners", "plank", -7, 7, -4, 8, 8, 7)
    d.rect("back", "trim", 7, 8, -2, 8, 13, 7)
    for (let j = -3; j < 8; j += 3) {
      d.rect("rafter" + j, "trim", -5, 3, j, -4, 14, j + 1)
      d.rect("upright" + j, "wood", 6, 3, j, 7, 16, j + 1)
      d.tube(
        "gable" + j,
        "wood",
        [
          [-6, 13, j + 0.5],
          [7, 15, j + 0.5],
        ],
        0.79,
      )
    }
    for (let i = -6; i < 10; i++) {
      const y = Math.floor(14 + i * 0.2)
      d.rect("roof" + i, i % 3 === 0 ? "gilt" : "teal", i, y, -5, i + 1, y + 1, 9)
      if (i % 2 === 0) d.rect("green" + i, "fern", i, y + 1, -3, i + 1, y + 2, 7)
      if (i % 4 === 0) d.rect("petal" + i, "rose", i, y + 2, 2, i + 1, y + 3, 6)
    }
    for (let k = 0; k < 3; k++) {
      d.rect("sill" + k, "plank", -5, 8 + k, -2, -4, 9 + k, 6)
      d.rect("mullion" + k, "wood", k * 3 - 1, 8, 6, k * 3, 13, 7)
    }
    d.rect("hide", "plank", -5, 8, 6, 7, 10, 7)
    d.rect("bench", "wood", 4, 8, -1, 6, 9, 5)
    d.rect("backrest", "trim", 5, 9, -1, 6, 10, 5)
    d.rect("rail", "goldRail", -8, 8, -4, -7, 9, 8)
    d.tube("mount", "brass", [
      [-6.5, 8, 0.5],
      [-6.5, 11, 0.5],
    ])
    d.box("finder", "dark", [-6.5, 10.5, 0.5], [3, 1, 1])
    d.box("lens", "cyan", [-8.5, 10.5, 0.5], [1, 1, 1])
    d.box("lantern", "cream", [5.5, 12.5, -2.5], [1, 1, 1])
    d.box("lanyard", "goldRail", [5.5, 14, -2.5], [1, 2, 1])
    return d.list
  },
})
