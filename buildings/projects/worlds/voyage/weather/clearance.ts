import { cloudFork, herFork, survey, up } from "../causeway/path.ts"
import { offset } from "../craft.ts"
import { mist } from "../field.ts"
import { sunAt } from "../daybreak/scene.ts"
import { delta } from "../sites.ts"
import { swiftStops } from "../swift/flight.ts"

// 只查同一高度附近的桥段。主桥在云中盘旋，两个岔口则几乎水平。
const roads = [up, cloudFork, herFork].flatMap(path => survey(path).samples)
const [wx, wy, wz] = offset(delta, swiftStops.window)
const eye = wy + 1.62
const radius = 12
const nearby = Array.from({ length: sunAt[1] }, (_, y) =>
  roads.filter(([, h]) => Math.abs(y - h - 2) < radius + 2)
)

// 返回格心到通道边缘的有符号距离。负值处留空，让两个座位都能从同一道窄缝看到日心。
export function openings(x: number, y: number, z: number): number {
  // 云层所在的高度，天梯全在西侧，舷窗的视线全在东侧。
  if (x > 0) {
    const t = (y + .5 - eye) / (sunAt[1] - eye)
    const dx = x + .5 - wx - (sunAt[0] - wx) * t
    const dz = z + .5 - wz - (sunAt[2] - wz) * t
    // 云底朝舷窗敞开，云顶收成一线。让风吹皱两侧的边缘，避免从机内望见笔直的孔壁。
    const depth = Math.min(40, Math.max(0, 484 - y))
    const edge = mist(dx / 8, dz / 9, y / 19) * 4 + mist(dx / 3, dz / 4, y / 7) * 1.7
    const width = 5.8 + depth * .17 + edge
    return Math.abs(dx + dz * .18) + .36 * Math.abs(dz) - width
  }

  let distance = Infinity
  for (const [a, b, c] of nearby[y]) {
    if (Math.abs(x - a) > radius + 2) continue
    distance = Math.min(distance, (x + .5 - a) ** 2 + (y - b - 1.5) ** 2 + (z + .5 - c) ** 2)
  }
  return Math.sqrt(distance) - radius
}
