import { defineBuilding, type Node, type Fills } from "astra-canvas"
import { box, colors, limit } from "@/shared/lib/harbor-style.ts"
import tree from "@/shared/nature/trees/street-tree"

const fills: Fills = {
  pavement: {
    name: "海堤大道",
    preview: "bayWalk",
    apply({ local: [x, y, z] }) {
      if (z > 7) return y > 2 ? "porcelain" : "bayFrost"
      if (y < 2) return "bayFrost"
      if (z > 3) return "bayWalk"
      if (z > -2) return Math.floor(z) === 0 && (x + 2048) % 8 < 4 ? "gold" : "bayRoad"
      if (z > -4) return "bayWalk"
      return "bayLawns"
    },
  },
}
export default defineBuilding({
  name: "沿岸樱堤",
  seed: 24,
  params: { width: 324, blossom: 0.5, bridge: 49 },
  palette: colors("bayLight", "bayLead", "bayFrost", "bayWalk", "bayRoad", "bayLawns"),
  fills,
  build({ params: p, random, seedFor, place }) {
    const w = limit(p.width, 24, 600)
    const parts: Node[] = [box("walk", [0, 1.5, 0], [w, 3, 16], "pavement")]
    const n = Math.floor(w / 8)
    for (let i = 0; i < n; i++) {
      const x = Math.floor(-w / 2 + ((i + 0.5) * w) / n)
      if (Math.abs(x) < 5 || Math.abs(Math.abs(x) - p.bridge) < 5) continue
      const id = "tree-" + i
      parts.push(
        place(id, tree, {
          seed: seedFor(id),
          params: { blossom: random(i) < p.blossom ? 1 : 0, width: 9, height: 8 + random(id) * 5 },
          transform: { translate: [x, 3, -6] },
        }),
      )
      if (i % 2 === 0)
        parts.push(
          box("post-" + i, [x + 0.5, 5, 6.5], [1, 4, 1], "bayLead"),
          box("glass-" + i, [x + 0.5, 7.5, 6.5], [1, 1, 1], "bayLight"),
        )
    }
    return parts
  },
})
