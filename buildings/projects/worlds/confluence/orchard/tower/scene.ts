import { defineSchematic } from "astra-canvas"
import model from "@/shared/architecture/chinese/paradise/tower/model.schem"

// 原作 B31 在二楼铺过一圈星空。用靛色发光石留住星光，避免触发末地传送。
// 裁切边界和东侧树干仍沿用共享朱楼的设定。
export default defineSchematic("新天堂 · 朱楼", model, {
  namespace: "confluence-b31",
  crop: [0, 8, 0, 45, 99, 46],
  replace: {
    spruce_wood: "air",
    gray_terracotta: "air",
    end_portal: "crying_obsidian",
    // 南檐外各有一格与楼体完全分离的彩玻璃片。
    pink_stained_glass_pane: "air",
    white_stained_glass_pane: "air",
  },
})
