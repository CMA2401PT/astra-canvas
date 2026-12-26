import { defineBuilding, type Part, type Point, type Group } from "astra-canvas"
import { paints } from "./paints.ts"
// 每扇翼包含一条可拖控点的主骨、一对收分侧筋、内灯槽和下半段花藤。
function wing(i: number, wingHeight: number, wingTurn: number): Group {
  const id = "wing" + i
  // 固定脚点和冠梁的厚度，只伸缩中间的支撑段。攀花沿翼身一起升降。
  const rise = (y: number) => 6 + (y - 6) * ((wingHeight - 6) / (135 - 6))
  const spine: Point[] = [
    [0, 6, 35.5],
    [0, rise(12), 33],
    [0, rise(26), 26],
    [0, rise(38), 22],
    [0, rise(55), 20],
    [0, rise(87), 16.5],
    [0, wingHeight - 19, 14],
    [0, wingHeight - 7, 13.8],
    [0, wingHeight - 3, 11.5],
  ]
  const children: Part[] = [
    { id: id + "-spine", name: "瓷骨", kind: "line", points: spine, radius: 3.6, fill: "enamel" },
    {
      id: id + "-groove",
      name: "内侧灯槽",
      kind: "line",
      points: spine.slice(2).map(([x, y, z]) => [x, y, z - 3.3]),
      radius: 1.25,
      fill: "light",
    },
    {
      id: id + "-back",
      name: "背脊",
      kind: "line",
      points: spine.slice(0, -1).map(([x, y, z]) => [x, y, z + 3.25]),
      radius: 1.1,
      fill: "silver",
    },
    { id: id + "-spring", name: "落脚", kind: "box", center: [0, 7, 36], size: [10, 6, 7], fill: "masonry" },
    {
      id: id + "-cap",
      name: "天窗",
      kind: "cylinder",
      center: [0, wingHeight - 3, 12],
      radius: 5,
      topRadius: 3.5,
      height: 7,
      fill: "marble",
    },
    {
      id: id + "-lamp",
      name: "冠灯",
      kind: "ellipsoid",
      center: [0, wingHeight, 12],
      radii: [2.8, 1.6, 2.8],
      fill: "gold",
    },
    {
      id: id + "-truss",
      name: "冠梁",
      kind: "line",
      points: [
        [0, wingHeight - 7, 14],
        [0, wingHeight - 4, 8],
        [0, wingHeight - 4, 1],
      ],
      radius: 2.3,
      fill: "slate",
    },
  ]
  for (const side of [-1, 1]) {
    children.push({
      id: id + "-rib" + side,
      name: "翼缘",
      kind: "line",
      radius: 1.45,
      fill: "marble",
      points: spine.map(([, y, z], j) => [side * (j < 4 ? 3.7 : 2.8), y, z - 0.8]),
    })
  }
  const vine: Point[] = []
  for (let j = 0; j < 21; j++) {
    const angle = 0.65 * j + i
    vine.push([Math.sin(angle) * 4.5, rise(29 + j * 2.15), 24 - j * 0.32 + Math.cos(angle) * 4.5])
  }
  children.push({ id: id + "-vine", name: "攀花", kind: "line", radius: 2.1, points: vine, fill: "garland" })
  return { id, name: "白瓷翼 " + (i + 1), kind: "group", transform: { rotate: wingTurn + 60 + i * 120 }, children }
}

export default defineBuilding({
  fills: { enamel: paints.enamel, garland: paints.garland },
  name: "三翼与天顶",
  params: { wingHeight: 135, wingTurn: 14 },
  build({ params: { wingHeight, wingTurn } }) {
    return [
      ...[0, 1, 2].map((i) => wing(i, wingHeight, wingTurn)),
      {
        id: "crown",
        name: "天顶",
        kind: "cylinder",
        center: [0, wingHeight - 4, 0],
        radius: 7,
        topRadius: 5,
        height: 6,
        fill: "porcelain",
      },
      {
        id: "oculus",
        name: "天眼",
        kind: "ring",
        center: [0, wingHeight - 7, 0],
        radius: 6,
        tube: 1.2,
        fill: "gold",
      },
      { id: "capstone", name: "星冠", kind: "point", center: [0, wingHeight, 0], radius: 2.8, fill: "light" },
    ]
  },
})
