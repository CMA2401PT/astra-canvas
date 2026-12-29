import { defineBuilding, loft, regular } from "astra-canvas"
import { disc } from "../../shapes.ts"

export default defineBuilding({
  name: "紫晶尖阁",
  namespace: "amethyst",
  params: { radius: 7, height: 22 },
  palette: {
    mauve: { name: "紫砂砖", color: "#ad729a", texture: 0.22, pattern: "brick" },
    velvet: { name: "绒紫琉璃", color: "#66295e", texture: 0.18, pattern: "tile" },
    orchid: { name: "兰紫", color: "#b6489c", texture: 0.21, pattern: "tile" },
    cream: { name: "淡粉砖", color: "#f6cbcb", texture: 0.18, pattern: "brick" },
  },
  fills: {
    wall: {
      name: "连拱窗",
      preview: "mauve",
      apply({ local: [x, y, z] }) {
        if (y % 6 < 1) return "cream"
        if (y % 6 > 2 && Math.cos(Math.atan2(x, z) * 8) > 0.55) return "light"
        return "mauve"
      },
    },
    roof: {
      name: "羽纹琉璃瓦",
      preview: "velvet",
      apply({ local: [x, y, z] }) {
        return Math.cos(8 * Math.atan2(x, z) - y * 0.17) > 0.62 ? "orchid" : "velvet"
      },
    },
  },
  build({ params: { radius: r, height: h } }) {
    const waist = loft(
      [
        { y: 0, profile: regular(16, r) },
        { y: h, profile: regular(16, r) },
      ],
      { solid: false },
    )
    const turret = loft(
      [
        { y: h, profile: regular(16, r + 1) },
        { y: h + r * 0.38, profile: regular(16, r * 1.2) },
        { y: h + r, profile: regular(16, 0.65 * r) },
        { y: h + 2.35 * r, profile: regular(16, 0.34) },
      ],
      { solid: false, smooth: true, steps: 4 },
    )
    return [
      { id: "tower", ...waist, fill: "wall" },
      disc("cornice", h - 1, r + 0.6, 1, "cream"),
      { id: "roof", ...turret, fill: "roof" },
      {
        id: "needle",
        kind: "line",
        points: [
          [0, h + r * 1.85, 0],
          [0, h + r * 2.35 + 2, 0],
        ],
        radius: 0.46,
        sampling: "touch",
        fill: "gold",
      },
    ]
  },
})
