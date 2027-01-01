import { defineBuilding, type Point } from "astra-canvas"
import { Joinery, grain } from "../craft.ts"
import { palette } from "./palette.ts"
import { shelves, contour, gravel } from "./islets.ts"
import tree from "@/projects/worlds/first-spring/wilds/orchard"
import gardener from "@/projects/worlds/first-spring/gardener"
import home from "../cottage/scene.ts"
import ferry from "../ferry/scene.ts"
import flowerbed from "../flowerbed/scene.ts"
import { walk } from "../causeway/scene.ts"

export default defineBuilding({
  name: "两次回家",
  namespace: "little-headlands",
  palette,
  seed: 114,
  params: { lit: 1 },
  fills: {
    shore: {
      name: "花径和浅滩",
      preview: "fern",
      apply({ local: [X, Y, Z], params: { i }, random }) {
        const x = Math.floor(X),
          z = Math.floor(Z),
          y = Math.floor(Y)
        const { d, top } = contour(x, z, i)
        if (d > 1.08) return
        const k = shelves[i][5],
          r = random()
        if (y < top - 1 || d > 0.866 || top === 0) {
          if (y >= top) return
          if (y === top - 1 && d > 0.92) return r < 0.5 ? "chalk" : "sand"
          return r > 0.59 ? "rock" : r > 0.12 ? "slate" : "ash"
        }
        const clear = gravel(x, z, i)
        if (y === top - 1) {
          if (clear) return r < 0.36 ? "ash" : r > 0.62 ? "sand" : "chalk"
          return r < 0.41 ? "fern" : r < 0.74 ? "leaf" : "sod"
        }
        if (
          y > top + 1 ||
          clear ||
          d > 0.84 ||
          (x > 89 && x < 128 && z > 201 && z < 232) ||
          (Math.abs(x + 137) < 10 && Math.abs(z - 177) < 11) ||
          (k === 0 && Math.abs(x) < 13)
        )
          return
        const bush = grain(x >> 2, z >> 2, 86) > 0.77 && d > 0.52
        if (bush && r < 0.84) return r < 0.09 ? "peony" : r < 0.61 ? "shrub" : "clover"
        // Flowers need a full, stable block beneath them. Reserve the bridge cut,
        // the boulder line, and seams where one headland overlaps another.
        if (y !== top || r >= 0.37 || d > (k === 3 ? 0.57 : 0.74) || (k === 3 && top > 20)) return
        if (k !== 3 && Math.abs(z - walk(x)[0]) < 7) return
        if (i === 1 || i === 3) {
          const other = contour(x, z, i + 1)
          if (other.d < 0.87 && other.top >= top - 1) return
        }
        return ["straw", "red", "seed", "milk", "aster", "straw"][Math.floor(random(91) * 6)]
      },
    },
  },
  build({ place, seedFor, params, random }) {
    const p = new Joinery()
    for (const [i, [x, z, a, b, h, k]] of shelves.entries()) {
      const w = Math.ceil(a * 1.29),
        d = Math.ceil(b * 1.29),
        hi = h * 2 + 4
      p.parts.push({
        id: "island-" + i,
        kind: "box",
        center: [x, (hi - 3) / 2, z],
        size: [w * 2, hi + 3, d * 2],
        params: { i },
        fill: "shore",
      })
      for (let j = 0; j < Math.round((a + b) * 0.49); j++) {
        const theta = j * 2.4,
          r = 0.88 + 0.22 * random(i + "radius" + j)
        const u = x + a * Math.cos(theta) * r,
          v = z + b * Math.sin(theta) * r,
          s = 1 + 3.1 * random("s" + j + "." + i)
        if (k !== 3 && (gravel(u, v, i) || (i === 0 && Math.abs(u) < 14))) continue
        p.stone("skerry" + i + "." + j, j % 4 ? "ash" : "rock", [u, 1, v], [s * 1.3, s * 1.27, s])
      }
      if (k === 3 && a > 20)
        for (let j = 0; j < 9; j++) {
          const u = x + Math.round((random(i + "u" + j) - 0.5) * a * 1.42),
            v = z + Math.round((random(i + "v" + j) - 0.5) * b)
          const y = contour(u, v, i).top
          if (y < 2) continue
          const id = "isles" + i + "-" + j
          p.parts.push(
            place(id, tree, {
              seed: seedFor(id),
              params: { height: 9 + Math.round(random(id) * 14), species: j % 5 ? 3 : 1 },
              transform: { translate: [u, y, v] },
            }),
          )
        }
    }
    for (const [i, [x, z, y, h, s]] of [
      [133, 214, 7, 26, 1],
      [151, 222, 7, 16, 3],
      [137, 234, 7, 15, 1],
      [83, 215, 7, 18, 0],
      [92, 201, 7, 21, 2],
      [-157, 197, 7, 27, 0],
      [-121, 174, 7, 21, 1],
      [-104, 187, 7, 16, 3],
      [-111, 208, 7, 10, 2],
      [18, 238, 6, 12, 2],
      [-19, 254, 6, 9, 0],
      [-260, 314, 6, 22, 1],
    ].entries())
      p.parts.push(
        place("grove" + i, tree, {
          seed: seedFor("grove" + i),
          params: { height: h, species: s },
          transform: { translate: [x, y, z] },
        }),
      )
    p.parts.push(place("rose-window", flowerbed, { transform: { translate: [127, 7, 240] } }))
    p.parts.push(place("home", home, { params: { lit: params.lit }, transform: { translate: [108, 9, 216] } }))
    p.parts.push(place("sprout", gardener, { transform: { translate: [-137, 7, 176] } }))
    const boats: Point[] = [
      [-91, 0, 149],
      [-117, 0, 256],
      [153, 0, 290],
      [-196, 0, 311],
      [10, 0, 321],
      [160, 0, 69],
      [-176, 0, 53],
    ]
    boats.forEach((translate, i) =>
      p.parts.push(
        place("ferry" + i, ferry, {
          params: { sails: i % 2 ? 2 : 1 },
          transform: {
            translate,
            rotate: [-23, 19, -18, 65, 26, -13, 32][i],
            scale: [0.78, 1.27, 0.76, 1, 0.92, 1, 0.73][i],
          },
        }),
      ),
    )
    // A pearwood landing stage for the mail boat.
    for (let z = 195; z <= 246; z++) {
      p.beam("pier" + z, z % 4 ? "plank" : "bough", [-145, 5, z], [-139, 5, z])
      if (z % 8 === 0)
        for (const x of [-145, -139]) {
          p.beam("stake" + z + x, "frame", [x, -2, z], [x, 7, z])
          p.beam("tie" + z + x, "copper", [x, 6, z])
          p.beam("flash" + z + x, "lamp", [x, 8, z])
        }
    }
    p.beam("end", "bough", [-145, 5, 240], [-123, 5, 246])
    return p.parts
  },
  environment: "coast",
  cameras: [{ id: "home", name: "家", eye: [159, 28, 284], target: [108, 13, 220], rect: [0, 0, 1, 1], fov: 35 }],
})
