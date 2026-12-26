import { defineBuilding, terrainHeight, type Node } from "astra-canvas"
import tree from "../cherry-tree/scene.ts"

export default defineBuilding({
  name: "山林",
  parcel: { min: 12, max: 360 },
  seed: 409,
  params: { width: 36, depth: 72, density: 1, relief: 0, height: 0, ridgeWidth: 40 },
  build({ params: { width, depth, density, relief, height, ridgeWidth }, place, random, seedFor }) {
    const cols = Math.max(1, Math.floor(width / 10)),
      rows = Math.max(1, Math.floor(depth / 12))
    const trees: Node[] = []
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++) {
        const key = 13 * i + 17 * j,
          id = "oak-" + i + "-" + j
        if (random(id) >= density) continue
        const x = Math.floor(((i + 0.5 + Math.sin(key) * 0.16) * width) / cols) + 0.5
        const z = Math.floor(((j + 0.5 + Math.cos(key) * 0.18) * depth) / rows) + 0.5
        const y = height === 0 ? 0 : terrainHeight(x / ridgeWidth, z / depth, height, relief)
        trees.push(
          place(id, tree, {
            name: "山樱 " + (i + 1) + " · " + (j + 1),
            seed: seedFor(id),
            params: { height: 10 + (key % 9), width: 7 + 2 * (key % 3), blossom: key % 7 === 1 ? 0.77 : 0.04 },
            transform: { translate: [x - width / 2, y, z - depth / 2] },
          }),
        )
      }
    return trees
  },
})
