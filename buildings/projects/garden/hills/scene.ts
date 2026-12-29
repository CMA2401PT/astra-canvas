import { defineBuilding, fills } from "astra-canvas"
import grove from "@/shared/nature/trees/grove"

export default defineBuilding({
  name: "山林与丘陵",
  seed: 409,
  params: { relief: 1.24, density: 1, width: 40, depth: 72, height: 16 },
  fills: { terrain: { ...fills.terrain, params: { soilDepth: 2 } } },
  build({ params: { width, depth, height, relief, density }, place, seed }) {
    return [
      {
        id: "hill",
        name: "丘陵",
        kind: "box",
        center: [0, height / 2, 0],
        size: [width, height, depth],
        fill: "terrain",
        params: { relief },
      },
      place("grove", grove, {
        seed,
        params: { width: width - 4, depth, relief, density, height, ridgeWidth: width },
        transform: { translate: [-2, 0, 0] },
      }),
    ]
  },
})
