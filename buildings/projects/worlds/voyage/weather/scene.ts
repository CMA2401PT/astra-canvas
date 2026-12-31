import { defineBuilding } from "astra-canvas"
import { Joinery, lens, swatch } from "../craft.ts"
import { sunAt } from "../daybreak/scene.ts"
import { openings } from "./clearance.ts"
import { cloudPalette, formBank, type Bank } from "./volume.ts"

// 云从旅人脚下斜升到日轮下方。前三组沿天梯向远处退，近处的碎云让出银燕的机翼。
// 每个上升气流由中心坐标和三个方向的半径确定，风把高处的云顶推向右侧。
const banks: Bank[] = [
  { id: "rainshore", name: "旅人脚下的雨岸", shear: .26, scale: .62, heads: [
    [-199,404,107,44,20,43], [-187,422,83,44,37,47], [-160,420,56,60,31,48],
    [-170,436,93,32,24,34], [-137,426,112,41,29,34], [-95,412,90,59,18,37],
    [-114,432,36,55,22,42], [-178,412,4,57,27,59], [-126,414,-47,52,23,45],
    [-68,422,-52,51,23,39], [-205,401,133,37,11,27],
  ] },
  { id: "crossing", name: "回弧下的云海", shear: .36, scale: .57, heads: [
    [-66,426,88,53,24,45], [-43,441,94,40,29,33], [-21,432,126,52,21,28],
    [14,445,77,64,31,50], [38,453,38,39,24,42], [66,441,70,45,19,36],
    [-24,439,13,58,24,61], [-5,445,-38,56,28,45], [64,451,-49,54,24,54],
    [29,432,114,51,14,28], [-68,448,42,32,20,39],
  ] },
  { id: "sunward", name: "日轮下的积云", shear: .24, scale: .67, heads: [
    [91,456,-54,68,26,50], [148,464,-81,58,31,48], [193,471,-45,48,34,49],
    [163,487,-47,36,35,39], [194,494,-77,36,33,36], [214,478,-64,31,23,36],
    [107,457,2,57,32,55], [136,471,12,35,29,32], [166,459,36,49,22,38],
    [95,445,54,54,16,27], [201,456,3,45,15,29], [129,465,-116,68,13,32],
  ] },
  { id: "drift", name: "云底的侧风", shear: .68, scale: .32, heads: [
    [112,401,113,43,8,15], [143,412,99,43,10,19], [174,423,84,34,13,24],
    [197,423,73,47,7,17], [216,432,69,32,6,14],
  ] },
  { id: "strand", name: "雨幕前的薄云", shear: .56, scale: .32, heads: [
    [-235,372,119,23,5,16], [-207,376,110,39,9,23], [-180,378,106,31,7,22],
  ] },
]

const clouds = banks.map(bank => formBank(bank, { sun: sunAt, openings, altitude: 445, heightRange: 80 }))

export default defineBuilding({
  name: "唯有一瞬 · 暴雨的背面", namespace: "voyage-weather", environment: "ink", seed: 6619,
  palette: { ...cloudPalette, rain: { ...swatch("远雨", "#7586ab", .07), opacity: .5 } },
  fills: Object.fromEntries(clouds.map(({ part, fill }) => [part.id, fill])),
  build({ random }) {
    const rain = new Joinery()
    // 雨脚从西侧低云里落下，避开天梯和尾迹。
    for (let i = 0; i < 16; i++) {
      const x = -226 + random("lower" + i) * 47
      const z = 105 + random("z" + i) * 10
      rain.line("rain-" + i * 2, "rain", [[x, 376, z], [x - 6, 360 - 28 * random("rain" + i), z + 8]])
    }
    return [...clouds.map(c => c.part), ...rain.parts]
  },
  cameras: [lens("cloud", "云背", [0,613,887], [0,430,0], 40,395)],
})
