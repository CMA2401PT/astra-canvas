import { road, type Fill, type Point } from "astra-canvas"
import { Joinery, mix, seq } from "@/shared/lib/joinery.ts"
import { ascentPath, ballWalk, galleryWalk, pierRuns, portWalk, scarfWalk } from "./path.ts"

type Course = typeof ascentPath

export const paving: Fill = {
  name: "金线引路 · 半砖书阶",
  preview: "paper",
  apply({ road, along, params, random }) {
    const { depth, offset } = road!
    const u = Math.abs(offset)
    // 采样面已抬高四分之一格。上半格按最接近的半砖高度取整。
    if (depth >= 3.25) return "shade"
    if (depth >= 1.75) return "stone"
    if (depth >= 1) return "vellum"
    const half = depth < .5
    if (u > params.width / 2 - 1.15) return half ? "halfShade" : "iron"
    const s = along % 15
    if (u < .52 || Math.abs(2.5 - u - s) < .48 && u < 2.75)
      return half ? "halfLine" : "gold"
    if (half) return "half"
    return random(1) < .09 ? "chalk" : "paper"
  },
}

function surface(j: Joinery, route: Course, width: number): void {
  j.add(road("stairs", route.samples.map(([x, y, z]): Point => [x, y + .25, z]), {
    width,
    smooth: false,
    thickness: 4,
    fill: "binding",
    params: { width },
  }))
}

// 两道并行边线托住短柱与朱绳。绳索沿着梯面的弧度下垂，不在弯道抄近路穿入人行道。
function rail(j: Joinery, run: number[], side: number): void {
  const at = (s: number, h: number, d = 6.25) => ascentPath.at(s, side * d, h)
  const start = run[0], end = run.at(-1)!
  const line = (h: number, d: number) => seq(Math.ceil((end - start) / 3), t => at(mix(start, end, t), h, d))
  j.line("beam", "ink", line(-3.55, 6.3), .99)
  j.line("eaves", "edge", line(-2.65, 6.7), .82)
  j.line("coping", "paper", line(-.96, 6.47), 1.15)
  j.line("inlay", "gold", line(-1.8, 7.18), .71)
  j.line("cap", "copper", line(.57, 6.25), .78)
  for (const [i, s] of run.entries()) {
    const post = j.group("post-" + i)
    const h = i % 4 === 1 ? 10 : 7.2
    post.line("shaft", "bronze", [at(s, -3), at(s, h)], .97)
    post.line("sheath", "gold", [at(s, 1), at(s, h + 1.25)], .8)
    post.oval("ball", "edge", at(s, h + .2), [1.53, 1.62, 1.53])
    post.oval("flame", "flame", at(s, h + 1.8), [1.02, 1.73, 1.02])
    if (i === 0) continue
    const a = run[i - 1]
    post.line("cord", "cord", seq(20, t => at(mix(a, s, t), 6.11 - 11 * t * (1 - t))), .87)
  }
}

function landing(j: Joinery): void {
  j.span("clear", "air", -129, 769, 80, -108, 774, 92)
  j.span("landing", "stone", -129, 766, 81, -108, 768, 92)
  j.span("thread", "gold", -128, 768, 84, -109, 768, 85)
  j.span("stand", "stone", -185, 765, 90, -141, 768, 117)
  j.span("tiles", "paper", -184, 768, 91, -142, 768, 116)
  j.span("edge", "gold", -185, 766, 118, -141, 767, 118)
  j.span("door", "air", -149, 898, -28, -136, 902, -22)
  j.span("deck", "edge", -150, 897, -28, -137, 897, -22)
}

export function walkway(j: Joinery): void {
  // 登上孩子的小岛时，给覆盖石阶的花坡剪出一条小路。
  j.add(road("path", ballWalk.samples.map(([x, y, z]): Point => [x, y + 5, z]), {
    width: 5, smooth: false, thickness: 5, fill: "air",
  }))
  surface(j.group("port"), portWalk, 8)
  surface(j.group("ball"), ballWalk, 7)
  surface(j.group("main"), ascentPath, 13)
  surface(j.group("arc"), galleryWalk, 7)
  surface(j.group("scarf"), scarfWalk, 6)
  landing(j.group("landing"))
  for (const [i, run] of pierRuns.entries())
    for (const side of [-1, 1]) rail(j.group("rail-" + i + "-" + side), run, side)
}
