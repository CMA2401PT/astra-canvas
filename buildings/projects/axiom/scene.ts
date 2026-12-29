import { defineBuilding } from "astra-canvas"
import { ortho } from "./atelier.ts"
import vault from "./vault/scene.ts"
import muse from "./muse/scene.ts"
import plates from "./plates/scene.ts"
import gesture from "./gesture/scene.ts"
import observatory from "./observatory/scene.ts"
import engine from "./engine/scene.ts"

export default defineBuilding({
  name: "ASTRA · 万物可解",
  namespace: "axiom",
  seed: 1830,
  environment: "ink",
  params: { field: 1, guides: 1, spread: 1, phase: 0, outline: 1 },
  catalog: { vault, muse, gesture, engine, plates, observatory },
  build({ place, params: { field, guides, spread, phase, outline } }) {
    return [
      place("board", vault, { params: { field } }),
      place("portrait", muse),
      place("sleeves", gesture),
      place("plates", plates, { params: { outline } }),
      place("engine", engine, { params: { guides, spread, phase } }),
      place("gallery", observatory),
    ]
  },
  // 一幅图铺满一个视口。fitAspect 让窄屏和展开侧栏时同样容得下四边。
  cameras: [{ ...ortho("whole", "万物可解 · 全景", 836, 560, 1232, 1808), avoidPanels: true }],
})
