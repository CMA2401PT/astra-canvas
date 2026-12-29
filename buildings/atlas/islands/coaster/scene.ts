import { defineBuilding, type Node, type Point } from "astra-canvas"
import { box } from "../../shapes.ts"
import mill from "../barrel/scene.ts"

const towers = [
  [-45, -32, 6, 9],
  [-37, -21, 9, 15],
  [-15, -22, 11, 19],
  [7, -10, 13, 23],
  [19, -36, 8, 12],
  [34, -24, 6, 9],
  [34, 7, 7, 16],
  [21, 34, 10, 14],
  [0, 39, 7, 10],
  [-20, 20, 11, 22],
  [-40, 20, 6, 8],
]

// 在磨坊之间折返的高架轨道。两轨和轨枕沿中心线共用一组控制点。
const track: Point[] = [
  [-49, 7, -43],
  [-28, 13, -43],
  [0, 18, -46],
  [21, 16, -49],
  [42, 11, -29],
  [45, 9, 0],
  [35, 21, 20],
  [16, 26, 21],
  [4, 15, 12],
  [-6, 10, 5],
  [-22, 8, -3],
  [-43, 6, 0],
  [-46, 10, 24],
  [-30, 13, 39],
  [-8, 14, 48],
  [18, 12, 45],
  [31, 16, 35],
  [33, 22, 11],
  [20, 27, -6],
  [5, 25, -29],
  [-19, 26, -36],
  [-34, 23, -17],
  [-47, 19, -11],
  [-55, 14, -27],
  [-49, 7, -43],
]

export default defineBuilding({
  name: "铜谷飞车",
  namespace: "canyon",
  params: { rise: 1 },
  palette: {
    steel: { name: "锈钢", color: "#60311e", texture: 0.2, pattern: "metal" },
    brass: { name: "琥珀铜", color: "#b9783e", texture: 0.18, pattern: "metal" },
  },
  build({ place, params: { rise } }) {
    const nodes: Node[] = towers.map(([x, z, radius, h], i) =>
      place("mill" + i, mill, {
        params: { height: Math.round(h * rise), radius },
        transform: { translate: [x, 0, z] },
      }),
    )
    const n = track.length - 1
    function at(i: number, side: number): Point {
      const [x, y, z] = track[i],
        [a, , b] = track[(i + n - 1) % n],
        [c, , d] = track[(i + 1) % n]
      const k = side / Math.hypot(d - b, c - a)
      return [x + (b - d) * k, y * rise, z + (c - a) * k]
    }
    for (const side of [-1, 1]) {
      nodes.push({
        id: "rail" + side,
        kind: "line",
        smooth: true,
        radius: 0.27,
        sampling: "touch",
        points: track.map((_, i) => at(i, side)),
        fill: "steel",
      })
    }
    for (let i = 0; i < n; i++) {
      const [x, y, z] = at(i, 0)
      nodes.push(
        {
          id: "strut" + i,
          kind: "line",
          points: [
            [x, 0, z],
            [x, y, z],
          ],
          radius: 0.28,
          sampling: "touch",
          fill: "steel",
        },
        { id: "cross" + i, kind: "line", points: [at(i, -1.5), at(i, 1.5)], fill: "brass" },
      )
    }
    nodes.push(
      box("station", [-41, 4, -43], [15, 8, 8], "bronze"),
      box("roof", [-41, 8, -43], [17, 1, 10], "clay"),
    )
    return nodes
  },
})
