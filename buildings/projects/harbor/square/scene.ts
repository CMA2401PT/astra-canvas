import { defineBuilding, type Node, type Fills, loft, regular } from "astra-canvas"
import { box, colors, arc, disc, TAU } from "@/shared/lib/harbor-style.ts"
import tree from "@/shared/nature/trees/street-tree"

const fills: Fills = {
  plaza: {
    name: "月湖广场",
    preview: "bayLawns",
    apply({ local: [x, , z] }) {
      const r = Math.hypot(x, z)
      if (Math.abs(x) > 50 || Math.abs(z) > 33) return "bayRoad"
      if (Math.abs(x) < 4 || Math.abs(z) < 4 || Math.abs(x) > 46 || Math.abs(z) > 30 || r < 23) return "bayWalk"
      if (r < 27) return "bayTurq"
      return "bayLawns"
    },
  },
  portico: {
    name: "铜框拼花窗",
    preview: "bayBlue",
    apply({ local: [x, y, z] }) {
      if (Math.hypot(x, z) < 12) return
      const t = (32 * Math.atan2(x, z)) / TAU
      if (y < 4 || y > 12 || Math.abs(t - Math.round(t)) < 0.18) return "bayTea"
      if (y > 10) return "bayAmber"
      return Math.floor(t) % 2 === 0 ? "bayBlue" : "bayTurq"
    },
  },
  parterre: {
    name: "花境",
    preview: "bayLawns",
    apply({ local: [x, y, z], random }) {
      const d = Math.hypot(x, z)
      if (d < 28 || d > 31 || Math.min(Math.abs(x), Math.abs(z)) < 6) return
      if (y < 2) return "moss"
      if (random() > 0.76) return "bayBlush"
    },
  },
  roof: {
    name: "绿色琉璃顶",
    preview: "bayJade",
    apply({ local: [x, , z] }) {
      const t = (16 * Math.atan2(x, z)) / TAU
      return Math.abs(t - Math.round(t)) < 0.105 ? "bayIvory" : "bayJade"
    },
  },
}
export default defineBuilding({
  name: "贝壳音乐厅",
  seed: 22,
  params: { blossom: 0.8 },
  palette: {
    bayBlush: { name: "蔷薇", color: "#ffabb6", shape: "flower" },
    ...colors(
      "bayTea",
      "bayAmber",
      "bayLawns",
      "bayRoad",
      "bayWalk",
      "bayTurq",
      "bayJade",
      "bayIvory",
      "bayBlue",
      "bayLinen",
    ),
  },
  fills,
  build({ params: p, seedFor, random, place }) {
    const parts: Node[] = [
      box("plaza", [0, 0.5, 0], [108, 1, 72], "plaza"),
      disc("step", 1, 21, 1, "bayIvory"),
      disc("stage", 2, 19, 1, "bayLinen"),
      disc("hedges", 1, 31, 2, "parterre"),
      disc("foyer", 3, 14, 10, "portico"),
      disc("cornice", 13, 21, 2, "bayIvory"),
      arc("eave", 15, 20, 1.2, "bayJade"),
      {
        id: "canopy",
        fill: "roof",
        ...loft(
          [
            [15, 18],
            [18, 17],
            [21, 14],
            [23, 10],
            [24, 4],
          ].map(([y, r]) => ({ y, profile: regular(32, r) })),
          { solid: false },
        ),
      },
      disc("crown", 24, 5, 1, "bayIvory"),
      disc("finial", 25, 3, 1, "gold"),
    ]
    for (let j = 0; j < 16; j++) {
      const a = (j * TAU) / 16
      parts.push({
        id: "column-" + j,
        kind: "cylinder",
        center: [Math.sin(a) * 18, 8, Math.cos(a) * 18],
        radius: 1.2,
        height: 10,
        fill: "bayIvory",
      })
    }
    for (const side of [-1, 1])
      for (let i = 0; i < 5; i++) {
        const id = "tree-" + side + "-" + i
        parts.push(
          place(id, tree, {
            seed: seedFor(id),
            params: { width: 11, height: 12, blossom: random(id) < p.blossom ? 1 : 0 },
            transform: { translate: [side * (32 + (i % 2) * 9), 1, -24 + i * 12] },
          }),
        )
      }
    return parts
  },
})
