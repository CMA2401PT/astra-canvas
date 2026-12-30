import { defineBuilding } from "astra-canvas"
import { at } from "../gate/mason.ts"
import { camera } from "../joinery.ts"
import barrel from "./barrel/scene.ts"
import frame from "./frame/scene.ts"
import mallets from "./mallets/scene.ts"
import court from "./court/scene.ts"
import deck from "./deck/scene.ts"

export default defineBuilding({
  name: "报春鼓台",
  namespace: "dawn-drum",
  environment: "ink",
  seed: 2701,
  build() {
    return [
      at("court", court, [0, 0, 0]),
      at("dais", deck, [0, 0, 0]),
      at("theatre", frame, [0, 0, 0]),
      at("spring", barrel, [5, 27, -5]),
      at("beaters", mallets, [0, 0, 0]),
    ]
  },
  cameras: [
    camera("front", "广场望鼓", [-145, 2.62, 126], [5, 24, -5], 22),
    camera("west", "花街回望", [-73, 22, 15], [0, 25, -4], 50),
    camera("stage", "落槌", [-19, 5.62, 19], [1, 20, -1], 80),
    camera("strike", "击鼓", [-9.5, 7.62, 10.5], [0.5, 22, 0.5], 89),
    camera("pad", "鼓心", [-15.5, 7.62, 15.5], [-9.5, 6.1, 10.5], 71),
    camera("cakes", "分春糕", [-32.5, 2.62, 1.5], [-31.5, 2.9, -5], 74),
    camera("tea", "烹春茶", [8.5, 2.62, 28.5], [15.5, 2.9, 29.5], 74),
    camera("gallery", "曲席", [-26.5, 3.7, 28.5], [-15.5, 2.3, 29.5], 75),
    camera("entry", "戏楼", [-38.5, 2.62, 8.5], [0, 18, 0], 66),
    camera("stands", "入席", [-27.5, 2.62, 27.5], [0.5, 19, 0.5], 70),
    camera("dais", "花鼓岛", [-52, 73, 93], [0, 21, 0], 45),
    camera("back", "翻锦", [93, 45, -75], [0, 24, 0], 39),
    camera("aerial", "台心", [0.5, 123, 0.51], [0.5, 0, 0.5], 45, 90),
  ],
})
