import { defineBuilding, loft, regular, type Node } from "astra-canvas"
import { curve } from "../../roads.ts"
import { disc, paint, tau } from "../../plan.ts"
import { radial } from "../site.ts"

export default defineBuilding({
  name: "星海馆",
  namespace: "planetarium",
  environment: "coast",
  params: { rise: 14 },
  palette: {
    ink: { name: "群青天幕", color: "#213650", texture: 0.16, pattern: "glass", opacity: 0.95 },
    aqua: { name: "透光蓝晶", color: "#8adef2", opacity: 0.8, pattern: "glass", glow: 0.3 },
    panel: { name: "玻璃幕墙", color: "#51627b", pattern: "glass", texture: 0.2 },
    rib: { name: "银蓝钛梁", color: "#607992", texture: 0.15, pattern: "metal" },
    pearl: { name: "珠光白", color: "#e7e0ce", pattern: "metal", texture: 0.11 },
  },
  fills: {
    sky: {
      name: "星图",
      preview: "ink",
      apply({ local: [x, , z], random }) {
        return Math.hypot(x, z) < 6 ? "aqua" : random() < 0.018 ? "light" : "ink"
      },
    },
  },
  build({ params: { rise } }) {
    const routes = [
      curve(3, [-52, -32], [-48, -16], [-40, -6], [-30, -2], [-21, -3]),
      curve(7, [-15, -41], [-11, -32], [-5, -20]),
      curve(3, [33, -51], [35, -36], [32, -25], [26, -18], [17, -15]),
    ]
    const nodes: Node[] = routes.map((r, i) => paint("walk" + i, r, 1, "pearl"))
    for (const [i, r] of routes.entries())
      for (let j = 0; j < r.points.length; j += 2) {
        const [x, z] = r.points[j]
        nodes.push({
          id: "pier" + i + "-" + j,
          kind: "cylinder",
          radius: 1.45,
          height: 2,
          center: [x, 1, z],
          fill: "slate",
        })
      }
    const radius = [20, 19, 17, 13, 8, 4, 0.6]
    const arc = radius.map((r, i) => ({ y: 5 + rise * Math.sin((i * Math.PI) / 12), r }))
    const dome = loft(
      arc.map(({ y, r }) => ({ y, profile: regular(40, r) })),
      { solid: false },
    )
    nodes.push(
      disc("hull", 0, 24, 2, "slate"),
      disc("platform", 2, 25, 1, "pearl"),
      {
        id: "band",
        ...loft(
          [
            { y: 3, profile: regular(40, 22) },
            { y: 5, profile: regular(40, 22) },
          ],
          { solid: false },
        ),
        fill: "panel",
      },
      disc("roof", 5, 22, 1, "pearl"),
      { id: "sky", ...dome, fill: "sky" },
      { id: "light", kind: "ellipsoid", center: [0, 5 + rise - 0.5, 0], radii: [5, 1.6, 5], fill: "aqua" },
      { id: "ring", kind: "ring", center: [0, 3, 0], radius: 24, tube: 0.7, fill: "silver" },
    )
    for (let i = 0; i < 18; i++) {
      const a = (tau * i) / 18
      nodes.push({
        id: "column" + i,
        kind: "line",
        points: [radial(a, 2, 24), radial(a, 6, 22)],
        radius: 0.63,
        sampling: "touch",
        fill: "pearl",
      })
    }
    for (let i = 0; i < 10; i++) {
      const a = (tau * (i + 0.5)) / 10
      nodes.push({
        id: "rib" + i,
        kind: "line",
        points: arc
          .slice(0, 5)
          .map(({ r, y }) => radial(a, y + 0.04, r + 0.07))
          .concat([radial(a, 5 + rise * 0.94, 5.5)]),
        fill: "rib",
      })
    }
    nodes.push({
      id: "collar",
      kind: "ring",
      center: [0, 5 + rise * 0.96, 0],
      radius: 5.9,
      tube: 0.64,
      fill: "silver",
    })
    return nodes
  },
})
