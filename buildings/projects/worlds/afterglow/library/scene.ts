import { defineBuilding } from "astra-canvas"
import { Joinery, lens, translated } from "@/shared/lib/joinery.ts"
import { gardenFills } from "./gardens.ts"
import { quays, quayFills } from "./quays.ts"
import { galleryFills, wings } from "./wings.ts"
import { towers, towerFills } from "./towers.ts"
import { town, townFills } from "./town.ts"
import { marina } from "./marina.ts"
import { colors } from "./palette.ts"
import { envelope, rotunda } from "./rotunda.ts"
import { stackFills, stacks, lectern } from "./stacks.ts"
import { heliostat, orrery, sun } from "./sun.ts"
import { libraryOrigin, markers, reader, sunlight } from "./skylight.ts"

export { libraryOrigin }
export const libraryCameras = translated([
  lens("library-sun", "日光总馆", [-57, 296, 826], [0, 91, 26], 34),
  lens("library-port", "日照书城", [-372, 284, 707], [0, 86, 34], 39),
  lens("library-market", "书市引潮", [-122, 48, 339], [7, 43, 95], 54),
  lens("library-town", "西坡街", [-287, 88, 238], [-159, 43, 58], 53),
  lens("library-roofs", "屋脊", [-77, 572, 126], [0, 48, 37], 49),
  lens("library-quay", "上岸", [-77, 43, 211], [6, 67, 35], 61),
  lens("library-arc", "一万册书", [0, 68, 248], [0, 83, 28], 42),
  lens("library-hour", "人造太阳", [-25, 88, 78], sun, 71),
  lens("library-desks", "初次抬头", [0, 33.62, 85], [0, 89, -4], 81),
  lens("library-skylight", "你读过的日光", reader, [-15.15, 126.34, 29.71], 55),
  lens("library-ray", "天窗外", reader, sunlight, 11),
  lens("library-page", "下一页", [4.5, 53, 24.2], [0, 39, 20], 58),
], libraryOrigin)

export default defineBuilding({
  name: "日光总馆 · 第一万零一页",
  namespace: "afterglow-library",
  environment: "ink",
  seed: 108240,
  palette: colors,
  fills: { ...envelope, ...stackFills, ...heliostat, ...gardenFills, ...quayFills, ...galleryFills, ...townFills, ...towerFills },
  build() {
    const assembly = new Joinery()
    const g = assembly.group("city", { translate: libraryOrigin })
    town(g)
    towers(g)
    quays(g)
    rotunda(g)
    wings(g)
    stacks(g)
    lectern(g)
    markers(g)
    orrery(g)
    marina(g)
    return assembly.parts
  },
  cameras: libraryCameras,
})
