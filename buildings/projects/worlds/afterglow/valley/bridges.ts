import type { Fill, Part, Point } from "astra-canvas"
import { Joinery, beacon, clamp, mix, seq } from "@/shared/lib/joinery.ts"
import { hillside, index, survey } from "./relief.ts"
import { groundPath, highPath } from "./site.ts"

interface Walkway {
  points: Point[]
  width: number
  name: string
}
const paths: Walkway[] = [
  { name: "pier", points: groundPath, width: 5.45 },
  { name: "rise", points: highPath, width: 4.5 },
]

/** 将平台和支线合成同一张桥面。各处都由最近的中心线给出步高，交叉口不留栏杆。 */
function paving(x: number, y: number, z: number): string | undefined {
  if (x > 202 || x < 43 && z > 61 || x < 38 && z < -151) return
  let edge = -Infinity, centre = 0, s = 0, h = 0
  for (const path of paths) {
    const p = survey(path.points, x, z)
    const lip = path.width - p.distance
    if (lip > edge) {
      edge = lip
      centre = p.distance
      s = p.along
      h = Math.round(p.height)
    }
  }
  if (edge < 0) return
  const at = y - h
  if (at < -3 || at >= 2) return
  const seam = Math.floor(s) % 6
  if (at === -3) return edge < .8 ? "gold" : "night"
  if (at === -2) return edge < 1 ? "chalk" : "oak"
  const open = x < 51 && z < -156 || x < 57 && z > 64 || x > 196 || x < 79 && x > 65 && z > 45 && z < 70
  if (at === -1) {
    if (edge < .91) return "gold"
    if (edge < 1.83) return "stone"
    if (centre < .66 && seam === 0) return "amber"
    return seam === 0 ? "oak" : seam === 1 ? "ashwood" : "umber"
  }
  if (edge < .9 && !open) {
    if (at === 0) return "green"
    return seam === 0 ? "gold" : "brassRail"
  }
  if (x < 80 && z < -47 && z > -64 && at >= 0) return "air"
}

export const pathFill: Fill = {
  name: "金线引路",
  preview: "ashwood",
  apply({ local: [x, y, z] }) {
    return paving(Math.floor(x), Math.floor(y), Math.floor(z))
  },
}

/** 足尺拱跨的起讫点取自桥面路径，联系梁与石柱在同一条弦上。 */
function span(j: Joinery, from: Point, to: Point): void {
  const [x0, y0, z0] = from, [x1, y1, z1] = to
  const dx = x1 - x0, dz = z1 - z0, d = Math.hypot(dx, dz)
  const ground = hillside().height
  const h0 = y0 - Math.max(0, ground[index(x0, z0)])
  const h1 = y1 - Math.max(0, ground[index(x1, z1)])
  const arcHeight = clamp(Math.min(h0, h1, d * .55) - 3, 3, 14)
  for (const side of [-1, 1]) {
    const bridge = j.group("arch-" + side)
    const column = bridge.group("foot", { translate: [x0 + .5 + 2.66 * dz * side / d, 0, z0 + .5 - 2.66 * dx * side / d] })
    const base = Math.max(-2, y0 - h0 - 5)
    const height = y0 - base - 2
    column.cylinder("stone", "stone", [0, base + height / 2, 0], 2.53, height, 1.58)
    column.cylinder("heel", "night", [0, base + 2.5, 0], 2.88, 5)
    column.cylinder("band", "gold", [0, base + 5, 0], 2.65, 1.46)
    column.cylinder("bracket", "glaze", [0, y0 - 4.1, 0], 2.06, 3.2, 2.62)
    for (let y = base + 14; y < y0 - 7; y += 14) {
      column.cylinder("ring-" + y, "night", [0, y, 0], 2.75, 2.3)
      column.cylinder("foil-" + y, "gold", [0, y + 1, 0], 2.45, 1.16)
      column.cylinder("pipe-" + y, "jade", [0, y - 1.2, 0], 2.4, 1.49)
    }
    const curve = (t: number, drop: number): Point => [
      mix(x0, x1, t) + .5 + 2.66 * dz * side / d,
      mix(y0, y1, t) - 3.4 - arcHeight * (1 - Math.sqrt(4 * t * (1 - t))) + drop,
      mix(z0, z1, t) + .5 - 2.66 * dx * side / d,
    ]
    bridge.line("rib", "stone", seq(28, t => curve(t, 0)), 1.47)
    bridge.line("trace", "copper", seq(28, t => curve(t, -1.42)), .86)
    for (let k = 1; k < 8; k++) {
      const t = k / 8
      const [x, , z] = curve(t, 0)
      bridge.line("bar-" + k, "silk", [curve(t, -1), [x, mix(y0, y1, t) - 2, z]], .83)
    }
  }
  if (h0 > 16 && h1 > 16) {
    const p: Point = [(x0 + x1 + 1) / 2, (y0 + y1) / 2 - 7.5, (z0 + z1 + 1) / 2]
    const lantern = j.group("lamp", { translate: p })
    lantern.box("chain", "bronze", [0, 2, 0], [1.4, 5.8, 1.4])
    lantern.box("hood", "gold", [0, 0, 0], [2.7, 1.36, 2.7])
    lantern.box("light", "amber", [0, -1.7, 0], [2.28, 2.57, 2.28])
    lantern.box("base", "iron", [0, -3, 0], [2.63, 1.23, 2.63])
  }
}

function lamps(j: Joinery, path: Walkway): void {
  for (let i = 1; i < path.points.length - 1; i++) {
    const [x, y, z] = path.points[i], [a, , b] = path.points[i - 1], [u, , v] = path.points[i + 1]
    if (x < 58 || z > -68 && z < -49 || z === 76) continue
    const d = Math.hypot(u - a, v - b)
    for (const side of [-1, 1]) {
      const l = side * (path.width - .67)
      const g = j.group("lamps-" + i + "-" + side, {
        translate: [Math.round(x + l * (v - b) / d) + .5, y - 1, Math.round(z - l * (u - a) / d) + .5],
      })
      g.box("base", "glaze", [0, 1.1, 0], [2.6, 2.4, 2.6])
      g.box("cap", "gold", [0, 2.5, 0], [2.2, 1, 2.2])
      beacon(g, "lamp", [0, 1, 0], true)
    }
  }
}

export function viaduct(): Part[] {
  const j = new Joinery()
  const stone = j.group("viaduct", undefined, "沿山花桥")
  for (const path of paths) {
    const pier = stone.group(path.name)
    for (let i = 1; i < path.points.length; i++) {
      const a = path.points[i - 1], b = path.points[i]
      if (Math.hypot(b[0] - a[0], b[2] - a[2]) < 10) continue
      span(pier.group("bay-" + i), a, b)
    }
    lamps(pier, path)
  }
  // 逐小地块求桥面最高、最低处，斜梯下的山谷不参与桥面采样。
  const plank = j.group("path", undefined, "雪线阶梯")
  for (let x = 32; x < 203; x += 12) for (let z = -168; z < 101; z += 12) {
    let top = -Infinity, base = Infinity
    for (const path of paths) {
      const p = survey(path.points, x + 5.5, z + 5.5)
      if (p.distance > path.width + 9) continue
      base = Math.min(base, Math.floor(p.height) - 11)
      top = Math.max(top, Math.ceil(p.height) + 10)
    }
    if (top < base) continue
    const px = Math.min(x + 12, 203)
    plank.box("deck-" + x + "-" + z, "pathPlank", [(x + px) / 2, (base + top) / 2, z + 6], [px - x, top - base, 12])
  }
  return j.parts
}
