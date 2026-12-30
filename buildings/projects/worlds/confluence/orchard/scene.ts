import thicket from "./thicket/scene.ts"
import { defineBuilding } from "astra-canvas"
import hills from "./terraces/scene.ts"
import mill from "./mill/scene.ts"
import town from "./bank/scene.ts"
import { sites } from "./plan.ts"

export default defineBuilding({
  name: "风替我翻页 · 西岸",
  namespace: "confluence-orchard",
  seed: 317,
  environment: "coast",
  params: { angle: -32, cloth: 0, water: 6, bloom: 1, sea: 0 },
  palette: {
    tide: { name: "西湾", color: "#249caa", pattern: "water" },
  },
  build({ place, params, seedFor }) {
    const [x, y, z] = sites.mill
    return [
      // 独立打开西岸时可补海面。总图由洄游湾统一取水深、岸线和水色。
      ...(params.sea
        ? [
            {
              id: "tide",
              kind: "box" as const,
              fill: "tide",
              center: [-33, -0.5, -15] as const,
              size: [318, 1, 478] as const,
            },
          ]
        : []),
      // 先栽根系，再沿地表覆土。石块和旁枝不会取代麦田的湿耕地或渗水槽。
      place("garden", thicket, { params: { bloom: params.bloom }, seed: seedFor("garden") }),
      place("terraces", hills),
      place("bank", town, { seed: seedFor("bank") }),
      place("mill", mill, {
        params: { angle: params.angle, cloth: params.cloth, water: params.water },
        transform: { translate: [x, y - 1, z] },
      }),
    ]
  },
  cameras: [
    {
      id: "wind",
      name: "远来风",
      eye: [122, 111, 311],
      target: [-29, 44, -21],
      fov: 40,
      rect: [0, 0, 0.74, 0.65],
      avoidPanels: true,
    },
    {
      id: "wheat",
      name: "金色的海",
      eye: [99, 68, 224],
      target: [-13, 40, 30],
      fov: 39,
      rect: [0, 0.65, 0.34, 0.35],
    },
    {
      id: "bread",
      name: "第一炉面包",
      eye: [-94, 46, 262],
      target: [7, 46, 62],
      fov: 37,
      rect: [0.34, 0.65, 0.33, 0.35],
    },
    {
      id: "village",
      name: "走过廊桥",
      eye: [28, 27, 75],
      target: [0, 39, -60],
      fov: 45,
      rect: [0.67, 0.65, 0.33, 0.35],
    },
    {
      id: "top",
      name: "田垄",
      eye: [-33, 650, -14.99],
      target: [-33, 0, -15],
      ortho: 490,
      fitAspect: 0.66,
      fov: 44,
      rect: [0.74, 0, 0.26, 0.65],
    },
  ],
})
