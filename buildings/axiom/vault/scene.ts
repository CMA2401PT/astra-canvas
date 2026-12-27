import { defineBuilding } from "astra-canvas"
import { Form, ortho, lens } from "../atelier.ts"
import { draught, slate } from "./slate.ts"
import { label } from "./label.ts"
import { meridian, field } from "./meridian.ts"

const base = new Form()
base.join("table", "轧制图纸", draught())
base.join("dial", "大刻度盘", meridian())
base.join("signature", "署名与分步图", label())
const strokes = field()
export default defineBuilding({
  name: "子午盘与制图台",
  namespace: "axiom-vault",
  seed: 453,
  params: { field: 1 },
  palette: slate,
  fills: { ...base.fills, ...strokes.fills },
  build({ params: { field } }) {
    return [
      ...base.parts,
      ...(field > 0 ? [{ id: "paths", kind: "group" as const, name: "八道牵引线", children: strokes.parts }] : []),
    ]
  },
  cameras: [
    ortho("whole", "全幅", 836, 560, 1260, 1856, [0, 0, 0.6, 1]),
    ortho("rings", "两翼", 835, 192, 500, 1130, [0.6, 0, 0.4, 0.52]),
    lens("edge", "边框", [-60, 184, 47], [71, -18, -51], 46, [0.6, 0.52, 0.4, 0.48]),
  ],
})
