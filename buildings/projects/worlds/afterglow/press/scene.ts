import { defineBuilding } from "astra-canvas"
import { finials, oriel } from "./finials.ts"
import { yard } from "./yard.ts"
import { Joinery, lens } from "@/shared/lib/joinery.ts"
import { pigments, windows } from "./ornament.ts"
import { machineHalls, roofs } from "./halls.ts"
import { facade, frontFills } from "./facade.ts"
import { presses, rollerFills } from "./roller.ts"
import { chimneys, vapors } from "./steam.ts"
import { roomFills, thresholds, workroom } from "./workroom.ts"

export default defineBuilding({
  name: "日出印务所",
  namespace: "afterglow-press",
  environment: "ink",
  seed: 240,
  palette: pigments,
  fills: { windows, oriel, ...roofs, ...frontFills, ...rollerFills, ...vapors, ...roomFills },
  build() {
    const g = new Joinery()
    machineHalls(g.group("halls"))
    facade(g.group("front"))
    thresholds(g.group("road"))
    workroom(g.group("lobby"))
    finials(g.group("details"))
    presses(g.group("machines"))
    chimneys(g.group("chimneys"))
    yard(g.group("yard"))
    return g.parts
  },
  cameras: [
    lens("press-quay", "海边的印务所", [-84, 108, 355], [10, 44, 151], 32),
    lens("press-hall", "朝海的门", [21, 69, 350], [12, 52, 153], 34),
    lens("press-wheels", "转动的第一行", [-59, 38, 233], [-28, 28, 162], 39),
    lens("press-roll", "日出", [-28.5, 57, 212], [-28.5, 25, 171], 42),
    lens("press-east", "排字间", [98, 32, 225], [54, 27, 154], 42),
    lens("press-door", "海边来信", [15.5, 19, 224], [15.5, 31, 182], 58),
    lens("press-glass", "玻璃上的清晨", [15.5, 28, 162.5], [15.5, 32, 182], 69),
    lens("press-counter", "一盏灯的时间", [15.5, 16.62, 178.5], [13.5, 24, 139], 71),
    lens("press-desk", "铅字与收信人", [13.5, 23, 154.5], [4.5, 18, 163], 54),
  ],
})
