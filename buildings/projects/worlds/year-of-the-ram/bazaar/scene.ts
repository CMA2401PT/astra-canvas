import { defineBuilding } from "astra-canvas"
import south from "./south/scene.ts"
import west from "./west/scene.ts"

export default defineBuilding({
  name: "一街春信 · 城南西市", namespace: "ram-fair", environment: "ink",
  build({ place }) { return [place("south", south), place("west", west)] },
  cameras: [
    { id: "fair", name: "灯会与长街", eye: [135, 259, 360], target: [-61, 77, 89], fov: 45, rect: [0, 0, 1, 1] },
    ...south.cameras ?? [],
    ...west.cameras ?? [],
  ],
})
