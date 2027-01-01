import { defineBuilding } from "astra-canvas"
import { lens } from "@/shared/lib/joinery.ts"
import { palette, alps } from "./mass.ts"

export default defineBuilding({
  name:"海尽头的雪线",namespace:"first-ridge",seed:406,environment:"coast",
  palette,fills:{divide:alps.fill},build:()=>[alps.part],
  cameras:[
    lens("ridge","风从海上来",[-28,169,623],[-42,174,-413],30,406),
    lens("gully","石缝的流冰",[-252,153,-162],[-126,184,-373],43),
  ],
})
