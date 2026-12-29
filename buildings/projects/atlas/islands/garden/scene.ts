import { defineBuilding, junction, road, type Node, type Point } from "astra-canvas"
import balloon from "@/shared/props/decor/glade-balloon"
import blossom from "@/shared/props/lighting/glade-glassblossom"
import { curve, type XZ } from "../../roads.ts"
import { Region } from "../../terrain/coast.ts"
import { groves, loop, offset, paths } from "../site.ts"
import { lagoon } from "../../terrain/lagoon.ts"
import { box } from "../../shapes.ts"
import maze from "../maze/scene.ts"
import wheel from "../wheel/scene.ts"
import fountain from "../waterworks/scene.ts"
import tent from "../tent/scene.ts"
import palace from "../palace/scene.ts"
import coaster from "../coaster/scene.ts"

const origin: XZ = [1069, 709]
const roads = [
  // 石桥入口、北岸花径和迷宫的两个开口。
  curve(4, [1000, 640], [1014, 640], [1033, 632], [1059, 627], [1087, 622], [1096, 628]),
  curve(3, [1143, 661], [1142, 670], [1125, 678], [1107, 679], [1090, 685]),
  curve(4, [1059, 627], [1061, 649], [1067, 671], [1068, 685]),
  curve(3, [1011, 640], [1026, 644], [1041, 640], [1053, 650], [1063, 646], [1083, 652], [1093.5, 645.5]),
  curve(
    3,
    [1000, 640],
    [1013, 653],
    [1005, 673],
    [983, 690],
    [974, 708],
    [980, 735],
    [965, 757],
    [968, 779],
    [983, 795],
  ),
  curve(3, [1013, 653], [1028, 674], [1015, 689], [1027, 698], [1045, 698]),
  curve(3, [984, 690], [1004, 692], [1026, 693], [1046, 708]),
  loop(1069, 709, 26, 4),
  curve(4, [1048, 722], [1031, 723], [1018, 733], [1026, 745], [1028, 766], [1016, 778], [999, 790]),
  // 湖心步桥沿南岸连接飞车与城堡。
  curve(
    4,
    [1004, 694],
    [998, 715],
    [1018, 736],
    [1041, 747],
    [1073, 741],
    [1090, 752],
    [1111, 761],
    [1104, 782],
    [1112, 818],
  ),
  curve(3, [1094, 710], [1109, 710], [1111, 731], [1105, 751], [1107, 773], [1119, 789]),
  curve(4, [1084, 687], [1103, 677], [1113, 693], [1113, 710]),
  curve(
    4,
    [1108, 680],
    [1133, 677],
    [1153, 681],
    [1175, 687],
    [1175, 706],
    [1163, 730],
    [1145, 748],
    [1112, 761],
  ),
  curve(3, [1124, 680], [1131, 697], [1144, 697], [1155, 691], [1168, 688]),
  curve(
    4,
    [1150, 745],
    [1175, 752],
    [1195, 766],
    [1206, 788],
    [1201, 813],
    [1187, 834],
    [1157, 849],
    [1127, 846],
    [1100, 828],
    [1097, 805],
    [1100, 780],
    [1112, 761],
  ),
  curve(
    3,
    [1161, 734],
    [1199, 749],
    [1216, 775],
    [1215, 807],
    [1204, 828],
    [1182, 848],
    [1160, 854],
    [1132, 853],
    [1109, 838],
  ),
  loop(1155, 799, 42, 5),
  curve(4, [1155, 824], [1155, 848], [1136, 845]),
  curve(3, [1113, 805], [1095, 806], [1072, 807], [1054, 819], [1030, 824], [1017, 845], [999, 855]),
]
const tents = [
  [1010, 652, 4, 2],
  [1036, 664, 4, 2],
  [1046, 656, 5, 0],
  [1060, 627, 5, 0],
  [1093, 674, 9, 3],
  [1110, 672, 5, 2],
  [1145, 697, 8, 1],
  [1174, 686, 11, 0],
  [1018, 733, 7, 1],
  [1049, 756, 7, 2],
]
const flights = [
  [1033, 650, 6, 17, 1, 0],
  [1161, 672, 5, 22, 0, 2],
  [1188, 743, 6, 16, 0, 1],
]
function reserved(x: number, z: number) {
  if (flights.some(([a, b]) => Math.hypot(a - x, b - z) < 8)) return true
  if (x >= 1090 && x <= 1150 && z >= 625 && z <= 666) return true
  if (Math.abs(x - 1003) < 25 && Math.abs(z - 692) < 8) return true
  if (Math.hypot(x - 1069, z - 709) < 30 || Math.hypot(x - 1155, z - 799) < 46) return true
  if (Math.hypot(x - 1026, z - 819) < 48) return true
  return tents.some(([a, b, r]) => Math.hypot(x - a, z - b) < r + 3)
}

// 跨湖的十字节点。保留主径的 ID，另外两条短栈道分别通往喷泉和湖心亭。
function boardwalk() {
  const p = (x: number, z: number, y = 1): Point => offset(origin, x, z, y)
  const cross = junction("landing", p(1041.5, 747.5), { width: 5, fill: "cedar", thickness: 2 })
  const deck = { fill: "trestle", thickness: 7 }
  const promenade = paths(origin, roads, "sand")
  for (const i of [8, 10, 18]) Object.assign(promenade[i], deck)
  promenade[9] = road("path9", [p(1004, 694), p(998, 715), p(1018, 736), cross.west], deck)
  const parts: Node[] = [
    ...promenade,
    cross,
    road(
      "lake-east",
      [cross.east, p(1073, 741, 3), p(1090, 752), p(1111, 761), p(1104, 782), p(1112, 818)],
      deck,
    ),
    road("lake-north", [cross.north, p(1046, 736), p(1056, 730)], deck),
    road("lake-south", [cross.south, p(1044, 755), p(1049, 756)], deck),
  ]
  for (const i of [8, 9]) {
    const [x, z, r] = tents[i]
    parts.push(box("float-" + i, p(x, z, -0.5), [2 * r + 1, 1, 2 * r + 1], "cedar"))
    for (const a of [-1, 1])
      for (const b of [-1, 1])
        parts.push(
          box(
            "pile-" + i + "-" + a + "-" + b,
            p(x + a * (r - 1), z + b * (r - 1), -3.5),
            [1.5, 5, 1.5],
            "pile",
          ),
        )
  }
  // 南侧花灯从岸外探入水面，筒形桥墩直落湖床。
  parts.push({
    id: "lily-pier",
    kind: "cylinder",
    center: p(1062.5, 736.5, -3),
    radius: 2,
    height: 6,
    fill: "pile",
  })
  return parts
}

export default defineBuilding({
  name: "幻彩乐园",
  namespace: "wonderland",
  environment: "coast",
  seed: 702,
  params: { ground: 1, density: 0.94, blossom: 0.38, jet: 12, castle: 34 },
  palette: {
    soil: { name: "滨海草甸", color: "#738648", texture: 0.34, pattern: "leaf" },
    sand: { name: "浅砂石步道", color: "#e7d0aa", texture: 0.19, pattern: "tile" },
    reef: { name: "湖床岩", color: "#82745f", pattern: "grain" },
    aqua: { name: "潟湖", color: "#0f9fc1", pattern: "water" },
    glaze: { name: "浅水", color: "#39deea", pattern: "water" },
    cedar: { name: "杉木横梁", color: "#a45f4c", pattern: "plank" },
    pile: { name: "防腐桩", color: "#543847", pattern: "plank" },
    rim: { name: "象牙白压边", color: "#ffe3c3", pattern: "tile" },
  },
  fills: {
    island: {
      name: "草地与潟湖",
      preview: "soil",
      apply({ local: [, y], terrain: c }) {
        if (!c) return
        if (c.water !== undefined && y > c.ground) return c.water - c.ground < 2 ? "glaze" : "aqua"
        return y > c.ground - 1 ? (c.water === undefined ? "soil" : "sand") : "reef"
      },
    },
    trestle: {
      name: "带桩木栈道",
      preview: "cedar",
      apply({ road, part, along }) {
        if (!road || part.kind !== "road") return
        const margin = part.width / 2 - Math.abs(road.offset)
        const post = along % 9 < 1.5
        if (road.depth <= 1) return margin < 1 ? "rim" : post ? "cedar" : "sand"
        if (road.depth <= 2 && (margin < 1 || post)) return "cedar"
        if (post && margin < 1.35) return "pile"
      },
    },
  },
  catalog: { tent, maze, wheel, coaster, palace, fountain, balloon, blossom },
  build(ctx) {
    const { params, place, seedFor } = ctx
    const at = (x: number, z: number) => ({ translate: offset(origin, x, z) })
    const nodes: Node[] = [
      ...(params.ground ? [lagoon("shore", origin, 0, "island")] : []),
      ...groves(
        ctx,
        origin,
        Region.Gardens,
        [952, 605, 1234, 875],
        roads,
        reserved,
        params.density,
        params.blossom,
      ),
      ...boardwalk(),
      place("maze", maze, {
        seed: seedFor("maze"),
        params: { third: 1, loops: 3 },
        transform: at(1093, 629),
      }),
      place("wheel", wheel, { params: { cabins: 20 }, transform: at(1003, 692) }),
      place("fountain", fountain, { params: { rise: params.jet } }),
      place("palace", palace, { params: { height: params.castle }, transform: at(1155, 799) }),
      place("coaster", coaster, { transform: at(1030, 820) }),
    ]
    for (const [i, [x, z, radius, tether, bunch, tone]] of flights.entries())
      nodes.push(
        place("flight-" + i, balloon, {
          transform: at(x, z),
          params: { radius, tether, bunch, tone, drift: -4 },
        }),
      )
    for (const [i, [x, z]] of [
      [1048, 728],
      [1062, 736],
      [1097, 706],
    ].entries())
      nodes.push(
        {
          id: "lily-base-" + i,
          kind: "cylinder",
          center: offset(origin, x + 0.5, z + 0.5, 0.5),
          radius: 3.3,
          height: 1,
          fill: "rim",
        },
        place("lily-" + i, blossom, {
          transform: { translate: offset(origin, x, z, 1) },
          params: { stem: 7, petal: 2, reach: 3, tone: i },
        }),
      )
    for (const [i, [x, z, radius, tone]] of tents.entries())
      nodes.push(place("tent" + i, tent, { params: { radius, tone }, transform: at(x, z) }))
    return nodes
  },
  cameras: [
    {
      id: "park",
      name: "游园",
      eye: [145, 204, 269],
      target: [19, 1, 40],
      ortho: 328,
      fov: 42,
      rect: [0, 0, 0.68, 1],
    },
    {
      id: "north",
      name: "北园",
      eye: [0, 260, 0.01],
      target: [0, 0, 0],
      ortho: 190,
      fov: 40,
      rect: [0.68, 0, 0.32, 0.5],
    },
    {
      id: "palace",
      name: "城堡",
      eye: [145, 47, 178],
      target: [86, 24, 90],
      fov: 44,
      rect: [0.68, 0.5, 0.32, 0.5],
    },
  ],
})
