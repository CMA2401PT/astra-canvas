import { defineSchematic } from "astra-canvas"
import model from "./model.schem"

// 朱楼东侧有一棵树与檐角相接。只去掉树干和枝条，留下最外侧的桦木楼梯。
export default defineSchematic("新天堂 · 朱楼", model, {
  crop: [0, 8, 0, 45, 99, 46],
  replace: { spruce_wood: "air", gray_terracotta: "air" },
})
