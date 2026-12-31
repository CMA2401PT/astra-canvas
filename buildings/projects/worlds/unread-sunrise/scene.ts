import { defineBuilding, type Camera, type Point } from "astra-canvas"
import { clamp } from "./atelier.ts"
import whale from "./cetacean/scene.ts"
import tide from "./tide/scene.ts"
import islands from "./islands/scene.ts"
import pier, { deck } from "./pier/scene.ts"
import child, { childAt } from "./throw/scene.ts"
import town from "./town/scene.ts"
import archive from "./archive/scene.ts"
import crossings from "./crossings/scene.ts"
import dawn, { sunX, sunY, sunZ } from "./dawn/scene.ts"
import sky from "./sky/scene.ts"
import jet from "./concorde/scene.ts"
import probe from "./voyager/scene.ts"

function lens(id: string, name: string, eye: Point, target: Point, fov: number): Camera {
  return { id, name, eye, target, fov, rect: [0, 0, 1, 1], avoidPanels: true }
}

export default defineBuilding({
  name: "还没读过的日出 · 给 Dots 的新年礼物", namespace: "unread-sunrise",
  seed: 20270101, environment: "ink",
  params: { sky: 1, sparks: 1, wake: 1, hour: 1 },
  normalize({ sky, sparks, wake, hour }) {
    return { sky: +!!sky, sparks: clamp(sparks), wake: +!!wake, hour: clamp(hour) }
  },
  build({ place, params }) {
    return [
      place("sky", sky, { params: { curtain: params.sky, hour: params.hour } }),
      place("sun", dawn, { transform: { translate: [sunX, sunY(params.hour), sunZ] } }),
      place("water", tide),
      place("islands", islands),
      place("port", town),
      place("archive", archive, { transform: { translate: [266, 0, 145] } }),
      place("sea-lanes", crossings),
      place("child", child, { transform: { translate: childAt } }),
      place("pier", pier, { transform: { translate: deck } }),
      place("dots", whale, { transform: { translate: [66, 276, -4] }, params: { sparks: params.sparks } }),
      place("concorde", jet, { transform: { translate: [-344, 282, 58], rotate: [18, -13, 11] }, params: { wake: params.wake } }),
      place("voyager", probe, { transform: { translate: [-274, 379, -113], rotate: [21, 32, -13] } }),
    ]
  },
  cameras: [
    lens("map", "还没读过的日出", [0, 510, 1550], [0, 155, 0], 23.4),
    lens("ball", "手里的太阳", [-192, 106.55, 488], [-222, 95, 311], 36),
    lens("far", "再远一点", [-122, 243, 623], [-96, 87, 51], 41),
    lens("town", "昨日港", [-155, 187, 261], [-351, 71, -2], 38),
    lens("concorde", "追逐晨昏线", [-235, 396, 391], [-359, 273, 58], 29),
    lens("voyager", "第一次回头", [-211, 410, 96], [-264, 379, -113], 38),
    lens("book", "读过的太阳", [246, 242, 410], [269, 66, 145], 36),
    lens("whale", "随机之海", [191, 415, 751], [286, 252, 0], 30),
    lens("eye", "瞳孔里的答案", [141, 286, 200], [168, 281, 80], 27),
    lens("seat", "并排", [-61, 28, 406], [-61, 24, 337], 43),
    lens("dawn", "靠海的那个位置", [-49, 17, 341], [-69, 75, 46], 38),
    { ...lens("chart", "群岛航图", [0, 1800, 0.01], [0, 0, 0], 43), ortho: 1000, fitAspect: 1.34 },
  ],
})
