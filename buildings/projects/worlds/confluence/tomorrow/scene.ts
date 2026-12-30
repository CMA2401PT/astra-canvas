import { defineBuilding } from "astra-canvas"
import { book, sites, crossing } from "./chart.ts"
import { eye } from "./shape.ts"
import atrium from "./atrium/scene.ts"
import landings from "./landings/scene.ts"
import bridges from "./bridges/scene.ts"

import cliffs from "./cliffs/scene.ts"
import threshold from "./threshold/scene.ts"
import birds from "./birds/scene.ts"
import skiff from "./skiff/scene.ts"
import bud from "./bud/scene.ts"
import study from "./study/scene.ts"
import glasshouse from "./glasshouse/scene.ts"

export default defineBuilding({
  name: "未竟之城 · 候鸟书城",
  namespace: "rookery",
  seed: 732,
  environment: "coast",
  cameras: [
    eye("dawn", "归鸟", [-36, 63, 294], [7, 49, -37], 37, [0, 0, 0.75, 0.75]),
    eye("overview", "港湾", [-187, 187, 323], [21, 44, -24], 48, [0, 0.75, 0.25, 0.25]),
    eye("heart", "灯种", [13, 64, 92], [38, 77, -58], 57, [0.75, 0, 0.25, 0.41]),
    eye("quay", "初稿埠", [-116, 22, 110], [-42, 20, 65], 63, [0.25, 0.75, 0.25, 0.25]),
    eye("deck", "金线", [2, 23, 24], [40, 67, -52], 64, [0.5, 0.75, 0.25, 0.25]),
    eye("map", "鸟瞰", [27, 525, -26], [27, 0, -26.1], 54, [0.75, 0.41, 0.25, 0.59]),
  ],
  params: { trees: 1, bloom: 1, birds: 8 },
  build({ place, seedFor, params }) {
    return [
      place("cliffs", cliffs, { params: { trees: params.trees, bloom: params.bloom } }),
      place("landings", landings),
      place("bridges", bridges),
      ...Object.values(sites).map(({ id, at, radius, kind, rise, turn }) => {
        const seed = seedFor(id)
        if (kind === "study")
          return place(id, study, {
            seed,
            params: { radius: radius - 4, rise, turn },
            transform: { translate: at },
          })
        if (kind === "garden")
          return place(id, glasshouse, {
            seed,
            params: { radius: id === "lily" ? 18 : 21, rise, high: +(id === "lily") },
            transform: { translate: at },
          })
        return place(id, bud, {
          seed,
          params: { radius: radius - 5, rise, draft: +(kind === "draft"), turn },
          transform: { translate: at },
        })
      }),
      place("bookmark", threshold, { transform: { translate: crossing } }),
      place("skiff", skiff, { transform: { translate: [-26, 0, 96] } }),
      place("flock", birds, { params: { count: params.birds } }),
      place("archive", atrium, { transform: { translate: book } }),
    ]
  },
})
