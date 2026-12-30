import { defineBuilding } from "astra-canvas"
import { camera, clamp } from "../joinery.ts"
import hull from "./hull/scene.ts"
import cabins from "./cabins/scene.ts"
import sails from "./sails/scene.ts"
import carving from "./carving/scene.ts"
import lamps from "./lanterns/scene.ts"

// 水面格标高 0。两舷接驳位 (0,4,±9)，甲板之间留五格横道。
export default defineBuilding({
  name: "梅汀龙舫 · 载福归",
  namespace: "meiting",
  environment: "ink",
  params: { wind: 2.5, rig: 1, lights: 1 },
  normalize({ wind, rig, lights }) {
    return { wind: clamp(wind, 0, 3), rig: +(rig > 0), lights: +(lights > 0) }
  },
  build({ place, params: { wind, rig, lights } }) {
    return [
      place("keel", hull),
      place("rooms", cabins),
      place("beast", carving),
      place("sails", sails, { hidden: !rig, params: { wind } }),
      place("silks", lamps, { hidden: !rig || !lights }),
    ]
  },
  cameras: [
    camera("pier", "埠头", [40, 25, -82], [0, 22, 0], 36),
    camera("shore", "梅汀", [5, 14, 83], [0, 22, 0], 38),
    camera("river", "游江", [-51, 33, 58], [0, 19, 0], 43),
    camera("landing", "下客", [0.5, 7, -35], [0.5, 9, 0], 64),
    camera("deck", "迎春", [0.5, 6.65, -8.5], [0.5, 8, 2.5], 78),
    camera("hall", "听潮茶馆", [-4.5, 6.65, 0.5], [-14, 6.7, 0.5], 80),
    camera("feast", "年夜宴", [3.5, 6.65, 0.5], [11, 6, 2.5], 80),
    camera("music", "琵琶台", [-17.5, 12.65, 3.5], [-11, 12, -2.5], 74),
    camera("bow", "夜明珠", [53, 21, -39], [23, 13, 0], 35),
  ],
})
