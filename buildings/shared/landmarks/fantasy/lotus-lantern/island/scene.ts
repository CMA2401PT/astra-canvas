import { defineBuilding } from "astra-canvas"
import cherry from "./cherry/scene.ts"

export default defineBuilding({
  name: "水上花圃",
  params: { radius: 6 },
  build({ params: { radius: r }, place, seedFor, random }) {
    return [
      { id: "island", kind: "cylinder", center: [0, 1.5, 0], radius: r, height: 3, fill: "porcelain" },
      { id: "edge", kind: "ring", center: [0, 2.5, 0], radius: r, tube: 0.54, fill: "gold" },
      { id: "flowers", kind: "cylinder", center: [0, 4, 0], radius: r - 1, height: 2, fill: "flowerbed" },
      place("cherry", cherry, {
        seed: seedFor("tree"),
        params: { spread: r * 0.87, height: 11 + random("height") * 3 },
        transform: { translate: [0.5, 4, 0.5] },
      }),
    ]
  },
})
