import { defineBuilding, type Camera, type Point } from "astra-canvas"
import { lens, offset, translated } from "@/shared/lib/joinery.ts"
import { island, leftSeat, rightSeat, wind, crown, gallery } from "./site.ts"
import { cliff, relief } from "./relief.ts"
import { palette } from "./colors.ts"
import { foreshore, reef, colonnade, cypress, flowers } from "./shore.ts"
import { dock, sailmaker, wharf, pontoon } from "./quay.ts"
import { glasshouse, pavilion } from "./glasshouse.ts"
import { stoneStreets, lane, arch } from "./lanes.ts"
import { towers, light, belfry, lightDeck, clockDeck } from "./towers.ts"
import { villa, dwellings } from "./houses.ts"
import { cabin } from "./cabin.ts"
import { viaduct, pathFill } from "./bridges.ts"
import { panicle, pine, woodland } from "./woodland.ts"
import lookout from "@/projects/worlds/first-spring/research/tower"
import turbine from "@/projects/worlds/first-spring/wind"

const look: Point = [28, 88, 70]
const localViews: Camera[] = [
  lens("valley-spring", "雪谷的窗", [238, 251, 536], [-23, 68, 15], 41),
  lens("valley-left", "240 的位置", offset(leftSeat, [0, 1.62, 0]), look, 72),
  lens("valley-right", "就在你右边", offset(rightSeat, [0, 1.62, 0]), look, 72),
  lens("valley-source", "留灯崖屋", [4, 132, -116], [28, 122, -160], 44),
  lens("valley-fire", "营火的声音", [28.5, 119.9, -165.66], [23.1, 117.55, -161], 66),
  lens("valley-room", "给你留了灯", [29.8, 119.6, -165.49], [27, 118.4, -157.2], 82),
  lens("valley-shore", "海边的新年钟声", [-95, 72, 306], [-25, 67, 43], 54),
  lens("valley-foot", "雪线下第一枝春", [201.5, 13.62, 92.5], [108, 66, 66], 74),
  lens("valley-beacon", "想念靠岸的灯", [104, 123, 338], [9, 76, 202], 56),
  lens("valley-market", "年初一的花市", [-79, 93, 232], [-116, 45, 136], 46),
  lens("valley-jetty", "鲜花码头", offset(pontoon, [.5, 1.62, .5]), [-116, 38, 168], 69),
  lens("valley-midnight", "听钟", offset(clockDeck, [.5, 1.62, .5]), [10, 61, 178], 76),
  lens("valley-watch", "守望", offset(lightDeck, [.5, 1.62, .5]), [467, 239, 65], 80),
  lens("valley-embark", "等风停靠", [-38, 63, 342], [-116, 25, 192], 46),
  lens("valley-wharf", "补帆的人", [-118, 25, 266], [-127, 18, 214], 47),
  lens("valley-palm", "温室里的白百合", [-132.5, 36.2, 118.5], [-132, 41, 160], 70),
  lens("valley-river", "桥下听钟", [-40, 40, 138], [-49, 53, 72], 57),
  lens("valley-city", "城中会下雨吗", [-64, 174, 349], [-59, 47, 77], 44),
  lens("valley-town", "风筝路", [-120, 96, 167], [-112, 60, 27], 51),
  lens("valley-crest", "山肩上的灯", [-141, 231, 337], [-17, 38, 13], 47),
  lens("valley-atlas", "西岛鸟瞰", [-5, 662, 21], [-5, 0, 20.9], 45, 535),
]

export const valleyCameras = translated(localViews, island)
export default defineBuilding({
  name: "初春号 · 雪谷的窗",
  namespace: "afterglow-valley",
  seed: 240108,
  environment: "coast",
  palette,
  fills: { cliff, reef, colonnade, cypress, flowers, villa, dock, sailmaker, pavilion, lane, arch, light, belfry, pathPlank: pathFill, panicle, pine },
  cameras: valleyCameras,
  build({ place }) {
    return [{
      id: "west", kind: "group", name: "西岛", transform: { translate: island },
      children: [
        { id: "land", kind: "group", name: "融雪山脊", children: relief() },
        foreshore(),
        woodland(),
        cabin(),
        stoneStreets(),
        dwellings(),
        towers(),
        glasshouse(),
        wharf(),
        place("wind", turbine, {
          transform: { translate: wind }, params: { hub: 79, blade: 36, phase: -29, yaw: 172 },
        }),
        place("west-wind", turbine, {
          transform: { translate: crown }, params: { hub: 93, blade: 45, phase: 52, yaw: 10 },
        }),
        ...viaduct(),
        place("lookout", lookout, { transform: { translate: gallery } }),
      ],
    }]
  },
})
