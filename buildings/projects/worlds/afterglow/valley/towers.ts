import type { Fill, Part, Point } from "astra-canvas"
import { Joinery, grain, tau } from "@/shared/lib/joinery.ts"
import { campanile, lighthouse } from "./quarter.ts"

const landing = 96
// 站在灯室东侧的一级青铜矮台上，远处的书城和航线刚好越过栏杆。
export const lightDeck: Point = [lighthouse[0] + 14, lighthouse[1] + landing + 1, lighthouse[2] + 5]
export const clockDeck: Point = [campanile[0], campanile[1] + 48, campanile[2] + 10]

/** 灯室下的六圈螺旋梯在同一方位收尾。最上层在北侧留洞，最后几步有足够的净空。 */
function stair(
  x: number,
  y: number,
  z: number,
  radius: number,
  height: number,
): string | undefined {
  const angle = (Math.atan2(x, -z) + tau) % tau
  const turn = Math.floor(angle / tau * 16)
  const r = Math.hypot(x, z)
  if (y < height - 1) {
    if (r < 2.5) return y % 4 === 2 ? "amber" : y % 2 ? "bronze" : "oak"
    if (r > radius) return
    const t = (y + 1 - turn + 16) % 16
    if (!t) return r > radius - 1 ? "gold" : turn % 2 ? "ashwood" : "umber"
    if (t === 1 && r > radius - 1 && turn % 2 === 0) return "brassRail"
  } else if (y === height - 1 && r <= radius && turn < 12) {
    return r < 2.5 ? "gold" : "umber"
  }
}

function glassHouse(x: number, y: number, z: number): string | undefined {
  const r = Math.hypot(x, z), spokes = Math.abs(Math.sin(6 * Math.atan2(x, z)))
  if (y < 0) return
  if (r >= 14 && r < 15.25 && y <= 2) {
    if (z > 3 && x >= -5) return y === 0 ? "green" : undefined
    return y === 0 ? "night" : spokes < .28 ? "gold" : "brassRail"
  }
  if (y <= 13) {
    if (r < 4.42 && y < 3) return y === 2 ? "gold" : "green"
    if (r < 6.5 && y === 12) return "amber"
    if (r < 5.7 && y > 2) return r > 5.2 && y % 3 === 1 ? "honey" : "flame"
    if (r > 8.55 && r < 9.84) {
      if (z > 0 && Math.abs(x) <= 2 && y <= 4) return
      if (y <= 1 || y > 10) return y === 1 || y === 11 ? "gold" : "copper"
      if (spokes < .39) return "bronze"
      if (y === 2 || y === 10) return "edge"
      return "prism"
    }
    if (r >= 9 && r < 11 && y === 13) return "gold"
    return
  }
  if (y === 14 && r < 11.55) return "glaze"
  const t = (y - 14) / 10, shell = Math.sqrt(Math.max(0, 1 - t * t)) * 9.86
  if (t <= 1 && r < shell + .64 && (r >= shell - 2.41 || y > 22)) {
    if (y === 15 || spokes < .31) return "gold"
    return spokes > .78 ? "green" : "verdigris"
  }
  if (r < 2.1 && y >= 23 && y < 27) return y === 25 ? "amber" : "gold"
  if (!r && y >= 27 && y <= 34) return y === 34 ? "flame" : "copper"
}

/** 白石灯塔沿海风收分。青铜色过梁和小拱窗在四个方向轮流出现。 */
export const light: Fill = {
  name: "回海 · 白石灯塔", preview: "chalk",
  apply({ local: [xx, yy, zz] }) {
    const x = Math.floor(xx), z = Math.floor(zz), y = Math.floor(yy)
    const r = Math.hypot(x, z), a = Math.atan2(x, z)
    if (y < 0) {
      if (r >= 19.8) return
      if (y < -2 && r < 17) return
      return y < -4 ? "rock1" : y === -3 ? "gold" : r > 18.25 ? "chalk" : "stone"
    }
    if (y >= landing) return glassHouse(x, y - landing, z)
    if (r < 7) return stair(x, y, z, 7, landing)
    const wall = 14.9 - y * .063
    const rib = Math.abs(Math.sin(6 * a))
    const outer = r - wall
    if (y > landing - 6) {
      if (y === landing - 1 && r < 15.37) return r > 13.5 ? "gold" : "silk"
      if (y === landing - 2 && r < 15.37) return "green"
      if (y === landing - 3 && r < 14.82) return rib < .64 ? "stone" : "night"
      if (y === landing - 4 && r < 14.28) return "copper"
    }
    if (y > 81 && r > 8) {
      if (rib < .48 && outer < .65 * (y - 81)) return outer > .65 * (y - 82.4) ? "gold" : "chalk"
      if (outer < (y - 81) * .32) return "stone"
    }
    const jamb = Math.abs(x), lintel = Math.hypot(jamb, Math.max(0, y - 4))
    if (z < 0 && outer < 2.5 && lintel <= 4.2) {
      if (lintel < 3.1) return
      return outer >= 1.2 ? "gold" : "oak"
    }
    if (y <= 4 && outer <= 1.66 && outer > -2.4) return y === 4 ? "copper" : y === 3 ? "silk" : "stone"
    if ((y === 10 || y === 11 || y === 79 || y === 80 || y === 81) && outer < 1.21 && outer > -2.2) {
      return y % 2 ? "green" : "gold"
    }
    const t = (y + 1) % 16
    const shift = Math.floor((y + 1) / 16) % 2 ? Math.PI / 4 : 0
    const offset = Math.abs(Math.sin(2 * (a + shift))) * wall * .5
    const arch = Math.hypot(offset, Math.max(0, t - 6))
    if (y >= 14 && y <= 78 && t >= 2 && arch < 2.58 && outer > -2.1 && outer < 1.25) {
      if (t === 2) return "copper"
      if (arch > 1.42) return outer < -.8 ? "chalk" : "stone"
      if (outer < 0) return t % 5 === 0 ? "gold" : "amber"
      return
    }
    if (outer >= .68 || outer < -1.64) return
    if (outer > .12) return
    if (y > 11 && y < 79 && rib < .25) return "porcelain"
    return grain(x, z, Math.floor(y / 2)) < .18 ? "silk" : "chalk"
  },
}

/** 四面表盘共用同一对指针。分针指向十二，时针与它重合的地方嵌了金星。 */
function midnight(t: number, h: number): string {
  const r = Math.hypot(t, h)
  if (r > 6.65) return "chalk"
  if (r > 5.33) return "gold"
  const angle = Math.atan2(t, h)
  if (r > 4 && Math.abs(Math.sin(6 * angle)) < .41) return "bronze"
  if (!t && h >= 0) return h === 0 ? "gold" : "ink"
  return r > 4.75 ? "amber" : "flame"
}

export const belfry: Fill = {
  name: "山上敲钟的人", preview: "silk",
  apply({ local: [xx, yy, zz] }) {
    const x = Math.floor(xx), z = Math.floor(zz), y = Math.floor(yy)
    const d = Math.max(Math.abs(x), Math.abs(z)), side = Math.min(Math.abs(x), Math.abs(z))
    const r = Math.hypot(x, z)
    if (y < 0) return d > 11 || (d < 8 && y < -1) ? undefined : y === -2 ? "copper" : "stone"
    if (y < 48) {
      if (r < 6) return stair(x, y, z, 6, 48)
      if (d <= 11 && y > 46) return "chalk"
      if (d > 10) return
      const bay = Math.hypot(side, Math.max(0, y - 6))
      if (bay < 4) return
      if (bay < 5.2) return d === 10 ? "gold" : "stone"
      if (y < 3 || y === 14 || y === 29 || y === 44 || y >= 45) {
        if (d < 7 && y < 45) return
        return y === 14 || y === 29 || y === 45 ? "gold" : y === 46 ? "green" : "stone"
      }
      if (y > 29 && y < 44 && side < 7 && d >= 8) return midnight(Math.abs(x) > Math.abs(z) ? z : x, y - 37)
      const pane = Math.hypot(Math.abs(side - 3), Math.max(0, y - 23))
      if (y >= 17 && pane < 2.2 && d >= 8) {
        if (pane < 1.25) return d < 10 ? "amber" : undefined
        return "glaze"
      }
      if (side >= 7) return y % 4 === 1 ? "silk" : "chalk"
      if (d < 8 || d > 9) return
      return d === 9 ? "apricot" : "silk"
    }
    if (y < 66) {
      const arch = Math.hypot(side, Math.max(0, y - 58))
      if (d === 11 && y < 50) {
        if (z > 0 && side < 7) return y === 48 ? "clear" : undefined
        return "brassRail"
      }
      if (arch >= 6.35 && d >= 6 && d <= 9) return arch > 7.5 ? "chalk" : "gold"
      if (y === 65 && d < 8) return "oak"
      if (r < 1.25 && y > 49) return y === 50 || y === 51 ? "gold" : "iron"
      const bell = 5.3 - Math.sqrt(Math.max(0, (y - 52))) * .95
      if (y >= 52 && y <= 62 && r <= bell && r > bell - 1.64) return y === 52 || y === 55 ? "edge" : "copper"
      if (y === 62 && r < 3) return "gold"
      return
    }
    if (y <= 68 && d <= 10) return y === 67 ? "glaze" : "gold"
    const h = y - 68, octagon = Math.max(d, .74 * (Math.abs(x) + Math.abs(z)))
    const scale = 9.6 * (1 - h / 17) ** 2
    if (h <= 16 && octagon <= scale + 1.1) {
      if (octagon < scale - 2.3) return
      return side === 0 || side === d ? "gold" : side === 1 ? "jade" : "green"
    }
    if (!r && h <= 20) return h === 20 ? "flame" : "gold"
  },
}

/** 旗面随风舒展。中间金线在飘带分叉处收回，避开灯塔尖顶。 */
function pennant(p: Joinery): void {
  for (let i = 1; i <= 16; i++) {
    const z = Math.round(1.5 * Math.sin(i / 3))
    const y = 129 - Math.round(1.3 * Math.sin(i / 4) + .16 * i)
    p.span("banner-" + i, i % 6 ? "velvet" : "lacquer", i, y - 3, z, i, y, z)
    if (i < 12) p.span("stitch-" + i, "edge", i, y - 1, z)
    if (i > 13) p.span("cut-" + i, "air", i, y - 1, z, i, y - 2, z)
  }
}

export function towers(): Part {
  const monument = new Joinery()
  const group = monument.group("signals", undefined, "午夜的钟与海灯")
  const coast = group.group("light", { translate: lighthouse })
  coast.box("watch", "light", [.5, 60, .5], [41, 144, 41])
  pennant(coast)
  const bell = group.group("bell", { translate: campanile })
  bell.box("belfry", "belfry", [.5, 42, .5], [23, 94, 23])
  return monument.parts[0]
}
