import type { Point } from "astra-canvas"
import { offset } from "@/shared/lib/joinery.ts"
import { shore as oldShore, thrower as oldThrower, morning } from "@/projects/worlds/voyage/sites.ts"
import { midway } from "@/projects/worlds/voyage/causeway/path.ts"
import { ballCenter } from "@/projects/worlds/voyage/ball/figure.ts"
import { sunAt } from "@/projects/worlds/voyage/daybreak/scene.ts"

// 旅人和日出回廊整体抬升。目光穿过指缝，恰好和地平线相切。
export const lift: Point = [0, 288, 0]
export const walker = offset(midway, lift)
export const gallery = offset(morning, lift)
export const sun = offset(sunAt, lift)
export const jet: Point = [45, 505, 248]
export const jetScale = 1.85
export const inJet = (pos: Point): Point => [
  jet[0] + jetScale * pos[0],
  jet[1] + jetScale * pos[1],
  jet[2] + jetScale * pos[2],
]

// 黄铜地钉上的读者。日光总馆和云隙必须瞄准同一个眼位。
export const reader: Point = [457.5, 33.62, 24.5]

// 海螺和孩子共用一座伸入海中的石堤。原点和两头的步道一起向南移。
export const offshore: Point = [0, 0, 200]
export const shore = offset(oldShore, offshore)
export const thrower = offset(oldThrower, offshore)
export const mast: Point = [110, 84, 410]

// 抛物线、红球和孩子的特写共用同一个局部坐标。这样抬起手腕时球也跟着走。
export const childScale = 1.92
export const inCast = (pos: Point): Point => [
  thrower[0] + childScale * pos[0],
  thrower[1] + childScale * pos[1],
  thrower[2] + childScale * pos[2],
]
export const launch = inCast(ballCenter)
