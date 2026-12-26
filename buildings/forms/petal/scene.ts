import { defineBuilding, patch, type Node } from "astra-canvas"

export default defineBuilding({
  name: "卷边莲瓣",
  params: { rise: 9 },
  build({ params: { rise } }) {
    // 两边的金线和中央的花脉直接使用曲面上采样得到的点，卷起花瓣时仍贴合。
    const petal = patch(
      [
        [
          [-4, 8, 10],
          [-2, 9, 10],
          [0, 10, 10],
          [2, 9, 10],
          [4, 8, 10],
        ],
        [
          [-9, 1, 16],
          [-4, 5, 16],
          [0, 11, 16],
          [4, 5, 16],
          [9, 1, 16],
        ],
        [
          [-16, 0, 26],
          [-9, -4, 26],
          [0, 10, 26],
          [9, -4, 26],
          [16, 0, 26],
        ],
        [
          [-9, 2, 33],
          [-4, -1, 33],
          [0, 7, 33],
          [4, -1, 33],
          [9, 2, 33],
        ],
        [
          [0, rise, 37],
          [0, rise, 37],
          [0, rise, 37],
          [0, rise, 37],
          [0, rise, 37],
        ],
      ],
      { steps: [8, 12] },
    )
    const parts: Node[] = [{ id: "silk", fill: "porcelain", ...petal }]
    for (const u of [0, 4, 8]) {
      parts.push({
        id: "vein" + u,
        kind: "line",
        points: petal.points.slice(u * 13, (u + 1) * 13),
        radius: u === 4 ? 0.7 : 0.3,
        sampling: "touch",
        fill: u === 4 ? "patina" : "gold",
      })
    }
    return parts
  },
})
