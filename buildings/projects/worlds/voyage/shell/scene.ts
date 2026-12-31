import { defineBuilding } from "astra-canvas"
import { palette, view } from "./loom.ts"
import { island, landing, niches, quay, fern } from "./landing.ts"
import { canopy, volute } from "./porcelain.ts"
import { arcade, dialPlate, stairs, dial, refractor } from "./observatory.ts"

import { chamber, pair, shellSeed, silk, skylight, starCount, starFloor } from "./stars.ts"
export { shellSeed, skyAtlas } from "./stars.ts"
export default defineBuilding({
  name: "闲星室 · 汐",
  namespace: "voyage-shell",
  environment: "ink",
  seed: shellSeed,
  palette,
  params: { skySeed: 0, star: 0 },
  normalize: p => ({ skySeed: Math.trunc(p.skySeed) | 0, star: Math.min(starCount, Math.max(0, Math.round(p.star))) }),
  fills: { dial, silk, skylight, starFloor, quay, fern },
  build({ seed, params }) {
    return [
      island(), canopy(), arcade(), chamber(params.skySeed || seed, params.star), niches(), landing(),
      dialPlate(), stairs(), volute(), refractor(),
    ]
  },
  cameras: [
    view("pearl", "海螺", [22, 71, 192], [-1,39,0], 35, [0,0,0.5,0.62]),
    view("gate", "东门", [54.5, 10.2, 11.1], [21, 13.97, 10.5], 62, [0.5,0,0.5,0.31]),
    view("crest", "望远镜", [54, 48, 76], [14, 47.8, 9], 39, [0.5,0.31,0.5,0.31]),
    view("drift", "入夜", [17.3, 8.83, 9.5], [-2, 10.7, 0], 81, [0,0.62,0.333,0.38]),
    view("left", "左 · 你看见了什么", pair[0], [pair[0][0] + 3.4, 25, -12], 77, [0.333,0.62,0.333,0.38]),
    view("right", "右 · 1.08 格", pair[1], [pair[1][0] + 3.4, 25, -12], 77, [0.666,0.62,0.334,0.38]),
  ],
})
