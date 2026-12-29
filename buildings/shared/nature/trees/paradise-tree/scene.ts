import { defineSchematic } from "astra-canvas"
import model from "./model.schem"

export default defineSchematic("新天堂 · 石池庭树", model, {
  replace: { oak_wood: "air", spruce_planks: "air" },
})
