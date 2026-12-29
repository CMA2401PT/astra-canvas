import { defineBuilding } from "astra-canvas"
import hand from "./hand/scene.ts"
import drape from "./drape/scene.ts"
import { top } from "./form.ts"

export default defineBuilding({
  name: "悬掌与长袖",
  namespace: "axiom-gesture",
  params: { reach: 0, lift: 0 },
  build({ params: { reach, lift }, place }) {
    return ([-1, 1] as const).flatMap((side) => {
      const left = side === -1
      const x = (left ? -418 : 414) + side * reach
      const z = left ? -130 : -129
      const prefix = left ? "west" : "east"
      return [
        place(prefix + "-cloth", drape, {
          name: left ? "左幅·翻袖" : "右幅·翻袖",
          params: { east: left ? 0 : 1 },
          transform: { translate: [x, 0, z], scale: [-side, 1, 1] },
        }),
        place(prefix + "-hand", hand, {
          name: left ? "左幅·抬掌" : "右幅·抬掌",
          transform: { translate: [x, lift, z], scale: [-side, 1, 1] },
        }),
      ]
    })
  },
  cameras: [
    top("portrait", "两手与衣摆", [0, 0, 140], 1000, 1.735, [0, 0, 0.62, 0.52]),
    top("west", "左袖", [-496, 0, 142], 984, 0.74, [0.62, 0, 0.38, 1]),
    top("palm", "指尖", [-409, 140, -188], 280, 0.8, [0, 0.52, 0.31, 0.48]),
    {
      id: "angle",
      name: "腕部斜视",
      eye: [-126, 615, -504],
      target: [-406, 139, -180],
      ortho: 343,
      fov: 40,
      fitAspect: 1,
      rect: [0.31, 0.52, 0.31, 0.48],
    },
  ],
})
