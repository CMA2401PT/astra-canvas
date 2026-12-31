import { defineBuilding } from "astra-canvas"
import { daylight, dawnColors, scattered } from "./dawn.ts"
import { cabin } from "./cabin.ts"
import { hull } from "./hull.ts"
import { roof } from "./sails.ts"
import { observationRoom } from "./table.ts"
import { windowCameras } from "./view.ts"
import { fine, palette, Timber } from "./wood.ts"

export { windowDoor, windowFeet, windowEyes, homeSun, blueStar, chimeCell, windowCameras } from "./view.ts"

export default defineBuilding({
  name: "往右一格 · 日出窗室",
  namespace: "voyage-window",
  seed: 108,
  environment: "ink",
  params: { showSun: 1 },
  normalize: ({ showSun }) => ({ showSun: Number(showSun >= 0.5) }),
  palette: { ...palette, ...dawnColors },
  fills: { ...fine, scattered },
  build({ params }) {
    const g = new Timber()
    hull(g)
    cabin(g)
    roof(g)
    observationRoom(g)
    if (params.showSun) daylight(g.branch("study", "单开试光"))
    return g.parts
  },
  cameras: [
    { id: "house", name: "帆下暖屋", eye: [72, 53, 129], target: [0, 22, 0], fov: 29, rect: [0, 0, 1, 1] },
    ...windowCameras,
    { id: "profile", name: "向阳", eye: [0, 52, 130], target: [0, 22, 0], fov: 31, ortho: 65, fitAspect: 1.27, rect: [0, 0, 1, 1] },
    { id: "deck", name: "沿廊", eye: [-36, 12, 1], target: [6, 12, 0], fov: 53, rect: [0, 0, 1, 1] },
  ],
})
