import { defineBuilding, type Fills, type Node } from "astra-canvas"
import { arc, disc, colors, TAU, polar, limit } from "@/shared/lib/harbor-style.ts"
import tree from "@/shared/nature/trees/street-tree"
import carousel from "./carousel/scene.ts"
import wheel from "./wheel/scene.ts"

const fills: Fills = {
  boardwalk: {
    name: "星形园路",
    preview: "bayLawns",
    apply({ local: [x, , z] }) {
      const r = Math.hypot(x, z)
      if (r > 53) return "bayIvory"
      if (
        r > 51 ||
        r < 10 ||
        Math.abs(r - 41) < 2.5 ||
        Math.min(Math.abs(x), Math.abs(z)) < 3 ||
        Math.abs(Math.abs(x) - Math.abs(z)) < 3
      )
        return "bayWalk"
      if (Math.abs(r - 17) < 3) return "bayMint"
      return "bayLawns"
    },
  },
}
export default defineBuilding({
  name: "星屿乐园",
  seed: 731,
  params: { radius: 19, blossom: 0.44 },
  palette: colors("bayIvory", "bayWalk", "bayMint", "bayLawns", "bayLead", "bayTurq"),
  fills,
  build({ place, params: p, seedFor, random }) {
    const parts: Node[] = [
      disc("land", 0, 55, 2, "boardwalk"),
      disc("pond", 2, 10, 1, "bayTurq"),
      arc("coping", 3, 10, 1, "bayIvory"),
      disc("fountain", 3, 3, 4, "bayLead"),
      arc("bowl", 7, 4, 1.2, "bayIvory"),
      place("wheel", wheel, {
        seed: seedFor("wheel"),
        params: { radius: limit(p.radius, 12, 24) },
        transform: { translate: [-17, 2, 22], rotate: -26 },
      }),
    ]
    for (let i = 0; i < 3; i++) {
      const a = TAU * (0.125 + i * 0.25)
      parts.push(
        place("circus-" + i, carousel, {
          params: { radius: 9 + i, tone: i % 2 },
          transform: { translate: polar(a, 29, 2) },
        }),
      )
    }
    for (let i = 0; i < 34; i++) {
      if (i === 17) continue
      const id = "tree-" + i
      parts.push(
        place(id, tree, {
          seed: seedFor(id),
          params: { width: 9, height: 7 + 5 * random(i), blossom: random(id) < p.blossom ? 1 : 0 },
          transform: { translate: polar((i * TAU) / 34, 47, 2) },
        }),
      )
    }
    return parts
  },
})
