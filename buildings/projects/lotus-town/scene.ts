import { defineBuilding, lake, mountain, plain, river, road, terrain, type Node, type Point } from "astra-canvas"
import bridge from "@/shared/parts/chinese/paradise-bridge"
import house from "@/shared/architecture/chinese/paradise/house"
import kiosk from "@/shared/architecture/chinese/paradise/kiosk"
import lamp from "@/shared/props/lighting/paradise-lamp"
import lotus from "@/shared/nature/water/paradise-lotus"
import pavilion from "@/shared/architecture/chinese/paradise/pavilion"
import shop from "@/shared/architecture/chinese/paradise/shop"
import shrine from "@/shared/architecture/chinese/paradise/shrine"
import tower from "@/shared/architecture/chinese/paradise/tower"
import tree from "@/shared/nature/trees/paradise-tree"
import cherry from "@/shared/nature/trees/cherry-tree"

// 北岸三阁，南岸市集。所有房屋都以首层底面落地，只有桥和树池下沉。
export default defineBuilding({
  name: "荷津 · 新天堂素材重组",
  environment: "ink",
  params: { stalls: 2, blossoms: 1, hill: 16 },
  catalog: { bridge, house, kiosk, lamp, lotus, pavilion, shop, shrine, tower, tree, cherry },
  cameras: [
    {
      id: "town",
      name: "荷津全景",
      eye: [92, 201, 289],
      target: [0, 29, 0],
      ortho: 207,
      fitAspect: 1.32,
      fov: 38,
      avoidPanels: true,
      rect: [0, 0, 1, 1],
    },
  ],
  fills: {
    paving: {
      name: "灰砖镶边",
      preview: "slate",
      apply({ road, random }) {
        return Math.abs(road!.offset) > 3 ? "slate" : random() < 0.72 ? "marble" : "silver"
      },
    },
    terrace: {
      name: "台基石带",
      preview: "slate",
      apply({ local: [, y], random }) {
        if (y > 2) return random() < 0.85 ? "marble" : "silver"
        return y > 1 ? "slate" : "rock"
      },
    },
  },
  build({ place, params, seedFor }) {
    const garden = terrain(
      "garden",
      [
        plain([
          [-95, -87],
          [-81, -103],
          [77, -103],
          [97, -84],
          [97, 78],
          [75, 96],
          [-80, 96],
          [-95, 82],
        ]),
        mountain(
          [
            [-95, -87],
            [-81, -103],
            [52, -103],
            [24, -90],
            [-67, -87],
            [-95, -47],
          ],
          { height: Math.max(1, params.hill) },
        ),
        mountain(
          [
            [61, -103],
            [77, -103],
            [97, -84],
            [97, -40],
            [85, -66],
            [82, -89],
          ],
          { height: 13 },
        ),
        river(
          [
            [-102, 2],
            [-70, -1],
            [-40, 2],
            [0, 0],
            [28, 0],
            [60, 3],
            [103, -6],
          ],
          { width: 36, y: -1, depth: 4 },
        ),
        lake(
          [
            [-95, -17],
            [-68, -25],
            [-45, -20],
            [-25, 0],
            [-55, 20],
            [-80, 28],
            [-95, 24],
          ],
          { y: -1, depth: 4 },
        ),
      ],
      { base: -6 },
    )
    const parts: Node[] = [garden]
    function path(id: string, points: Point[], width = 8) {
      parts.push(road(id, points, { width, fill: "paving" }))
    }
    function stone(id: string, center: Point, size: Point, fill = "slate") {
      parts.push({ id, kind: "box", center, size, fill })
    }

    // 两段石路抵达桥板最外一级。中央水面低于岸边一格。
    path("approach", [
      [0, 0, 96],
      [0, 0, 20],
    ])
    path("quay", [
      [-89, 0, 36],
      [-50, 0, 29],
      [0, 0, 29],
      [55, 0, 30],
      [92, 0, 26],
    ])
    path("bank", [
      [-87, 0, -31],
      [-53, 0, -31],
      [0, 0, -28],
      [60, 0, -29],
      [93, 0, -25],
    ])
    path("court", [
      [0, 0, -20],
      [0, 0, -38],
    ])
    parts.push(place("crossing", bridge, { transform: { translate: [0, -2, 1], rotate: 90 } }))
    for (const [i, x, z, rotate] of [
      [0, -42, 0, 90],
      [1, -73, 10, 0],
      [2, 55, 2, 180],
      [3, 83, -5, 270],
    ]) {
      parts.push(place("bloom-" + i, lotus, { transform: { translate: [x, -1, z], rotate } }))
    }

    // 三层石台，楼前有十六格宽的渐升石阶。
    stone("terrace", [0, 1.5, -63], [52, 3, 52], "terrace")
    for (let i = 0; i < 3; i++) stone("step-" + i, [0, 0.5 + i, -34 - i], [16, 1, 2], "marble")
    parts.push(place("hall", tower, { transform: { translate: [0, 3, -63] } }))

    for (const sign of [-1, 1]) {
      const side = sign < 0 ? "west" : "east"
      const facing = sign < 0 ? 0 : 180
      path(
        side + "-alley",
        [
          [sign * 50, 0, 30],
          [sign * 50, 0, 53],
          [sign * 48, 0, 73],
          [sign * 41, 0, 93],
        ],
        6,
      )
      path(
        side + "-turn",
        [
          [0, 0, 62],
          [sign * 30, 0, 62],
          [sign * 51, 0, 62],
          [sign * 75, 0, 58],
        ],
        6,
      )
      path(
        side + "-walk",
        [
          [sign * 57, 0, -29],
          [sign * 57, 0, -44],
        ],
        6,
      )
      parts.push(
        place(side + "-pavilion", pavilion, { transform: { translate: [sign * 57, 0, -62] } }),
        place(side + "-house", house, { transform: { translate: [sign * 28, 0, 79], rotate: facing } }),
        place(side + "-kiosk", kiosk, { transform: { translate: [sign * 66, 0, 77], rotate: 180 } }),
        place(side + "-shrine", shrine, { transform: { translate: [sign * 66, 0, 46] } }),
      )
      for (let i = 0; i < Math.min(2, Math.round(params.stalls)); i++) {
        const x = i ? 34 : 15
        parts.push(
          place(side + "-shop-" + i, shop, { transform: { translate: [x * sign, 0, 46], rotate: sign * 90 } }),
        )
      }
      for (const [i, x, z] of [
        [0, 8, -24],
        [1, 8, 23],
        [2, 7, 57],
        [3, 7, 87],
        [4, 31, -34],
        [5, 32, 24],
        [6, 53, 36],
        [7, 53, 54],
      ]) {
        parts.push(place(side + "-lamp-" + i, lamp, { transform: { translate: [sign * x, 0, z] } }))
      }
      for (const [i, x, z] of [
        [0, 29, -59],
        [1, 30, -82],
        [2, 40, 81],
        [3, 85, 56],
        [4, 14, 73],
      ]) {
        parts.push(place(side + "-tree-" + i, tree, { transform: { translate: [sign * x, -1, z] } }))
      }
      if (params.blossoms) {
        for (const [i, x, z, h] of [
          [0, 19, -30, 15],
          [1, 43, -28, 17],
          [2, 80, -26, 19],
          [3, 83, -47, 25],
          [4, 16, 24, 12],
          [5, 42, 24, 16],
          [6, 79, 36, 23],
          [7, 85, 70, 19],
          [8, 12, 90, 17],
        ]) {
          const id = side + "-sakura-" + i
          parts.push(
            place(id, cherry, {
              transform: { translate: [sign * x, 0, z] },
              params: { width: h - 3, height: h, blossom: 1 },
              seed: seedFor(id),
            }),
          )
        }
      }
    }
    return parts
  },
})
