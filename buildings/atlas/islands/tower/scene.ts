import { defineBuilding, loft, regular, type Node } from "astra-canvas"
import { disc, tau } from "../../shapes.ts"
import { radial } from "../site.ts"

export default defineBuilding({
  name: "月环观景塔",
  namespace: "lunarium",
  params: { height: 43 },
  palette: {
    bone: { name: "象牙石", color: "#e9e2ce", pattern: "tile", texture: 0.17 },
    pane: { name: "青灰窗", color: "#415168", pattern: "glass", texture: 0.14 },
    rib: { name: "银铝", color: "#afbbbe", pattern: "metal", texture: 0.12 },
    dark: { name: "遮光板", color: "#151c2b", pattern: "tile", texture: 0.09 },
  },
  fills: {
    windows: {
      name: "环形百叶",
      preview: "pane",
      apply({ local: [x, y, z], random }) {
        if (y % 5 < 1) return "rib"
        if (Math.abs(Math.sin(16 * Math.atan2(x, z))) < 0.15) return "bone"
        return random() < 0.13 ? "light" : "pane"
      },
    },
    compass: {
      name: "放射天井",
      preview: "dark",
      apply({ local: [x, , z] }) {
        const r = Math.hypot(x, z)
        return r < 3 ? "rib" : Math.sin(24 * Math.atan2(x, z)) > 0.51 ? "pane" : "dark"
      },
    },
  },
  build({ params: { height: h } }) {
    const body = loft(
      [
        { y: 1, profile: regular(40, 14) },
        { y: h * 0.45, profile: regular(40, 10) },
        { y: h - 7, profile: regular(40, 12) },
        { y: h - 4, profile: regular(40, 25) },
      ],
      { solid: false },
    )
    const nodes: Node[] = [
      disc("entrance", 0, 28, 1, "bone"),
      disc("base", 1, 19, 2, "rib"),
      { id: "shaft", ...body, fill: "windows" },
      disc("underside", h - 4, 26, 1, "graphite"),
      {
        id: "gallery",
        ...loft(
          [
            { y: h - 3, profile: regular(48, 26) },
            { y: h, profile: regular(48, 27) },
          ],
          { solid: false },
        ),
        fill: "windows",
      },
      disc("lid", h, 27, 1, "bone"),
      { id: "rim", kind: "ring", center: [0, h + 1, 0], radius: 26, tube: 0.8, fill: "bone" },
      disc("sundial", h + 1, 13, 1, "compass"),
      { id: "globe", kind: "ellipsoid", center: [0, h + 2, 0], radii: [4, 2, 4], fill: "pane" },
    ]
    for (let i = 0; i < 12; i++) {
      const a = (i * tau) / 12
      nodes.push({
        id: "strut" + i,
        kind: "line",
        radius: 0.76,
        sampling: "touch",
        fill: "bone",
        points: [radial(a, 1, 18), radial(a, h * 0.45, 11), radial(a, h - 8, 13), radial(a, h - 4, 24)],
      })
    }
    return nodes
  },
})
