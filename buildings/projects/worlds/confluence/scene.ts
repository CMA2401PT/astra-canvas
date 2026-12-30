import { defineBuilding } from "astra-canvas"
import palms from "./palms/scene.ts"
import letters from "./letters/scene.ts"
import meridian from "./meridian/scene.ts"
import orchard from "./orchard/scene.ts"
import tomorrow from "./tomorrow/scene.ts"
import bay from "./bay/scene.ts"
import sun from "./sun/scene.ts"
import keepsake from "./keepsake/scene.ts"
import haven from "./haven/scene.ts"
import causeway from "./causeway/scene.ts"

export default defineBuilding({
  name: "同一捧水 · 给想象的第 25 个小时",
  namespace: "confluence",
  seed: 1229,
  environment: "coast",
  params: { bloom: 1, finish: 0, lit: 1, birds: 19, pines: 1 },
  build({ place, params }) {
    return [
      place("bay", bay, { params: { pines: params.pines } }),
      place("sun", sun, { params: { birds: params.birds }, transform: { translate: [0, 255, -221] } }),
      place("orchard", orchard, { params: { bloom: params.bloom }, transform: { translate: [-316, 0, 28] } }),
      place("tomorrow", tomorrow, { params: { bloom: params.bloom }, transform: { translate: [316, 0, 28] } }),
      place("palms", palms, { params: { bloom: params.bloom } }),
      place("keepsake", keepsake, {
        params: { bloom: params.bloom, finish: params.finish },
        transform: { translate: [0, 158, 0] },
      }),
      place("haven", haven, { params: { lit: params.lit } }),
      place("causeway", causeway),
      place("heart", meridian, { transform: { translate: [0, 247, -221] } }),
      place("letters", letters),
    ]
  },
  cameras: [
    {
      id: "confluence",
      name: "同一捧水",
      eye: [0, 322, 921],
      target: [0, 100, 0],
      fov: 33,
      rect: [0, 0, 1, 1],
      avoidPanels: true,
    },
  ],
})
