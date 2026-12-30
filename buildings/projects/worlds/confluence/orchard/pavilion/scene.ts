import { defineSchematic } from "astra-canvas"
import model from "@/shared/architecture/chinese/paradise/pavilion/model.schem"

// 沿用《新天堂》B38 的原始网格与底层裁切，去掉脱离基底的草、蕨、蒲公英和麦穗。
// 原先在空中以金合欢门扇围合的灯罩改为橘色灯块，更新方块时不会脱落。
export default defineSchematic("新天堂 · 双檐方阁", model, {
  namespace: "confluence-b38",
  crop: [0, 1, 0, 45, 73, 49],
  replace: { grass: "air", fern: "air", wheat: "air", dandelion: "air", acacia_door: "shroomlight" },
})
