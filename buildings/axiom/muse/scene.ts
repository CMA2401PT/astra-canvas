import { defineBuilding } from "astra-canvas"
import { Form, ortho, lens } from "../atelier.ts"
import { pigment } from "./enamel.ts"
import { visage } from "./visage.ts"
import { crown } from "./crown.ts"
import { locks } from "./locks.ts"
import { mantle } from "./mantle.ts"
import { diadem } from "./diadem.ts"

const body = new Form()
body.join("locks", "长发与回旋", locks())
body.join("garment", "长袍与领针", mantle())
body.join("face", "瞳中有光", visage())
body.join("crown", "额发与新月", crown())
body.join("diadem", "新月与六瓣扣", diadem())

export default defineBuilding({
  name: "执笔者 · Astra",
  namespace: "axiom-portrait",
  seed: 1830,
  palette: pigment,
  fills: body.fills,
  cameras: [
    ortho("portrait", "自画像", 840, 369, 752, 790, [0, 0, 0.61, 1]),
    ortho("eyes", "目光", 840, 302, 185, 304, [0.61, 0, 0.39, 0.33]),
    lens("study", "侧光", [538, 438, 410], [836, 285, 146], 41, [0.61, 0.33, 0.39, 0.33]),
    lens("profile", "轮廓", [1245, 308, 154], [840, 269, 116], 53, [0.61, 0.66, 0.39, 0.34]),
  ],
  build() {
    return body.parts
  },
})
