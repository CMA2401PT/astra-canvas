import { defineBuilding, defineSchematic } from "astra-canvas"
import model from "@/shared/architecture/chinese/paradise/kiosk/model.schem"

// B183 的低檐要保留到两端。到第十八层才收紧选区，避开东北侧邻楼的 46 格檐饰。
const eaves = defineSchematic("方亭 · 柱与檐", model, {
  namespace: "confluence-b183-eaves",
  crop: [0, 1, 0, 28, 19, 29],
})
const crown = defineSchematic("方亭 · 攒尖", model, {
  namespace: "confluence-b183-crown",
  crop: [9, 19, 10, 18, 30, 19],
})

export default defineBuilding({
  name: "新天堂 · 青瓦方亭",
  namespace: "confluence-b183",
  build({ place }) {
    return [place("eaves", eaves), place("crown", crown, { transform: { translate: [-1, 18, 0] } })]
  },
  cameras: [{ id: "kiosk", name: "山亭", eye: [35, 35, 61], target: [0, 12, 0], fov: 31, rect: [0, 0, 1, 1] }],
})
