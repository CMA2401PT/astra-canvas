import { defineBuilding, type Node } from "astra-canvas"
import { festival, grove, pond, stone, timber } from "../bazaar/materials.ts"
import { box, sit } from "../bazaar/joinery.ts"
import room from "./tea/scene.ts"
import gate from "./screen/scene.ts"
import arcade from "./gallery/scene.ts"
import tree from "./plum/scene.ts"
import { porcelain } from "./materials.ts"
import { shore, crossing } from "./shore.ts"
import { stone as peak, thicket, bonsai, lantern, guide } from "./planting.ts"

// 地面原点为世界 (142,64,166)。西北、西南月洞接南市，北门过曲桥入茶舍。
export default defineBuilding({
  name: "梅坞 · 一庭春色", namespace: "ram-plum-park", seed: 202712,
  environment: "ink",
  palette: { ...grove, ...pond, ...festival, ...timber, ...stone, ...porcelain },
  fills: {
    lakeside: { name: "折岸", preview: "pool", apply: shore },
    zigzag: { name: "曲桥", preview: "slab", apply: crossing },
    rockwork: { name: "洞石", preview: "flint", apply: peak },
    pathlight: { name: "石灯", preview: "light", apply: lantern },
  },
  build() {
    const parts: Node[] = [
      box("park", "lakeside", [-39, -1, -21], [39, 1, 21]),
      box("bridge", "zigzag", [5, 0, -13], [19, 3, 1]),

      sit("north", gate, 3, 0, -18, 0, { left: 38, right: 32 }),
      sit("west-a", gate, -35, 0, -11, 90, { left: 10, right: 10 }),
      sit("west-b", gate, -35, 0, 10, 90, { left: 10, right: 10 }),
      sit("east", gate, 35, 0, -9, 90, { left: 9, right: 9, gate: 0 }),
      sit("south", gate, -14, 0, 19, 0, { left: 21, right: 20, gate: 0 }),
      sit("north-walk", arcade, -20, 0, -11),
      sit("south-walk", arcade, -13, 0, 14, 0, { count: 3, back: 1 }),

      // 两色梅相望。太湖石与小松居水中，留出正北眺望主城的一廊天光。
      sit("red", tree, -24, 0, -1),
      sit("white", tree, 26, 0, -9, 180, { scale: 64, pale: 1 }),
      { ...box("islet", "rockwork", [-4, 0, -2], [4, 8, 2]), transform: { translate: [-6, 0, -1] } },
      ...bonsai(),
      thicket("bamboo-a", -24, 5, 13),
      thicket("bamboo-b", -6, -15, 13, 90, true),
      thicket("bamboo-c", 28, -5, 11, -90, true),
      thicket("bamboo-d", 5, 9, 10, 0, true),
      guide("lamp-a", -33, 1),
      guide("lamp-b", -17, 9),
      guide("lamp-c", -1, -7),
      guide("lamp-d", 23, -12),
      guide("lamp-e", 36, 11),
      guide("lamp-f", 8, 18),
      sit("tea", room, 22, 0, 10),
    ]
    return parts
  },
  cameras: [
    { id: "park", name: "梅坞全景", eye: [-62, 65, -85], target: [0.5, 6, 0.5], fov: 35, rect: [0, 0, 1, 1] },
    { id: "courtyard", name: "松石入画", eye: [13, 5, -12], target: [-11, 7, 1], fov: 61, rect: [0, 0, 1, 1] },
    { id: "shore", name: "曲桥白梅", eye: [-5.5, 11.5, -8.5], target: [18, 9.5, 3.5], fov: 63, rect: [0, 0, 1, 1] },
    { id: "plum", name: "廊下看梅", eye: [-6.5, 5.5, 9.5], target: [-23.5, 10.5, -1.5], fov: 66, rect: [0, 0, 1, 1] },
    { id: "moon", name: "月洞回廊", eye: [-39, 3, -11], target: [-14, 4, -11], fov: 75, rect: [0, 0, 1, 1] },
    { id: "porch", name: "寻茶", eye: [0.5, 4.75, -11.5], target: [20, 8.5, 6.5], fov: 58, rect: [0, 0, 1, 1] },
    { id: "seat", name: "茶席望北", eye: [16.5, 2.62, 8.5], target: [5, 10, -14], fov: 68, rect: [0, 0, 1, 1] },
    { id: "plan", name: "园路", eye: [0.5, 100, 0.5], target: [0.5, 0, 0.49], fov: 29, ortho: 53, rect: [0, 0, 1, 1] },
  ],
})
