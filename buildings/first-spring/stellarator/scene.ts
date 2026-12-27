import { defineBuilding } from "astra-canvas"
import { palette } from "./materials.ts"
import { magnets } from "./magnets.ts"
import { base, deck, floorFills } from "./floor.ts"
import { bearings, halls, row, workshop } from "./gallery.ts"
import { towers, towerFills } from "./spires.ts"
import { bloom, falls, outfall } from "./fountains.ts"
import { entries, thresholdFills } from "./portals.ts"
import { gardens, vegetation } from "./orchard.ts"
import { services } from "./services.ts"
import { rest } from "./haven.ts"

export default defineBuilding({
  name: "曦冠 · 仿星器与暖泉庭",
  namespace: "first-spring-corona",
  seed: 3037,
  palette,
  fills: { ...floorFills, ...workshop, ...towerFills, ...thresholdFills, ...vegetation },
  cameras: [
    { id: "south", name: "南麓初春", eye: [33, 289, 463], target: [0, 31, 0], fov: 29, rect: [0, 0, 0.72, 0.66] },
    {
      id: "sky",
      name: "五重花环",
      eye: [0, 380, 0.01],
      target: [0, 0, 0],
      fov: 40,
      ortho: 316,
      fitAspect: 1,
      rect: [0.72, 0, 0.28, 0.34],
    },
    {
      id: "reverse",
      name: "雪线来客",
      eye: [-33, 160, -446],
      target: [0, 39, 0],
      fov: 34,
      rect: [0.72, 0.34, 0.28, 0.32],
    },
    {
      id: "gate",
      name: "迎春门",
      eye: [-15, 23, 202],
      target: [-2, 19, 122],
      fov: 51,
      rect: [0, 0.66, 0.25, 0.34],
    },
    { id: "swans", name: "归鸟", eye: [0, 15, 60], target: [-3, 9, 32], fov: 63, rect: [0.25, 0.66, 0.25, 0.34] },
    { id: "court", name: "日华泉", eye: [-22, 37, 58], target: [0, 19, 0], fov: 54, rect: [0.5, 0.66, 0.25, 0.34] },
    {
      id: "axis",
      name: "磁轴",
      eye: [62, 111, 187],
      target: [15, 52, 83],
      fov: 43,
      rect: [0.75, 0.66, 0.25, 0.34],
    },
  ],
  build({ random }) {
    return [
      base(),
      halls(),
      deck(),
      bearings(),
      row(),
      towers(),
      entries(),
      services(),
      bloom(),
      falls(),
      outfall(),
      gardens(random),
      rest(),
      magnets(),
    ]
  },
})
