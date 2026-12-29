import { defineBuilding, type Fills, type Node } from "astra-canvas"
import sapling from "../sapling/scene.ts"
import { disc, onRoad } from "../plan.ts"
import { isLand } from "../terrain/coast.ts"

const beds = [
  [480, 211, 53, 56, 0.7],
  [444, 303, 43, 47, 0.7],
  [520, 126, 32, 25, 0.8],
  [745, 137, 33, 21, 0.5],
  [754, 180, 52, 34, 0.45],
  [853, 168, 77, 27, 0.9],
  [901, 198, 67, 39, 0.92],
  [985, 175, 25, 51, 0.84],
  [983, 297, 47, 50, 0.57],
  [1006, 370, 48, 39, 0.79],
  [958, 526, 39, 70, 0.79],
  [964, 475, 26, 40, 0.51],
  [931, 577, 32, 27, 0.79],
  [393, 383, 24, 57, 0.55],
  [486, 535, 35, 31, 0.95],
  [310, 625, 47, 39, 0.8],
  [367, 586, 43, 33, 0.65],
  [522, 557, 26, 21, 0.65],
  [237, 632, 51, 29, 0.68],
  [377, 748, 46, 22, 0.68],
  [539, 660, 22, 51, 0.62],
  [916, 614, 16, 8, 0.74],
  [763, 652, 72, 11, 0.5],
  [1133, 540, 34, 23, 0.65],
  [1233, 518, 30, 47, 0.58],
]
const fills: Fills = {
  park: {
    name: "花环小径",
    preview: "field",
    apply({ local: [x, , z], random }) {
      const r = Math.hypot(x, z)
      if (Math.abs(x) < 1.5 || Math.abs(z) < 1.5 || r < 4 || r > 18) return "paving"
      if (r > 15) return "field"
      return random() > 0.93 ? "flower" : "sun"
    },
  },
}
export default defineBuilding({
  name: "城市绿心",
  params: { blossom: 0.22 },
  fills,
  palette: {
    field: { name: "地被", color: "#6b8b45", pattern: "leaf" },
    sun: { name: "浅草", color: "#91aa53", pattern: "leaf" },
    flower: { name: "花斑", color: "#ce8caa" },
    paving: { name: "古砖", color: "#b6a99a", pattern: "tile" },
  },
  build({ place, params: p, random, seedFor }) {
    const parts: Node[] = []
    const special = [
      [818, 179, 11, 21],
      [734, 190, 6, 12],
      [953, 533, 5, 9],
      [326, 625, 6, 14],
    ]
    for (const [i, [x, z, r, h]] of special.entries()) {
      parts.push(
        { ...disc("lawn-" + i, 0, 1.85 * r, 1, "park"), transform: { translate: [x, 1, z] } },
        place("cherry-" + i, sapling, {
          params: { radius: r, height: h, pink: 1 },
          transform: { translate: [x, 2, z] },
        }),
      )
    }
    for (const [index, [x, z, w, d, density]] of beds.entries()) {
      for (let i = -w; i <= w; i += 7)
        for (let j = -d; j <= d; j += 7) {
          if ((i / w) ** 2 + (j / d) ** 2 > 1) continue
          const id = "tree-" + index + "-" + i + "-" + j
          if (random(id) > density) continue
          const X = Math.floor(x + i + random(id + "-x") * 5),
            Z = Math.floor(z + j + random(id + "-z") * 5)
          const r = 2 + random(id + "r") * 2
          if (
            onRoad(X, Z, r * 0.8) ||
            !isLand(X, Z) ||
            special.some(([a, b, r]) => Math.hypot(X - a, Z - b) < r * 1.5)
          )
            continue
          if (Math.abs(X - 909) < 35 && Math.abs(Z - 204) < 19) continue
          parts.push(
            place(id, sapling, {
              seed: seedFor(id),
              params: { height: 2 * r + 2, radius: r, pink: random(id + "-b") < p.blossom ? 1 : 0 },
              transform: { translate: [X, 1, Z] },
            }),
          )
        }
    }
    for (let i = 0; i < 33; i++) {
      const x = 680 + 7 * i,
        z = Math.round(671 - 0.235 * (x - 680))
      if (!isLand(x, z) || (x > 789 && x < 865) || onRoad(x, z, 0.75)) continue
      parts.push(
        place("sea-" + i, sapling, {
          seed: seedFor("sea-" + i),
          params: { height: 7, radius: 3.5, pink: i % 3 === 0 ? 1 : 0 },
          transform: { translate: [x, 2, z] },
        }),
      )
    }
    return parts
  },
})
