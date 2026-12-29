import {
  defineBuilding, junction, lake, mountain, plain, river, road, terrain, type Node, type Point,
} from "astra-canvas"

export default defineBuilding({
  name: "松湾立交",
  selection: "ramp",
  params: { peak: 19, waterways: 1, lakeDepth: 5, rise: 11 },
  cameras: [
    {
      id: "bay",
      name: "松湾鸟瞰",
      eye: [55, 154, 173],
      target: [0, 1, 0],
      ortho: 110,
      fitAspect: 1.36,
      avoidPanels: true,
      fov: 38,
      rect: [0, 0, 1, 1],
    },
  ],
  build({ params: { peak, waterways, lakeDepth, rise } }) {
    // 平原连成一整片。河道从山里穿出，经过湖心，最后在地块的南侧露出剖面。
    const land = terrain("land", [
      plain([[-60, -32], [-48, -44], [44, -44], [60, -28], [60, 32], [48, 44], [-48, 44], [-60, 32]]),
      mountain([[-60, -32], [-48, -44], [-5, -44], [5, -32], [-14, -20], [-28, -14], [-52, -12]], { height: peak }),
      mountain([[41, 21], [56, 13], [60, 32], [48, 44], [33, 44]], { height: 9 }),
    ], { base: -7 })
    if (waterways) land.features.push(
      river([[-22, -48], [-20, -32], [-7, -26], [8, -29], [30, -20], [26, 9], [33, 26], [24, 48]], { width: 9 }),
      lake([
        [4, -26], [8, -35], [23, -39], [38, -32], [47, -33], [53, -23],
        [44, -14], [39, -4], [27, -4], [22, -11], [12, -12],
      ], { depth: lakeDepth }),
    )

    // 四条路只画中心线。北口的匝道升起后，依次跨过东路和南路。
    const cross = junction("cross", [-20, 1, 8], { width: 8 })
    const ramp: Point[] = [
      [-17, 4, -7], [-6, 8, -11], [6, rise, -5], [4, rise, 21],
      [-8, rise, 28], [-28, rise, 28], [-44, 6, 25],
    ]
    const bridge: Point[] = [[17, 4, 8], [35, 4, 8]]
    const parts: Node[] = [
      land,
      cross,
      road("west", [cross.west, [-40, 6], [-54, 2], [-60, 2]]),
      road("south", [cross.south, [-20, 44]]),
      road("east", [cross.east, [6, 1, 8], ...bridge, [52, 1, 5], [60, 1, 5]], { thickness: 2 }),
      road("ramp", [cross.north, ...ramp, [-60, 1, 25]], { thickness: 2 }),
    ]

    // 复用高架控制点放置桥墩，两处跨线位置留空。
    for (const [x, y, z] of [...ramp, ...bridge]) {
      const height = y - 1
      if (height <= 0) continue
      parts.push({
        id: `pier-${x}-${z}`, kind: "cylinder", fill: "marble",
        center: [x, height / 2, z], radius: 1.5, topRadius: 2, height,
      })
    }
    for (const [x, z, height] of [
      [-53, -6, 7], [-47, -7, 10], [-41, -4, 6], [-32, -9, 8], [-36, 38, 7], [-30, 36, 5],
      [-9, 37, 6], [1, 35, 9], [6, 38, 6], [17, 24, 8], [21, 20, 5], [47, -6, 8], [54, -9, 10],
    ]) {
      parts.push({
        id: `pine-${x}-${z}`, kind: "cylinder", fill: height > 7 ? "spruce" : "fern",
        center: [x, height / 2, z], radius: 3, topRadius: 0.4, height,
      })
    }
    return parts
  },
})
