import { bridgePlan } from "@/shared/parts/chinese/jade-bridge"
import { promenadePlan } from "@/shared/parts/stone-arch/arc-promenade"
import { grillePlan } from "@/shared/parts/stone-arch/arc-grille"
import { stairPlan } from "@/shared/parts/chinese/kasumi-stair"
import { housePlan } from "@/shared/architecture/folk/quay-house"
import { pergolaPlan } from "@/shared/parts/special/quay-pergola"
import { daisPlan } from "@/shared/architecture/chinese/arc-zither"
import type { Transform } from "astra-canvas"

// 坐标均指方块下标，岸线为第一排干石，水面下五格见底。
export const quay = 3,
  bed = -5,
  edge = 105,
  south = 70
export const crossing = bridgePlan(5)
export const channel = crossing.riverWidth + 1
export const stairFoot = -crossing.landing - 3
export const arcade = { width: 81, depth: 19, wing: 17, reach: 22, rise: 9, upper: 1, form: 3 }
export function flight(rise: number, tone: number) {
  return stairPlan({ rise: rise - quay, width: 25, spacing: 8, tone })
}

export const east = 62,
  west = -92
export const flowers = { length: channel, width: 9, rise: 0, bend: 5 }
export const flowerSpan = promenadePlan(flowers)
export const banks = flowerSpan.l + 1
export const lock = { span: channel - 8, height: 22 }
export const sill = grillePlan(lock)
export const towerX = east + 8,
  towerZ = -68
export const stageX = -29,
  stageZ = banks
export const stage = daisPlan({ width: 29, depth: 17, height: 9 })

// 让廊沿正好贴着北岸，屋后挖入一湾；两组桩都从河床上一格起。
export const stilts = quay - (bed + 1)
export const wharfX = 36
export const wharf = { width: 15, depth: 11, floors: 2, stilts }
export const house = housePlan(wharf)
export const wharfZ = -banks - house.front
export const shade = { bays: 2, stilts, height: 7, shade: 0 }
export const deck = pergolaPlan(shade)
export const deckZ = wharfZ + house.front + 5

// 直角旋转以格角为轴；平移一个格子补回翻转后的半格偏移。
export const across = (x: number, y: number): Transform => ({ translate: [x, y, 1], rotate: 90 })
export const northward = (x: number, y: number, z: number): Transform => ({
  translate: [x + 1, y, z + 1],
  rotate: 180,
})
