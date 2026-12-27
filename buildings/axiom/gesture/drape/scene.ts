import { defineBuilding } from "astra-canvas"
import { top, xyz } from "../form.ts"
import { cuff } from "./cuff.ts"
import { sleeve } from "./sleeve.ts"
import { train } from "./train.ts"
import { textile, screen } from "./textile.ts"

export default defineBuilding({
  name: "风过衣襟",
  namespace: "axiom-drape",
  params: { east: 0 },
  palette: textile,
  fills: screen,
  build({ params }) {
    return [train(params.east > 0), sleeve(), cuff()]
  },
  cameras: [
    top("cloth", "衣褶与衣摆", xyz(335, 714, 0), 800, 0.92, [0, 0, 0.56, 1]),
    top("wrist", "斜襟银扣", xyz(413, 400, 59), 140, 1.4, [0.56, 0, 0.44, 0.5]),
    {
      id: "side",
      name: "袖身侧面",
      eye: [547, 506, -116],
      target: xyz(409, 406, 55),
      ortho: 246,
      fitAspect: 1,
      fov: 35,
      rect: [0.56, 0.5, 0.44, 0.5],
    },
  ],
})
