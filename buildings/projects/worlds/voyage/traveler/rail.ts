import type { Point } from "astra-canvas"
import { Joinery, seq } from "../craft.ts"
import { sweep } from "./tailor.ts"

// 扶栏从台近端向日出的方向斜出。留空的脚下是一对瘦长的拱眼。
export function balustrade(g: Joinery) {
  const at = (y: number, z: number): Point => [18.62 - .19 * z, y, z]
  const post = (id: string, z: number) => {
    const leg = g.group(id)
    leg.cylinder("plinth", "ash", at(.71, z), 1.68, 1.42, 1.53)
    leg.cylinder("step", "stone", at(1.82, z), 1.59, .9, 1.39)
    leg.cylinder("shaft", "chalk", at(12.71, z), 1.07, 21.41, .91)
    leg.cylinder("shoe", "stone", at(2.71, z), 1.34, 1.04, 1.1)
    leg.cylinder("cap", "stone", at(23.98, z), 1.08, 1.74, 1.53)
    leg.cylinder("abacus", "chalk", at(25.34, z), 1.48, 1.52, 1.21)
    leg.cylinder("crown", "stone", at(29.12, z), 1.21, 6.71, 1.03)
    leg.cylinder("fillet", "thread", at(4.5, z), 1.19, .49)
  }
  for (const [i, z] of [-10, 0, 10].entries()) post("post-" + i, z)
  for (const [i, z] of [-5, 5].entries()) {
    const arch = seq(18, t => at(25.22 + 5.41 * Math.sin(Math.PI * t), z + 5 * Math.cos(Math.PI * t)))
    g.line("arch-" + i, "chalk", arch, 1)
    g.oval("keystone-" + i, "stone", at(30.4, z), [1.22, 1.46, 1.25])
  }
  const rail = (id: string, fill: "stone" | "lacquer" | "heart", y: number, w: number, h: number) =>
    sweep(g, id, fill, [[...at(y, -11.34 - (y - 31.65) * .26), w, h], [...at(y, 11.38 + (y - 31.65) * .31), w, h]], { ref: [0, 1, 0], detail: 1, sides: 18 })
  rail("ledge", "stone", 31.65, 1.33, .86)
  rail("under", "lacquer", 32.67, 1.54, .81)
  rail("cap", "heart", 33.32, 1.29, .69)
}
