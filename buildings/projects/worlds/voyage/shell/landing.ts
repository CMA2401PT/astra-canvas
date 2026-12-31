import type { Fill, Part, Point } from "astra-canvas"
import { abs, cos, sin, hypot, floor, min, max, round, degree, tau, circle, group, trace, disk, cord,
  cells, globe, plus, box } from "./loom.ts"
import { zenith, porch } from "./stars.ts"

const edge = (a: number) => 40.1 + 1.32 * sin(6 * a - 0.31) + 0.7 * cos(9 * a) + 0.53 * sin(17 * a)
const coast = (a: number, d: number, h: number): Point =>
  [-0.5 + (edge(a) + d) * cos(a), h, (edge(a) + d) * sin(a) * 0.975]
const tide = (x: number, z: number) => [Math.atan2(z / 0.975, x + 0.5), hypot(x + 0.5, z / 0.975)] as const

/** 石壁沿原生礁缘收进，再向外挑一格做滴水檐。潮门按弧长等分。 */
export const quay: Fill = {
  name: "避风潮门", preview: "chalk",
  apply({ local: [x, Y, z], random }) {
    const y = floor(Y), [a, r] = tide(x, z)
    const d = edge(a) - r
    if (y === 6) {
      if (d < -0.9) return
      const east = abs(z - 10.5)
      if (x > 14 && east < 3.6) {
        if (east > 2.5) return "brass"
        if (east < 0.5 && x < 32 && floor(x) % 4 === 0) return "gilt"
        return x % 3 < 1 ? "sea" : "tile"
      }
      const lane = hypot(x - 7.5, z - 0.5)
      if (d < 0) return "dune"
      if (d < 1.4) return "chalk"
      if (d < 2) return "shell"
      if (lane > 33 && lane < 34.3) return "brass"
      if (lane > 31 && lane < 33) return floor(a * 27) % 2 ? "ivory" : "dune"
      if (lane < 27 && lane > 26) return "shell"
      return random(11) < 0.27 ? "ivory" : "chalk"
    }
    if (d < (y === 5 ? -1.05 : y === 0 ? -0.25 : 0)) return
    const cut = abs(sin(12 * a)) * 3.4
    if (d < 2.6 && cut < 1.82 && y < 4.5 - 0.43 * cut ** 2 && y > 0) {
      if (d > 1.55) return cut < 0.55 ? "umber" : y === 3 ? "honey" : "amber"
      return
    }
    if (y === 5) return "ivory"
    if (d < 1 && cut < 2.33 && y < 5 - 0.41 * cut ** 2) return "dune"
    if (y === 0) return "basalt"
    if (d > 3 && y < 5) return
    if (y === 1) return random() < 0.27 ? "reef" : "slate"
    const vein = floor(abs(1.2 * x + 2 * z)) % 4
    return vein === 0 || random() < 0.23 ? "shade" : "shell"
  },
}

export const fern: Fill = {
  name: "雏菊与海芙蓉", preview: "leaf",
  apply({ random, uvw: [, y] }) {
    if (y > 0.5 && random(3) < 0.135) return random(4) > 0.6 ? "hibiscus" : "flower"
    if (y > 0.76 && random(5) < 0.15) return
    if (y > 0.75 && random(7) < 0.51) return "sprout"
    return y + random(8) < 0.89 ? "green" : "leaf"
  },
}

// 岩缝里的小灯。点亮时仍留下暖铜的上下压片。
function toeLight(id: string, p: Point, height: number) {
  const up = (h: number) => plus(p, [0, h, 0])
  return group(id, "潮标灯", [
    disk("foot", "dune", up(0.5), 1.21, 1),
    cord("post", "umber", [up(0.9), up(height)], 0.75),
    disk("skirt", "brass", up(height - 0.2), 1.22, 1),
    disk("core", "flame", up(height + 1), 0.89, 1.9),
    disk("cap", "bronze", up(height + 2.25), 1.4, 1.25, 0.65),
    globe("knob", "gilt", up(height + 3.1), [0.73, 0.69, 0.73]),
  ])
}

export function island() {
  const shore: Part[] = [disk("cliff", "quay", [-0.5, 3.5, 0], 43.2, 7)]
  // 造型及花色固定，不受收到的星图种子影响。
  for (let i = 0; i < 72; i++) {
    const a = ((i + 0.34) / 72) * tau
    if (a > 0.02 && a < 0.46) continue
    const shell = min(0.97, 0.46 + 0.38 * cos(i * 2.8) + 0.13 * sin(i * 13.2))
    const p = coast(a, 0.87, 0)
    const depth = round(2 + shell * 4.2)
    const x = min(42, floor(p[0])), z = min(39, max(-40, floor(p[2])))
    const w = round(1.2 + 0.75 * sin(i * 1.31))
    shore.push(cells("stone-" + i, ["slate", "reef", "shade", "slate", "shell"][i % 5], x - w, 0, z - 1, min(44, x + w), depth - 1, z + 1))
    if (i % 4 === 1) shore.push(cells("quartz-" + i, "foam", x, 1, z + 2))
    if (i % 3 !== 0 && depth >= 4) {
      shore.push(globe("tuft-" + i, "fern", [x + 0.5, depth + 0.22, z + 0.5], [1.75, 1.12, 1.66]))
    }
  }
  const flowers = [35, 57, 78, 112, 123, 129, 147, 163, 188, 208, 242, 271, 303, 333]
  for (const d of flowers) {
    const a = d * degree, b = 0.097
    shore.push(cord("bed-" + d, "dune", trace(7, q => coast(a + b * (2 * q - 1), -1.32, 7.32)), 1.35))
    for (let i = 0; i < 4; i++) {
      const p = coast(a + b * (2 * i / 3 - 1), -1, 7.97 + sin(i + d * 0.13) * 0.64)
      shore.push(globe("aster-" + d + "-" + i, "fern", p, [2.15, 1.4 + 0.37 * sin(i), 2.28]))
    }
  }
  for (const a of [29, 62, 87, 116, 214, 251, 288, 320]) {
    shore.push(toeLight("lamp-" + a, coast(a * degree, -1.9, 7), 2.64))
  }
  return { ...group("islet", "潮生白礁", shore), seed: 134 }
}

export function landing() {
  const land: Part[] = []
  land.push(
    cells("deck", "oak", 36, 5, 4, 45, 5, 16),
    cells("west", "dune", 35, 6, 4, 45, 6, 6),
    cells("east", "dune", 35, 6, 14, 45, 6, 16),
    cells("tiles", "sea", 34, 6, 7, 45, 6, 13),
  )
  for (let x = 34; x <= 45; x++) {
    for (const z of [7, 13]) land.push(cells("band-" + x + "-" + z, x % 4 === 1 ? "gilt" : "brass", x, 6, z))
    if (x % 3) land.push(cells("path-" + x, "tile", x, 6, 8, x, 6, 12))
  }
  for (const z of [5, 15]) {
    land.push(cells("rail-" + z, "brass", 37, 8, z, 44, 8, z))
    for (const x of [39, 44]) {
      land.push(cells("foot-" + x + "-" + z, "wood", x - 1, 0, z - 1, x + 1, 6, z + 1))
      land.push(cells("pier-" + x + "-" + z, "ivory", x, 6, z, x, 9, z))
      land.push(cells("keel-" + x + "-" + z, "brass", x - 1, 2, z - 1, x + 1, 2, z + 1))
      land.push(cells("crown-" + x + "-" + z, "gilt", x, 10, z))
    }
    land.push(toeLight("lantern-" + z, [44.5, 7, z + 0.5], 3.33))
  }
  // 低拱两侧是港湾柜，给习惯在星室里不带纸笔的人放下手里的灯。
  for (const side of [1, -1]) {
    const z = 10.5 + side * 5.85
    land.push(disk("foot-" + side, "dune", [29.5, 7.5, z], 2.1, 1))
    land.push(disk("shaft-" + side, "patina", [29.5, 11.9, z], 1.19, 8))
    land.push(disk("ridge-" + side, "gilt", [29.5, 15.25, z], 1.79, 1.3))
    land.push(disk("lamp-" + side, "honey", [29.5, 16.67, z], 1.29, 1.8))
    land.push(disk("tip-" + side, "bronze", [29.5, 18.23, z], 1.38, 1.53, 0.44))
  }
  const arch = (u: number, x: number, r: number): Point => [x, 14.4 + r * 0.85 * sin(Math.PI * u), 10.5 + r * cos(Math.PI * u)]
  land.push(cord("arc", "ivory", trace(26, t => arch(t, 29.5, 5.88)), 1.5))
  land.push(cord("fine", "brass", trace(26, t => arch(t, 30.84, 5.98)), 0.68))
  land.push(cord("fine-2", "gilt", trace(26, t => arch(t, 30.42, 4.72)), 0.68))
  land.push(cord("lanyard", "umber", [[29.5, 15.5, 10.5], [29.5, 18.6, 10.5]], 0.5))
  land.push(globe("star", "flame", [29.5, 15.26, 10.5], [1.32, 1.66, 1.32]))
  return group("pier", "东码头 · 丝槎门", land)
}

// 蓝色圆厅外圈的灯龛顺弧排列。成片的暖色透窗只在朝海的一侧出现。
export function niches() {
  const port: Part[] = []
  const at = (a: number, r: number, h: number) => circle([zenith[0], h, zenith[2]], r, a)
  // 第十二跨让给上层梯道。
  for (let i = 1; i < 12; i++) {
    const a = porch + i * tau / 13
    const local: Part[] = []
    const seat = at(a, 21.8, 7)
    local.push(box("stone", "shell", [0, 0.75, 0], [1.6, 1.5, 8]))
    local.push(box("lit", i % 2 ? "amber" : "window", [0, 4.7, 0], [0.74, 6.4, 4.64]))
    for (const d of [-2, 0, 2]) local.push(box("bar-" + d, "umber", [0.52, 4.68, d], [1.42, 6, 1.1]))
    local.push(box("cross", "brass", [0.62, 6.6, 0], [1.1, 1, 5]))
    for (const z of [-3, 3]) {
      local.push(disk("column-" + z, "chalk", [0, 4.5, z], 1.04, 8))
      local.push(disk("capital-" + z, "brass", [0, 8.5, z], 1.3, 1))
    }
    local.push(cord("arch", "dune", trace(14, t => [0, 8 + 2.72 * sin(Math.PI * t), 3 * cos(Math.PI * t)]), 1.42))
    local.push(cord("edge", "china", trace(14, t => [1.1, 8 + 2.76 * sin(Math.PI * t), 3 * cos(Math.PI * t)]), 0.64))
    local.push(globe("bead", "honey", [1, 10.72, 0], [1.14, 1.2, 1.2]))
    port.push({ ...group("wall-" + i, "锚灯窗", local), transform: { translate: seat, rotate: -a / degree } })
  }
  return group("porcelain-harbor", "泊灯小窗", port)
}
