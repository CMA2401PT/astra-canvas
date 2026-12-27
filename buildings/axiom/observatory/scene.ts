import { defineBuilding } from "astra-canvas"
import { Bay, hardware, theatre } from "./joinery.ts"
import { vestibule } from "./vestibule.ts"
import { arcades } from "./arcades.ts"
import { knot } from "./knot.ts"
import { promenade } from "./promenade.ts"
import fold from "./fold/scene.ts"
import cycle from "./cycle/scene.ts"

const hall = new Bay()
hall.add("gallery", "纸与火 · 悬置展廊", arcades())
hall.add("orrery", "回到原点 · 三叶结", knot())
hall.add("walk", "栈道与看台", promenade())
hall.add("lobby", "序厅 · 星图", vestibule())
export default defineBuilding({
  name: "轴心展馆",
  namespace: "axiom-gallery",
  environment: "ink",
  palette: hardware,
  fills: hall.fills,
  build({ place }) {
    return [...hall.parts, place("paper", fold), place("power", cycle)]
  },
  cameras: [{ ...theatre("gallery", "轴心展馆", [0, 217, 679], [0, 151, 490], 47), avoidPanels: true }],
})
