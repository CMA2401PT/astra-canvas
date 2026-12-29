import { defineBuilding } from "astra-canvas"
import building_56 from "./building_56/scene.ts"
import building_67 from "./building_67/scene.ts"
import building_72 from "./building_72/scene.ts"
import building_143 from "@/shared/architecture/chinese/paradise/house"
import building_162 from "./building_162/scene.ts"
import building_183 from "@/shared/architecture/chinese/paradise/kiosk"
import building_245 from "@/shared/architecture/chinese/paradise/shop"
import building_248 from "./building_248/scene.ts"
import building_255 from "@/shared/architecture/chinese/paradise/shrine"
import backdrop from "./backdrop/scene.ts"

// 原图范围 [1749, 64, 1478] 至 [1864, 155, 1617]，上界不含。
export default defineBuilding({
  name: "新天堂 · 西街原貌",
  environment: "ink",
  cameras: [
    {
      id: "street",
      name: "西街",
      eye: [-84, 176, 185],
      target: [57, 30, 69],
      ortho: 161,
      fitAspect: 1.25,
      fov: 36,
      avoidPanels: true,
      rect: [0, 0, 1, 1],
    },
  ],
  build({ place }) {
    return [
      place("backdrop", backdrop, { transform: { translate: [57, 0, 69] } }),
      place("building_56", building_56, { transform: { translate: [78, 6, 104] } }),
      place("building_67", building_67, { transform: { translate: [28, 6, 55] } }),
      place("building_72", building_72, { transform: { translate: [34, 6, 24] } }),
      place("building_143", building_143, { transform: { translate: [63, 6, 76] } }),
      place("building_162", building_162, { transform: { translate: [84, 6, 39] } }),
      place("building_183", building_183, { transform: { translate: [38, 6, 114] } }),
      place("building_245", building_245, { transform: { translate: [94, 6, 84] } }),
      place("building_248", building_248, { transform: { translate: [59, 6, 126] } }),
      place("building_255", building_255, { transform: { translate: [96, 6, 60] } }),
    ]
  },
})
