import { defineBuilding, type Point } from "astra-canvas"
import { Joinery, lens } from "../craft.ts"
import { hair } from "./wind.ts"
import { coat } from "./coat.ts"
import { gesture } from "./hands.ts"
import { balustrade } from "./rail.ts"
import { portrait } from "./face.ts"
import { colors, stitches } from "./tailor.ts"

// 右眼前的第一个空气格，与近处的睫毛相邻。太阳由总图提供。
export const travelerEye: Point = [4.09, 68.46, 2.43]
export const travelerSight = lens("first-sight", "从她眼里", travelerEye, [348, 134, -174], 36)

export const travelerCameras = [
  lens("first-light", "初次见面", [8, 57, 55], [27.5, 61.5, 0], 46),
  lens("guard", "手的背面", [-60, 64, 116], [34, 54, -34], 36),
  lens("salute", "仰望", [13, 63, 42], [-1, 65, 0], 34),
]
export default defineBuilding({
  name: "旅人 · 初次见面",
  namespace: "voyage-traveler",
  environment: "ink",
  seed: 108,
  palette: colors,
  fills: stitches,
  build() {
    const yard = new Joinery()
    balustrade(yard.group("rail", undefined, "朱栏"))
    portrait(yard.group("portrait", undefined, "日出的方向"))
    hair(yard.group("silver", undefined, "向西的银发"))
    coat(yard.group("coat", undefined, "深蓝风衣"))
    gesture(yard.group("gesture", undefined, "瓷手"))
    return yard.parts
  },
  cameras: [
    { ...lens("outline", "侧影", [-9, 68, 135], [-9, 37, 0], 38, 87), fitAspect: .84 },
    ...travelerCameras,
    lens("face", "抬眼", [18, 65, 22], [0, 67, 0], 29),
    lens("facing", "从身后", [-20, 56, 35], [2, 65, 0], 34),
    lens("wrist", "朱栏和瓷手", [27, 42, 31], [13.5, 35, 8.2], 33),
    lens("turn", "逆风", [75, 49, 75], [0, 38, 0], 45),
    lens("behind", "远航", [-69, 58, -70], [-5, 38, 0], 49),
  ],
})
