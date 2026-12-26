import { defineBuilding } from "astra-canvas"
import tree from "./tree/scene.ts"
import { arch } from "./shape.ts"

export default defineBuilding({
  name: "初夏花园",
  seed: 42,
  params: { radius: 13 },
  catalog: { tree },
  build({ params, place, seedFor }) {
    return [
      {
        id: "bed",
        name: "花圃",
        kind: "cylinder",
        center: [0, 1, 0],
        radius: params.radius,
        height: 2,
        fill: "flowerbed",
      },
      place("tree", tree, { seed: seedFor("tree"), transform: { translate: [0.5, 1, 0.5] } }),
      arch(),
    ]
  },
  cameras: [{ id: "main", name: "全景", eye: [20, 20, 37], target: [0, 7, 0], fov: 44, rect: [0, 0, 1, 1] }],
})
