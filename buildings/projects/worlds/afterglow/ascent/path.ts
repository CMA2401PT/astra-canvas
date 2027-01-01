import type { Point } from "astra-canvas"
import { offset } from "@/shared/lib/joinery.ts"
import { offshore } from "../stations.ts"
import { cloudFork, firstBall, herFork, initial, survey } from "@/projects/worlds/voyage/causeway/path.ts"

// 坐标记脚底。主桥绕海螺的北面起坡，从扉页沿书脊登上云顶，最后沿西侧靠船。
// 纵坡在转角处留有余量，半砖台阶连起来以后，行人可以一直走上去。
const ridge: Point[] = [
  [-83, 7, 62], [-89, 7, 61.5], [-99, 10.5, 60], [-132, 25, 54], [-173, 42, 29],
  [-195, 55, -10], [-196, 71, -55], [-172, 88, -100], [-123, 115, -139],
  [-54, 145, -162], [14, 173, -171], [97, 204, -169], [174, 231, -156],
  [242, 260, -129], [291, 286, -84], [309, 313, -23], [291, 341, 42],
  [243, 367, 87], [168, 392, 115], [76, 421, 127], [-28, 452, 124],
  [-121, 478, 108], [-206, 502, 86], [-270, 525, 52], [-304, 548, 4],
  [-297, 573, -51], [-256, 601, -93], [-184, 630, -121], [-104, 658, -117],
  [-53, 680, -94], [-34, 701, -48], [-47, 721, -5], [-76, 743, 36],
  [-109, 764, 70], [-120, 769, 82], [-130, 769, 84], [-158, 780, 76],
  [-210, 803, 60], [-256, 827, 19], [-268, 848, -30], [-240, 867, -68],
  [-202, 881, -59], [-174, 891, -34], [-158, 898, -25], [-141, 898, -25],
]

// 码头从海螺向北沿堤岸起坡，转过两次弯才回到书廊。
export const ascentPath = survey(ridge)
export const portWalk = survey([
  ...initial.slice(0, 2).map(p=>offset(p,offshore)),
  [-92, 7, 289], [-94, 10, 260], [-114, 15, 221], [-123, 16, 187],
  [-122, 13, 157], [-107, 8, 117],
  ...initial.slice(2, 6), [47, 7, 72], [72, 7, 78], [94, 7, 74], ...initial.slice(7),
])
export const ballWalk = survey(firstBall.map(p=>offset(p,offshore)))
export const galleryWalk = survey(cloudFork.map(([x, y, z]) => [x, y + 288, z]))
export const scarfWalk = survey(herFork.map(([x, y, z]) => [x, y + 288, z]))

// 云层按各条中心线逐点留出净空。不同道路的末点和下一条的起点未必相连。
export const ascentSamples: Point[] = [
  ...ascentPath.samples, ...galleryWalk.samples, ...scarfWalk.samples, ...portWalk.samples, ...ballWalk.samples,
]

// 海港和云顶各有一段缓坡，岔口中间不设扶栏。拱跨在大弯处收紧，直道上放开。
export const pierRuns: number[][] = [
  [
    24, 72, 114, 156, 197, 239, 283, 333, 385, 439, 495,
    553, 611, 667, 717, 760, 802, 844, 888, 938, 996,
    1056, 1118, 1180, 1242, 1304, 1366, 1422, 1473, 1518, 1561,
    1605, 1653, 1704, 1756, 1808, 1858, 1903, 1947, 1995, 2045,
  ],
  [2098, 2145, 2190, 2231, 2269, 2306, 2345, 2386, 2427],
]
