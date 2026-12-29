import { defineBuilding, loft, regular } from "astra-canvas"
import { disc } from "../../shapes.ts"

export default defineBuilding({
  name: "红铜磨坊",
  namespace: "mill",
  params: { radius: 10, height: 15 },
  palette: {
    rim: { name: "氧化铜", color: "#723616", pattern: "metal", texture: 0.15 },
    amber: { name: "琥珀瓦", color: "#ca7331", pattern: "tile", texture: 0.18 },
    umber: { name: "栗色隔板", color: "#975024", pattern: "plank", texture: 0.27 },
    window: { name: "茶色窗", color: "#493431", pattern: "glass", texture: 0.09 },
  },
  fills: {
    panels: {
      name: "铜骨窗格",
      preview: "umber",
      apply({ local: [x, y, z] }) {
        if (y % 4 < 1) return "rim"
        if (Math.cos(12 * Math.atan2(x, z)) > 0.32) return "window"
        return "umber"
      },
    },
  },
  build({ params: { radius: r, height: h } }) {
    const walls = loft(
      [
        { y: 0, profile: regular(24, r * 0.87) },
        { y: h, profile: regular(24, r) },
      ],
      { solid: false },
    )
    return [
      { id: "kiln", ...walls, fill: "panels" },
      disc("cap", h, r + 0.62, 1, "rim"),
      disc("roof", h + 1, r - 0.77, 1, "amber"),
      { id: "rim", kind: "ring", center: [0, h + 2, 0], radius: r, tube: 0.73, fill: "rim" },
    ]
  },
})
