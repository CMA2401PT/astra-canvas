import { defineBuilding, type Node } from "astra-canvas"
import { festival, grove, lotus, pond, stone, tiles, timber, wares } from "../materials.ts"
import { box, sit } from "../joinery.ts"
import { gardenFills, detail } from "../garden.ts"
import { floor } from "./street.ts"
import shop from "../shop/scene.ts"
import stall from "../stall/scene.ts"
import bridge from "../bridge/scene.ts"
import couplet from "../couplet/scene.ts"
import spring from "../spring/scene.ts"
import canopy from "../canopy/scene.ts"
import lantern from "../lantern/scene.ts"

export default defineBuilding({
  name: "南市 · 一街春信", namespace: "ram-fair-south", seed: 202701,
  environment: "ink",
  palette: { ...timber, ...tiles, ...stone, ...festival, ...grove, ...lotus, ...pond, ...wares },
  fills: {
    street: { name: "金边如意与梅花砖", preview: "stone", apply: floor },
    ...gardenFills,
  },
  build({ seedFor }) {
    const parts: Node[] = [
      box("stone", "street", [-78, 63, 114], [78, 64, 198]),
      sit("west-bridge", bridge, -58, 64, 173, 0, { run: 15 }),
      sit("east-bridge", bridge, 53, 64, 149, 90, { run: 11, tone: 1 }),
      sit("tea", shop, -25, 64, 175, 90, { trade: 0, a: 9, b: 8, tone: 0 }),
      sit("fruit", shop, 26, 64, 176, -90, { trade: 1, a: 10, b: 8, tone: 1 }),
      sit("craft", shop, -26, 64, 129, 90, { trade: 2, a: 10, b: 9, tone: 1, floors: 2 }),
      sit("light", shop, 27, 64, 132, -90, { trade: 3, a: 12, b: 9, tone: 0, floors: 2 }),
      sit("books", shop, -60, 64, 131, 0, { trade: 4, a: 11, b: 7, tone: 2, floors: 2 }),
      sit("silk", shop, 59, 64, 180, 180, { trade: 5, a: 13, b: 9, tone: 0, floors: 3 }),
      sit("music", shop, 56, 64, 129, 0, { trade: 6, a: 8, b: 6, tone: 1, floors: 1 }),

      sit("right", couplet, 44, 64, 195, 0, { side: 1 }),
      sit("left", couplet, -44, 64, 195, 0, { side: -1 }),
      // 近处挑灯错开，中央留出望向开泰天门与金羊的天光。
      box("tea-arm", "cedar", [-17, 83, 177], [-9, 83, 177]),
      box("tea-elbow", "gold", [-14, 82, 177], [-11, 82, 177]),
      box("tea-rod", "rattan", [-9, 81, 177], [-9, 82, 177]),
      sit("tea-light", lantern, -9, 80, 177, 0, { kind: 2 }),
      box("fruit-arm", "cedar", [10, 83, 171], [20, 83, 171]),
      box("fruit-elbow", "gold", [13, 82, 171], [16, 82, 171]),
      box("fruit-rod", "rattan", [10, 80, 171], [10, 82, 171]),
      sit("fruit-light", lantern, 10, 79, 171, 0, { kind: 1 }),
      sit("flying", canopy, 0, 85, 187, 0, { span: 17, rise: 4, kind: 2, gap: 6, step: 6 }),
      sit("lights", canopy, 0, 79, 126, 0, { span: 18, rise: 3, kind: 1, gap: 5, step: 5 }),

      sit("oranges", stall, 12, 64, 167, -90, { kind: 0, a: 4 }),
      sit("ceramics", stall, -12, 64, 148, 90, { kind: 3, tone: 1 }),
      sit("sweets", stall, 20, 64, 153, -90, { kind: 1, tone: 2 }),
      sit("flower", stall, -68, 64, 149, 0, { kind: 2, tone: 3 }),
      sit("paper", stall, -49, 64, 148, 0, { kind: 4, tone: 1 }),
      sit("lotus", stall, -68, 64, 191, 180, { kind: 3, tone: 2, a: 4 }),
      sit("bookseller", stall, 44, 64, 157, 180, { kind: 4, tone: 3, a: 4 }),
      sit("ribbon", stall, 72, 64, 136, -90, { kind: 2, tone: 1, a: 4 }),

      detail("tea-table", "cornerTea", -11, 170, 90),
      detail("tea-bench", "cornerTea", -11, 181, 90),
      detail("stone-seat", "cornerTea", -53, 195),
      detail("garden-bench", "cornerTea", -32, 193),
      detail("water-seat", "cornerTea", 63, 163),
    ]
    for (const [i, x, z, width, height, pine] of [
      [1, -11, 156, 13, 18, 0], [2, 12, 148, 12, 16, 0], [3, -35, 150, 17, 21, 0],
      [4, -70, 183, 14, 19, 0], [5, -57, 190, 16, 22, 0], [6, -48, 159, 13, 15, 1],
      [7, -22, 192, 12, 14, 0], [8, -73, 157, 10, 15, 1], [9, -42, 122, 12, 14, 1],
      [10, 31, 153, 13, 18, 0], [11, 38, 163, 12, 16, 1], [12, 70, 166, 12, 16, 0],
      [13, 71, 123, 13, 18, 0], [14, 43, 135, 10, 14, 0], [15, 27, 193, 11, 15, 0],
      [16, 12, 187, 10, 13, 0], [17, -11, 118, 9, 13, 0], [18, -40, 182, 11, 15, 0],
    ]) {
      const id = "tree-" + i
      parts.push(sit(id, spring, x, 64, z, 0, { width, height, pine, lights: +!pine }, seedFor(id)))
    }
    for (const [x, z] of [
      [10, 123], [-10, 137], [10, 138], [-10, 164], [10, 181], [-10, 188],
      [-42, 143], [-27, 159], [27, 159], [42, 142], [-57, 151], [44, 170], [42, 191],
      [-75, 173], [-40, 173], [58, 145], [57, 157], [42, 118], [69, 192], [-72, 119],
    ]) parts.push(detail("post-" + x + "-" + z, "wayside", x, z))
    for (const [x, z, turn] of [
      [-11, 128, 90], [11, 128, 90], [-26, 147, 0], [29, 148, 0], [32, 190, 0], [-32, 158, 0],
      [11, 158, 90], [44, 180, 90], [-71, 154, 0], [-57, 185, 0], [-42, 131, 90],
    ]) parts.push(detail("bed-" + x + "-" + z, "gardenPot", x, z, turn, 3))
    for (const [x, z] of [[-54, 165], [-64, 163], [-60, 181], [-51, 179], [46, 149], [61, 149], [70, 155]]) {
      parts.push(detail("bloom-" + x + "-" + z, "waterlily", x, z))
    }
    return parts
  },
  cameras: [
    { id: "street", name: "大街", eye: [0.5, 66.65, 193.5], target: [0.5, 82, 123], fov: 64, rect: [0, 0, 1, 1] },
    { id: "stalls", name: "买年货", eye: [-3, 66.65, 181], target: [7, 72, 156], fov: 67, rect: [0, 0, 1, 1] },
    { id: "sky", name: "春市", eye: [98, 181, 312], target: [0.5, 75, 158.5], fov: 38, rect: [0, 0, 1, 1] },
    { id: "map", name: "铺面分布", eye: [0.5, 280, 156.51], target: [0.5, 64, 156.5], fov: 35, ortho: 98, rect: [0, 0, 1, 1] },
    { id: "entry", name: "回望春联", eye: [0.5, 73, 117.5], target: [0.5, 86, 195.5], fov: 43, rect: [0, 0, 1, 1] },
  ],
})
