import { lake, plain, terrain } from "astra-canvas"
import { gardenLake, gardens, smooth, type XY } from "./coast.ts"

// 与植被、选址使用同一组岸线。整图地表顶高为 1，子岛独立打开时以地表为零。
export function lagoon(id: string, [cx, cz]: XY, y: number, fill: string) {
  const local = (points: XY[]) => smooth(smooth(points)).map(([x, z]): XY => [x - cx, z - cz])
  return terrain(id, [plain(local(gardens), { y }), lake(local(gardenLake), { y: y - 1, depth: 4 })], {
    name: "游园岛 · 潟湖与通海口",
    base: y - 6,
    fill,
  })
}
