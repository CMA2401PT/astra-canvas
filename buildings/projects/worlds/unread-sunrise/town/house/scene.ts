import { defineBuilding, type Sample } from "astra-canvas"
import { box, enamel, paint } from "../../atelier.ts"

function villa({ local: [u, v, w], params: { width, depth, h, color, roof }, random }: Sample) {
  const x = Math.abs(u), z = Math.abs(w), y = Math.floor(v)
  const a = width / 2, b = depth / 2
  const wall = ["ivory", "porcelain", "yellow", "melon"][color], tile = ["paint", "teal", "roof", "rust"][roof]
  const border = Math.min(a - x, b - z)
  if (y < 0) return border > -1.5 && border < 1.4 ? "shadow" : undefined
  if (y === 0) return "sand"
  if (y >= h - 1) {
    const slope = h + Math.floor((a - x + 1.5) * 0.93)
    if (y > slope || z > b + 2.5) return
    if (x < 1 && y > slope - 3) return "gilt"
    if (y > slope - 2) return z > b + 1.3 || y === h - 1 ? "walnut" : tile
    if (x < 1.6 && y < h + 4 && Math.abs(z - b) < 1.2) return "lamp"
    if (border < 0 || z < b - 1.1) return
    return wall
  }
  const edge = y % 9 === 0
  if (border < (edge ? -1 : 0) || border > 1) return
  if (edge) return y === h - 2 ? "ivory" : "cedar"
  const near = a - x < b - z, along = near ? z : x
  if (x > a - 1.5 && z > b - 1.5) return "cedar"
  if (!near && x < 2.4 && y < 7) return y > 5 ? "gilt" : "walnut"
  if (along % 6 <= 3.0 && y % 9 >= 3 && y % 9 <= 7) {
    if (y % 9 === 3 || along % 6 < 0.6) return "teal"
    return random() > 0.29 ? "lamp" : "ivory"
  }
  return wall
}

export default defineBuilding({
  name: "海岬镇 · 有灯的屋檐", namespace: "unread-sunrise-townhouse", environment: "ink",
  params: { width: 19, depth: 21, floors: 2, color: 0, roof: 0 },
  palette: { ...enamel, yellow: paint("柠檬墙", "f3b066"), melon: paint("粉墙", "e98268"),
    roof: paint("暗红瓦", "b23831"), rust: paint("橘红瓦", "e36230"), shadow: paint("墙脚", "545470") },
  fills: { villa: { name: "坡顶、门廊与暖窗", preview: "ivory", apply: villa } },
  build({ params: { width, depth, floors, roof, color } }) {
    const h = 2 + 9 * floors, maxY = h + Math.ceil(width * 0.5) + 3
    return [box("house", [0, (maxY - 13) / 2, 0], [width + 5, maxY + 13, depth + 5], "villa", { width, depth, h, color, roof }),
      box("chimney", [width * 0.24, h + width * 0.33, -depth * 0.27], [3, 10, 3], "cedar"),
      box("cap", [width * 0.24, h + width * 0.33 + 5, -depth * 0.27], [4, 2, 4], "ivory")]
  },
})
