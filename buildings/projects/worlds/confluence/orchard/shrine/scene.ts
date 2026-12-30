import { defineSchematic } from "astra-canvas"
import model from "@/shared/architecture/chinese/paradise/shrine/model.schem"

// B255 东端最后一列只有三格与主体脱离的木头和陶块。
export default defineSchematic("新天堂 · 金顶小祠", model, {
  namespace: "confluence-b255",
  crop: [0, 1, 0, 20, 27, 18],
})
