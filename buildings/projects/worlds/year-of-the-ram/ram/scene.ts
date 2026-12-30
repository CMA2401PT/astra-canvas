import { defineBuilding } from "astra-canvas"
import face from "./face/scene.ts"
import body from "./body/scene.ts"
import brocade from "./brocade/scene.ts"
import moon from "./moon/scene.ts"
import clouds from "./clouds/scene.ts"
import { view } from "./style.ts"

export default defineBuilding({
  name: "瑞羊踏云 · 丁未",
  namespace: "ram-ascendant",
  environment: "ink",
  params: { lean: 6, rise: 40, depth: -16, radius: 84, shift: 11, halo: 1, silk: 1, cloud: 1 },
  build({ place, params }) {
    const { lean, rise, depth, radius, shift, halo, silk } = params
    const figure = [place("leap", body), place("smile", face), place("brocade", brocade, { hidden: !silk })]
    return [
      place("moon", moon, { hidden: !halo, params: { rise, depth, radius, shift } }),
      place("clouds", clouds, { hidden: !params.cloud }),
      { id: "figure", kind: "group", transform: { rotate: [lean, 0, 0] }, children: figure },
    ]
  },
  cameras: [
    view("front", "踏云", [0, -38, 613], [0, 0, 0], undefined, 17.6),
    view("mid", "高台", [0, -101, 336], [0, 0, 0], undefined, 30.5),
    view("low", "桥头", [0.5, -133.38, 199.5], [0, 0, 0], undefined, 45),
    view("gate", "门前", [-22, -123, 104], [0, 0, 0], undefined, 58),
    view("head", "正迎", [207, -45, 135], [0, 0, 0], 181),
    view("back", "回首", [0, 22, -280], [0, 0, 0], 181),
    view("bird", "天际", [-85, 156, 219], [0, 0, 0], 181),
  ],
})
