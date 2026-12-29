import { defineBuilding, lots } from "astra-canvas"
import curtain from "@/shared/architecture/modern/office"
import cascade from "@/shared/architecture/modern/apartments"
import helix from "@/shared/architecture/modern/helix-tower"

// 复用海港的三个独立文件。楼顶、门厅与外墙的造型和素材都由楼自己决定。
export default defineBuilding({
  name: "商业街区",
  seed: 317,
  parcel: { min: 36, max: 360 },
  params: { width: 120, depth: 80, spacing: 40, floors: 12, density: 1 },
  build(ctx) {
    const { width, depth, spacing, floors, density } = ctx.params
    return [
      { id: "plaza", name: "铺地", kind: "box", center: [0, 0.5, 0], size: [width, 1, depth], fill: "tile" },
      ...lots(ctx, {
        width,
        depth,
        spacing,
        margin: 4,
        density,
        rotate: true,
        ground: 1,
        designs: [curtain, cascade, helix],
        params(design, lot) {
          const floorsHere = Math.max(3, Math.round(floors * (0.55 + ctx.random(lot.id + "/height"))))
          const params: Record<string, number> = { floors: floorsHere }
          if (design === helix) params.radius = Math.floor(Math.min(lot.width, lot.depth) * 0.39)
          else {
            params.width = 2 * Math.floor(lot.width * 0.39)
            params.depth = 2 * Math.floor(lot.depth * 0.39)
          }
          return params
        },
      }),
    ]
  },
})
