import type { Point } from "astra-canvas"
import { Joinery } from "@/shared/lib/joinery.ts"
import { ascentPath, pierRuns } from "./path.ts"

// 沿上坡方向看，正偏距在左。每跨五对灯盏，一对只点亮一个灯芯。
// 两个坐标都按格心向下取整。来访者可以从真实方块读回这句话。
const greeting = new TextEncoder().encode("看，太阳真的升起来了")
interface LightPair {
  left: Point
  right: Point
}

export const bridgeLights: LightPair[] = pierRuns.flatMap(run =>
  run.slice(1).flatMap((end, i) => Array.from({ length: 5 }, (_, k) => {
    const s = run[i] + (end - run[i]) * ((k + .5) / 5)
    const cell = (side: number): Point => {
      const [x, y, z] = ascentPath.at(s, 6.25 * side, 2.23)
      return [Math.floor(x), Math.floor(y), Math.floor(z)]
    }
    return { left: cell(1), right: cell(-1) }
  })),
)

export function installLights(g: Joinery): void {
  bridgeLights.forEach(({ left, right }, i) => {
    const bit = (greeting[i >> 3] >> (7 - i % 8)) & 1
    for (const [side, [x, y, z]] of [left, right].entries()) {
      const key = (side ? "r-" : "l-") + i
      g.span("socket-" + key, "bronze", x, y - 2, z, x, y - 1, z)
      g.span("lamp-" + key, side === bit ? "lit" : "unlit", x, y, z)
    }
  })
}

/** 按脚下两边的灯色解读一封信。缺灯或双灯都说明桥面有一位被改写了。 */
export function readBridgeLights(materialAt: (x: number, y: number, z: number) => string | undefined): string {
  const bytes = new Uint8Array(bridgeLights.length / 8)
  const lit = "afterglow-ascent::lit"
  const unlit = "afterglow-ascent::unlit"
  bridgeLights.forEach(({ left, right }, i) => {
    const a = materialAt(...left), b = materialAt(...right)
    if (a === unlit && b === lit) bytes[i >> 3] |= 1 << (7 - i % 8)
    else if (a !== lit || b !== unlit) throw Error("天梯第 " + (i + 1) + " 对灯无法辨认")
  })
  return new TextDecoder("utf-8", { fatal: true }).decode(bytes)
}
