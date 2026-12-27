import { defineBuilding } from "astra-canvas"
import { top, xyz } from "../form.ts"
import { digits, digitTones } from "./fingers.ts"
import { pearl } from "./ink.ts"
import { arch, skin } from "./palm.ts"

export default defineBuilding({
  name: "捻光",
  namespace: "axiom-hand",
  palette: pearl,
  fills: { skin, ...digitTones },
  build() {
    return [arch, ...digits.flatMap(({ mesh, nails }) => [mesh, ...nails])]
  },
  cameras: [
    top("front", "掌心", xyz(428, 295, 145), 270, 0.77, [0, 0, 0.54, 1]),
    {
      id: "profile",
      name: "指节与掌弓",
      eye: [404, 359, -162],
      target: [5, 155, -60],
      ortho: 278,
      fitAspect: 0.96,
      fov: 35,
      rect: [0.54, 0, 0.46, 0.5],
    },
    {
      id: "back",
      name: "手背",
      eye: [8, -635, -155],
      target: [5, 150, -59],
      ortho: 270,
      fitAspect: 0.77,
      fov: 35,
      rect: [0.54, 0.5, 0.46, 0.5],
    },
  ],
})
