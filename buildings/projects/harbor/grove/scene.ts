import { defineBuilding, type Node } from "astra-canvas"
import tree from "@/shared/nature/trees/street-tree"
import { limit } from "@/shared/lib/harbor-style.ts"

// 林带的地块、单棵树的轮廓与树叶配色分别由三层决定。
export default defineBuilding({
  name: "混生林带",
  seed: 428,
  params: { width: 84, depth: 42, spacing: 9, blossom: 0.08 },
  build({ params: p, seedFor, place, random }) {
    const w = limit(p.width, 14, 800),
      d = limit(p.depth, 14, 160),
      step = limit(p.spacing, 6, 20)
    const cols = Math.max(1, Math.floor(w / step)),
      rows = Math.max(1, Math.floor(d / step)),
      trees: Node[] = []
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++) {
        const id = "tree-" + i + "-" + j
        const x = Math.floor(((i + 0.2 + 0.6 * random(id + "x")) * w) / cols - w / 2)
        const z = Math.floor(((j + 0.2 + 0.6 * random(id + "z")) * d) / rows - d / 2)
        const h = limit(11 + 3 * Math.sin(x * 0.1) * Math.cos(z * 0.1) + 5 * (random(id + "h") - 0.5), 7, 17)
        trees.push(
          place(id, tree, {
            seed: seedFor(id),
            params: { height: h, width: h * 0.82, blossom: random(id + "flower") < p.blossom ? 1 : 0 },
            transform: { translate: [x, 0, z] },
          }),
        )
      }
    return trees
  },
})
