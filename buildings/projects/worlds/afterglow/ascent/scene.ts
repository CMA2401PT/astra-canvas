import { defineBuilding } from "astra-canvas"
import { Joinery, lens, paints, swatch } from "@/shared/lib/joinery.ts"
import { leaves } from "./leaves.ts"
import { landings } from "./balcony.ts"
import { arcade } from "./arcade.ts"
import { installLights } from "./lights.ts"
import { walkway, paving } from "./walk.ts"

export { bridgeLights, readBridgeLights } from "./lights.ts"
export { ascentPath, ascentSamples } from "./path.ts"

export default defineBuilding({
  name: "装订天梯 · 一盏灯的两边",
  namespace: "afterglow-ascent",
  seed: 240,
  environment: "ink",
  palette: {
    ...paints("paper", "edge", "vellum", "chalk", "stone", "ash", "shade", "iron", "ink", "copper", "bronze",
      "gold", "green", "amber", "flame", "darkLeaf", "fern", "petal"),
    blush: swatch("早樱", "#ffd7cb", .26, "leaf"),
    coral: swatch("花蒂", "#e25b61", .22, "leaf"),
    inkwash: swatch("浅褐墨", "#c5936e", .11, undefined, .51),
    verso: swatch("纸背的反光", "#f9c282", .12, undefined, .59),
    recto: swatch("金边衬纸", "#ffe0ad", .11, undefined, .69),
    parchment: swatch("朝阳的扉页", "#fff3de", .08, undefined, .76),
    cord: swatch("朱砂绳", "#cd3125", .06, undefined, .1),
    half: { ...swatch("半阶 · 象牙", "#ffefd2", .12), shape: "slab" },
    halfLine: { ...swatch("半阶 · 装订线", "#f5ae59", .13, "metal"), shape: "slab" },
    halfShade: { ...swatch("半阶 · 靛青", "#29394f", .14), shape: "slab" },
    lit: swatch("亮着的灯", "#ffdb7c", .03, undefined, 1),
    unlit: swatch("熄着的灯", "#285567", .14, "metal"),
  },
  fills: { binding: paving },
  build() {
    const j = new Joinery()
    arcade(j.group("arcade"))
    walkway(j.group("walk"))
    landings(j.group("porch"))
    leaves(j.group("press"))
    installLights(j.group("message"))
    return j.parts
  },
  cameras: [
    { ...lens("ascent-s", "走上云端", [0, 789, 1500], [0, 460, 0], 42, 970), fitAspect: .75 },
    lens("ascent-wind", "刚刚翻到你", [-79, 579, 249], [-189, 525, 74], 39),
    lens("ascent-paper", "未曾见过的太阳", [97, 303, -110], [145, 256, -173], 45),
    lens("ascent-turn", "金色回旋", [168, 488, 407], [121, 376, 95], 45),
    lens("ascent-cable", "提灯的手", [42, 434, 206], [-39, 425, 124], 40),
    lens("ascent-globe", "星窗", [17, 426, 197], [11.8, 422.4, 126.9], 40),
    lens("ascent-step", "天梯上的一双灯", [.5, 445.12, 126.5], [-62, 470, 121], 76),
    lens("ascent-porch", "一盏灯的两边", [-216, 811, 254], [-161, 787, 108], 56),
    lens("ascent-gate", "扉页", [-85.5, 8.62, 61.5], [-117, 23, 56], 65),
    lens("ascent-veil", "云上的拱门", [-334, 832, 173], [-192, 808, 43], 43),
  ],
})
