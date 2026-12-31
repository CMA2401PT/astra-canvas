import { defineBuilding, type Camera } from "astra-canvas"
import { Joinery, lens } from "../craft.ts"
import { stance, trailArm, castArm, sweater, wind, face, ball, palette } from "./figure.ts"

export { ballCenter } from "./figure.ts"

const cameras: Camera[] = [
  { ...lens("pitch", "扔得再远一点", [1.2, 41.5, 100], [1.2, 19, 0], 38, 43), fitAspect: 1.22, rect: [0,0,0.64,1] },
  { ...lens("gaze", "松手", [36, 34, 41], [9, 27, 0], 38), rect: [0.64,0,0.36,0.5] },
  { ...lens("throw", "风从哪儿来", [-65, 42, -61], [0, 18, 1], 31), rect: [0.64,0.5,0.36,0.5] },
]
export default defineBuilding({
  name: "第一颗球 · 往太阳去",
  namespace: "voyage-ball",
  seed: 108,
  environment: "ink",
  palette,
  build() {
    const p = new Joinery()
    stance(p)
    trailArm(p)
    sweater(p)
    wind(p)
    face(p)
    castArm(p)
    ball(p)
    return p.parts
  },
  cameras,
})
