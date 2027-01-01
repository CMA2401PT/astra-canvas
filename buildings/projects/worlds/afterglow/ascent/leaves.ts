import type { Point } from "astra-canvas"
import { Joinery, grain, mix, seq } from "@/shared/lib/joinery.ts"
import { ascentPath } from "./path.ts"

type Page = (u: number, v: number) => Point

// 中缝固定在朱栏外。桥绕过弯道时，把靠海的一边压低，露出暖白的纸面。
// 订口向书口展开是 u，沿着书脊从低到高翻阅是 v。
function folio(g: Joinery, s: number, side: number, size: number, wind: number): void {
  const [x, y, z] = ascentPath.at(s)
  const [a, , b] = ascentPath.at(s, side)
  const nx = a - x, nz = b - z
  const front = nz > 0
  const altitude = front ? 7.34 : 4.2
  const center = (u: number, h: number, v: number): Point => {
    const w = 8.52 + size * (front ? 20.1 - v : v)
    return [
      x + nx * w - nz * u * size * side,
      y + altitude + h * size,
      z + nz * w + nx * u * size * side,
    ]
  }
  const pin = ascentPath.at(s, 6.24 * side, -.35)
  const head = center(0, 8.13, 20.2)
  const tail = center(0, -.16, -.42)
  g.line("post", "bronze", [pin, front ? head : tail], .94)
  g.line("keel", "gold", [tail, head], 1.21)
  g.line("stay", "copper", [pin, front ? tail : head], .92)
  g.oval("eye", "amber", tail, [1.54, 1.47, 1.51])
  for (const hand of [-1, 1]) {
    const wing = g.group(hand > 0 ? "up" : "down")
    const breeze = hand === Math.sign(wind) ? Math.abs(wind) : .18 * Math.abs(wind)
    const page = (layer: number): Page => (u, v) => {
      const lift = layer * u
      const arc = 5.21 * Math.sin(2.89 * u)
      const flutter = breeze * lift ** 2 * (7.8 + 6.4 * v)
      const reach = u * (26.4 - layer * (1.54 + breeze * 2.32))
      return center(
        hand * reach + v * u * 2.14,
        8.13 * v + 2.74 * lift + arc + flutter + 4.15 * u * hand,
        20.1 * v + u * (1.1 + 1.99 * layer) * (front ? -1 : 1),
      )
    }
    const base = page(0)
    wing.line("heel", "gold", [pin, base(.67, front ? .91 : .08)], .86)
    wing.line("spar", "edge", [center(0, 2.65, 7.33), base(.79, .64)], .85)
    for (const [i, k] of [0, .36, 1].entries()) {
      const sheet = page(k)
      const line = (v: number) => seq(18, u => sheet(u, v))
      wing.strip("sheet-" + i, ["verso", "recto", "parchment"][i], line(0), line(1))
      wing.line("seam-" + i, i ? "recto" : "edge", line(0), .84)
      wing.line("fore-" + i, i ? "parchment" : "edge", [sheet(1, 0), sheet(1, 1)], .81)
    }
    // 全书只留几行浅墨，书角接近太阳的地方留白。
    const upper = page(1)
    for (let i = 0; i < 4; i++) {
      const v = .24 + i * .16
      const begin = i === 3 ? .33 : .22, end = .62 + grain(s, i + hand, 108) * .19
      wing.line("type-" + i, "inkwash", seq(11, t => {
        const [x, y, z] = upper(mix(begin, end, t), v)
        return [x, y + .51, z]
      }), .67)
    }
    wing.line("rubric", "edge", [upper(.13, .08), upper(.13, .91)], .79)
  }
  g.line("bookmark", "cord", [
    center(0, 6.3, 15), center(0, 1.88, 3.4), center(-1.23, -.14, -.71),
    center(-3.14, -2.31, .4), center(-6.66, -3.67, .7), center(-8.54, -2.8, -.23),
  ], .86, true)
}

// 银燕和她的航迹从两次翻页之间穿过。过了机尾，最后几张移到另一侧，给临空的小屋让窗。
export function leaves(g: Joinery): void {
  folio(g.group("harbor"), 460, 1, .77, .31)
  folio(g.group("morning"), 518, 1, .99, .57)
  folio(g.group("shore"), 586, 1, 1.13, .95)
  folio(g.group("bend"), 895, 1, .8, .59)
  folio(g.group("across"), 944, -1, .93, -.84)
  folio(g.group("speed"), 1008, -1, 1.09, .77)
  folio(g.group("noon"), 1075, -1, .94, -.73)
  folio(g.group("wing"), 1318, -1, .83, -.58)
  folio(g.group("flight"), 1382, -1, 1.07, .92)
  folio(g.group("wind"), 1454, 1, .89, -.73)
  folio(g.group("turn"), 1572, 1, .74, .47)
}
