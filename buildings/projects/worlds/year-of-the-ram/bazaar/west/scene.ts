import { defineBuilding, type Node } from "astra-canvas"
import arc from "../../../../../shared/architecture/chinese/arc-zither/scene.ts"
import gallery from "../../../../../shared/parts/chinese/jin-walk/scene.ts"
import { box, sit } from "../joinery.ts"
import { gardenFills, detail } from "../garden.ts"
import { festival, grove, lotus, pond, stone, tiles, timber, wares } from "../materials.ts"
import { ground } from "./paths.ts"
import riddle from "../riddle/scene.ts"
import flower from "../lotus/scene.ts"
import bridge from "../bridge/scene.ts"
import bell from "../bell/scene.ts"
import spring from "../spring/scene.ts"
import stall from "../stall/scene.ts"
import lamp from "../lantern/scene.ts"
import canopy from "../canopy/scene.ts"

export default defineBuilding({
  name: "西市 · 上元灯会", namespace: "ram-fair-west", environment: "ink", seed: 202702,
  palette: { ...timber, ...tiles, ...stone, ...festival, ...grove, ...lotus, ...pond, ...wares },
  fills: {
    ground: { name: "三池与花路", preview: "grass", apply: ground },
    ...gardenFills,
  },
  build({ seedFor }) {
    const parts: Node[] = [
      box("garden", "ground", [-176, 63, -32], [-78, 65, 102]),

      // 桥西是钟声、荷花和琴，月门朝东正对谜台。
      sit("riddle", riddle, -100, 64, 0),
      sit("bells", bell, -150, 64, -10),
      sit("crescent", gallery, -131, 64, -10, 90, { kind: 0, length: 37, gate: 1 }),
      sit("pool-bridge", bridge, -150, 64, 8, 90, { run: 9, tone: 1 }),
      sit("main-bridge", bridge, -146, 64, 38, 0, { half: 5, run: 15 }),
      sit("lotus", flower, -150, 64, 61),
      sit("theatre", arc, -150, 64, 91, 180, { width: 35, depth: 19, height: 8, tone: 1 }),

      // 东面的廊子与西岸隔水，廊心另有一道门，能从街上直穿到小池。
      sit("portico", gallery, -94, 64, 54, 0, { kind: 1, length: 25, gate: 1 }),
      sit("garden-bridge", bridge, -94, 64, 75, 90, { run: 14, half: 3 }),
      sit("paper", stall, -159, 64, 24, 0, { a: 5, kind: 4, tone: 0 }),
      sit("lantern", stall, -133, 64, 21, 90, { a: 6, kind: 3, tone: 2 }),
      sit("fruit", stall, -127, 64, 60, 90, { a: 6, kind: 0, tone: 0 }),
      sit("peony", stall, -89, 64, 27, -90, { a: 4, kind: 2, tone: 1 }),
      sit("oranges", stall, -87, 64, -25, -90, { a: 4, kind: 1, tone: 0 }),
      sit("cakes", stall, -127, 64, 89, 90, { a: 5, kind: 1, tone: 3 }),

      sit("theatre-flags", canopy, -150, 76, 84, 0, { span: 15, rise: 2, kind: 0, gap: 3 }),
      sit("lattice", canopy, -121, 76, 0, 0, { span: 10, rise: 1, kind: 1, gap: 3, step: 5 }),
      sit("wave", canopy, -96, 79, 38, 0, { span: 11, rise: 3, kind: 1, gap: 3, step: 6 }),
    ]
    for (const j of [-1, 1]) {
      const x = -96 + 11 * j
      // 牌杆立在东西向主街两侧，中央留整条通道。
      parts.push(
        box("flag-" + j, "jamb", [x, 65, 31], [x, 79, 31]),
        box("bar-" + j, "cedar", [x, 79, 31], [x, 79, 38]),
        box("brace-" + j, "gold", [x, 78, 31], [x, 78, 33]),
        box("crown-" + j, "light", [x, 80, 31]),
        box("foot-" + j, "ring", [x, 65, 31], [x, 66, 31]),
        sit("lucky-" + j, lamp, -150 + j * 12, 72, 83, 0, { kind: 1 }),
        sit("left-" + j, lamp, -94 + j * 6, 72, 49, 0, { kind: 0 }),
      )
    }
    for (const [i, x, z, width, height, pine] of [
      [1, -170, -24, 11, 16, 0], [2, -169, 8, 12, 22, 0], [3, -140, 13, 11, 15, 1],
      [4, -113, -24, 14, 20, 0], [5, -85, -17, 9, 13, 1],
      [6, -113, 19, 9, 14, 0], [7, -170, 43, 13, 21, 0], [8, -132, 46, 11, 14, 0],
      [9, -169, 72, 10, 15, 1], [10, -130, 73, 12, 18, 0],
      [11, -106, 65, 9, 16, 1], [12, -84, 90, 12, 18, 0], [13, -104, 93, 15, 22, 0],
      [14, -85, 63, 9, 14, 0], [15, -171, 92, 9, 16, 0], [16, -83, 44, 10, 14, 0],
    ]) {
      const id = "tree-" + i
      parts.push(sit(id, spring, x, 64, z, 0, { width, height, pine }, seedFor(id)))
    }
    for (const [x, z] of [
      [-131, 31], [-164, 31], [-128, -21], [-127, 11], [-86, 16], [-105, 46], [-125, 44],
      [-109, 56], [-121, 73], [-109, 83], [-123, 96], [-109, 98], [-94, 28], [-171, 24],
      [-162, 76], [-138, 76], [-162, -16], [-141, -24], [-92, 92],
    ]) parts.push(detail("light-" + x + "-" + z, "wayside", x, z))
    for (const [x, z] of [[-163, -5], [-138, -17], [-158, 9], [-166, 59], [-137, 59], [-143, 49], [-87, 76], [-99, 70]]) {
      parts.push(detail("lotus-" + x + "-" + z, "waterlily", x, z))
    }
    for (const [x, z, turn] of [[-108, 28, 0], [-109, -20, 0], [-128, -6, 90], [-126, 51, 0], [-126, 79, 0], [-86, 96, 0]]) {
      parts.push(detail("pot-" + x + "-" + z, "gardenPot", x, z, turn, 3))
    }
    for (const [x, z] of [[-164, 78], [-136, 79], [-88, 94], [-166, 29]]) {
      parts.push(detail("table-" + x + "-" + z, "cornerTea", x, z))
    }
    return parts
  },
  cameras: [
    { id: "west", name: "上元灯会", eye: [-32, 149, 155], target: [-129, 70, 35], fov: 48, rect: [0, 0, 1, 1] },
    { id: "north", name: "三池", eye: [-127, 280, 35.01], target: [-127, 64, 35], ortho: 145, fov: 36, rect: [0, 0, 1, 1] },
    { id: "stage", name: "猜灯谜", eye: [-99.5, 66.62, 25.5], target: [-99.5, 67.4, 12], fov: 59, rect: [0, 0, 1, 1] },
    { id: "bell", name: "响钟", eye: [-148.5, 66.62, -5.5], target: [-145.5, 67.5, -8], fov: 71, rect: [0, 0, 1, 1] },
    { id: "plaza", name: "上元街", eye: [-99.5, 67.7, 36.5], target: [-99.5, 82, 1.5], fov: 68, rect: [0, 0, 1, 1] },
    { id: "pond", name: "七星点莲", eye: [-155, 68, 81], target: [-149, 68, 65], fov: 66, rect: [0, 0, 1, 1] },
    { id: "carp", name: "上元剪纸", eye: [-99.5, 66.62, -26], target: [-99.5, 68, -11], fov: 61, rect: [0, 0, 1, 1] },
  ],
})
