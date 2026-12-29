import { defineSchematic } from "astra-canvas"
import model from "./model.schem"

export default defineSchematic("新天堂 · 沿街铺", model, { crop: [0, 1, 0, 25, 21, 17] })
