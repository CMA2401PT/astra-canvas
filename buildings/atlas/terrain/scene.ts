import { defineBuilding, type Node } from "astra-canvas"
import { areas } from "./topography.ts"
import forest from "./forest/scene.ts"
import { palette, fills, terrain } from "./surface.ts"
export { isLand } from "./coast.ts"
export { heightAt } from "./topography.ts"

export default defineBuilding({
  name: "岬湾与群山",
  seed: 623,
  environment: "coast",
  palette,
  fills,
  params: { relief: 1, tide: 1, forest: 1, blossom: 0.038 },
  cameras: [
    {
      id: "map",
      name: "海陆总图",
      eye: [640, 1500, 580.01],
      target: [640, 0, 580],
      fov: 43,
      ortho: 1160,
      rect: [0, 0, 1, 0.7],
    },
    { id: "ridge", name: "山麓", eye: [324, 85, 217], target: [217, 32, 99], fov: 52, rect: [0, 0.7, 0.5, 0.3] },
    { id: "cove", name: "南岬", eye: [78, 45, 941], target: [181, 10, 820], fov: 47, rect: [0.5, 0.7, 0.5, 0.3] },
  ],
  build({ params: p, seedFor, place }) {
    const relief = Math.min(1.65, Math.max(0, p.relief))
    const tide = Math.min(2.2, Math.max(0.25, p.tide))
    const parts: Node[] = []
    if (p.forest > 0)
      areas.forEach(({ id, name }, i) =>
        parts.push(
          place(id, forest, {
            name,
            seed: seedFor(id),
            params: { region: i + 1, density: p.forest, relief, blossom: p.blossom },
          }),
        ),
      )
    // 陡崖边有树冠伸入岩面时，让山岩覆盖相交部分。
    parts.push({ id: "land", kind: "group", name: "沿岸水深与地形", seed: 0, children: terrain(relief, tide) })
    return parts
  },
})
