import { defineSchematic } from "astra-canvas"
import model from "./model.schem"

export default defineSchematic("新天堂 · 城楼与墙段", model, { crop: [0, 1, 0, 68, 83, 28] })
