import { defineBuilding, type Node } from "astra-canvas"
import { curve, type XZ } from "../../roads.ts"
import { Region } from "../../terrain/coast.ts"
import { box } from "../../shapes.ts"
import { shoreline, groves, paths } from "../site.ts"
import beacon from "../beacon/scene.ts"

const origin: XZ = [813, 1019]
const road = [
  curve(5, [722, 1011], [742, 1005], [769, 1004], [785, 1008]),
  curve(
    4,
    [750, 1004],
    [767, 993],
    [799, 981],
    [848, 983],
    [875, 989],
    [896, 1011],
    [900, 1036],
    [886, 1057],
    [851, 1065],
    [799, 1063],
    [783, 1057],
    [774, 1031],
    [764, 1012],
    [750, 1004],
  ),
  curve(4, [735, 1007], [759, 1029], [777, 1040], [785, 1040]),
  curve(6, [813, 1053], [813, 1069]),
  curve(3, [843, 990], [850, 1029], [848, 1065]),
]
export default defineBuilding({
  name: "白帆岛",
  namespace: "retreat",
  environment: "coast",
  params: { ground: 1, density: 0.89 },
  palette: {
    soil: { name: "滨海草甸", color: "#35623d", texture: 0.34, pattern: "leaf" },
    asphalt: { name: "海堤路面", color: "#585661", texture: 0.27, pattern: "grain" },
  },
  build(ctx) {
    const nodes: Node[] = [
      ...(ctx.params.ground ? [shoreline(origin, Region.Retreat, [715, 962, 920, 1100], "soil")] : []),
      ...groves(
        ctx,
        origin,
        Region.Retreat,
        [716, 964, 917, 1095],
        road,
        (x, z) => Math.abs(x - 813) < 32 && Math.abs(z - 1019) < 43,
        ctx.params.density,
        0.067,
      ),
      ...paths(origin, road, "asphalt"),
      box("plinth", [0, 0.5, 0], [55, 1, 77], "silver"),
      box("stage", [0, 1.5, 0], [51, 1, 73], "graphite"),
      ctx.place("beacon", beacon, { transform: { translate: [0, 2, 0] } }),
      box("portal", [0, 4, 36], [10, 6, 3], "basalt"),
      box("canopy", [0, 7.5, 38], [12, 1, 6], "porcelain"),
      box("stair", [0, 1, 39], [9, 2, 4], "marble"),
    ]
    for (const side of [-1, 1]) {
      nodes.push(box("strut" + side, [side * 5, 4, 40], [1, 7, 1], "porcelain"))
      for (let j = 0; j < 6; j++)
        nodes.push(box("beacon" + side + "-" + j, [side * 26, 1.5, j * 12 - 30], [1, 1, 2], "light"))
    }
    return nodes
  },
  cameras: [
    {
      id: "main",
      name: "海上信标",
      eye: [105, 121, 186],
      target: [0, 10, 0],
      ortho: 185,
      fov: 42,
      rect: [0, 0, 1, 1],
    },
  ],
})
