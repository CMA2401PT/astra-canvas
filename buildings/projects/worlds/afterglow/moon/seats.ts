import type { Point } from "astra-canvas"
import { offset } from "@/shared/lib/joinery.ts"

// 船朝东开。坐垫上绣的两颗星依次是 240 和 Dots 的位置。
// 从两个人的眼睛看同一个远点，铜舌恰好只挡住其中一个人的视线。
export const feet:Point[]=[[-69.5,906,-24.5],[-69.5,906,-23.42]]
export const eyes=feet.map(p=>offset(p,[0,1.62,0]))
export const blue:Point=[89.5,923.5,22.5]
export const lantern:Point=[-8.5,908.5,16.5]
export const lamp:Point=[-34.5,902.5,-7.5]
export const plate:Point=[-87,887,-25]
