import type { Fills, Point } from "astra-canvas"
import { Joinery, seq, tau } from "@/shared/lib/joinery.ts"

const { sin, cos, hypot, atan2, PI } = Math

export const sun: Point = [0, 83.5, 31]
export const heliostat: Fills = {
  filament: {
    name: "金色的光球层",
    preview: "beam",
    apply({ local: [x, y, z], random }) {
      const rim = hypot(x, y, z)
      if (rim < 12) return
      const a = atan2(y, x), b = atan2(z, hypot(x, y))
      const v = sin(a * 5 + 3.4 * sin(b * 6.1)) + cos(b * 15 - a * 1.7) + random() * 0.72
      if (v < -0.84) return "fire"
      return v < 0.39 ? "honey" : "beam"
    },
  },
  home: {
    name: "掌心的蓝点",
    preview: "blue",
    apply({ local: [x, y, z] }) {
      if (y > 4 || y < -4 || cos(y * 2.4 + x * 0.5) + sin(z * 1.4) > 1.5) return "white"
      if (sin(x * 0.9 - y * 0.7) + sin(z) > 0.54) return y > 0 ? "mint" : "jade"
      return y + z > 0 ? "blue" : "indigo"
    },
  },
}

/** 每根铜圈都能从侧面绕过去看。黄道圈留出第二十五格，给第一次坐到窗边的人。 */
export function orrery(library: Joinery): void {
  const g = library.group("orrery", { translate: sun }, "由书页推演的太阳")
  const meridian = (r: number, n: number): Point[] =>
    seq(128, t => [r * sin(t * tau), r * cos(t * tau), n])
  const ecliptic = (r: number, y: number): Point[] =>
    seq(128, t => [r * sin(t * tau), y, r * cos(t * tau)])

  // 两侧悬索分担重量，避开正面透过拱券看到的日心。
  for (const side of [-1, 1]) {
    const cradle = g.group("cradle-" + side, { scale: [side, 1, 1] })
    cradle.line("chain", "brass", [[60, 65, -3], [60, 11, -3]])
    cradle.line("bow", "brass", seq(42, t => [60 * cos(PI / 2 * t), 10 - 53 * sin(PI / 2 * t), -3]), 1.01)
    cradle.line("edge", "gold", seq(42, t => [62 * cos(PI / 2 * t), 10 - 55 * sin(PI / 2 * t), -3]))
    cradle.oval("pin", "beam", [60, 10, -3], [2.6, 2.6, 2.6])
  }
  g.line("axis", "gold", [[0, -44, -3], [0, 67, -3]], 1)
  g.cylinder("pendant", "brass", [0, -43.5, -3], 2.5, 5, 1.67)
  g.oval("ember", "beam", [0, -47, -3], [1.74, 2.4, 1.7])
  g.cylinder("mount", "bronze", [0, 57, -3], 1.2, 17, 4.7)
  g.cylinder("cuff", "gold", [0, 49, -3], 3.5, 2)
  g.oval("lock", "beam", [0, 44, -3], [2, 3.27, 2])
  g.line("great-circle", "brass", meridian(42, -3), 1.12)
  g.line("corona", "gold", meridian(43.7, -3))
  for (let i = 0; i < 36; i++) {
    const a = i * tau / 36
    const r = i % 3 === 0 ? 46.5 : 44.3
    g.line("mark-" + i, i % 3 === 0 ? "beam" : "brass",
      [[41 * sin(a), 41 * cos(a), -3], [r * sin(a), r * cos(a), -3]])
  }

  const declination = g.group("declination", { rotate: [2, 37, -23.4] })
  declination.line("ring", "gold", meridian(34, 0), 1.13)
  declination.line("minute", "brass", meridian(31.9, 0))
  declination.line("poles", "gold", [[0, -34, 0], [0, 34, 0]])
  for (const side of [-1, 1]) {
    declination.oval("screw-" + side, "beam", [0, 34 * side, 0], [2.3, 2.3, 2.3])
  }

  const band = g.group("day", { rotate: [9, 0, 19] })
  band.line("hoop", "brass", ecliptic(54, 0), 1.12)
  band.line("gilded", "gold", ecliptic(55.8, 0))
  band.line("glint", "beam", ecliptic(54, 0.9))
  for (let i = 0; i < 25; i++) {
    const a = (i + 0.35) * tau / 25
    const spot: Point = [54 * sin(a), 0, 54 * cos(a)]
    const bead = band.group("hour-" + i, { translate: spot })
    bead.oval("stub", "brass", [0, 0, 0], [1.5, 2.2, 1.5])
    if (i === 4) {
      bead.oval("earth", "home", [0, 0, 0], [5.7, 5.7, 5.7])
      const orbit = bead.group("moon", { rotate: [-32, 15, -8] })
      orbit.line("arm", "brass", [[4, 0, 0], [10, 0, 0]])
      orbit.line("orbit", "gold", ecliptic(10, 0))
      orbit.oval("satellite", "white", [10, 0, 0], [2, 2.1, 2.1])
    } else if (i === 19) {
      bead.oval("dawn", "honey", [0, 0, 0], [4.7, 4.7, 4.7])
      const planet = bead.group("saturn", { rotate: [23, 12, -43] })
      planet.line("arm", "brass", [[-8, 0, 0], [8, 0, 0]])
      planet.line("belt", "gold", ecliptic(7, 0))
      planet.line("belt-edge", "gold", ecliptic(8.3, 0))
    } else if (i === 24) {
      bead.oval("ball", "scarlet", [0, 0, 0], [2.9, 2.9, 2.9])
      bead.box("fleck", "beam", [-1, 1, 2], [1.5, 1.5, 1.5])
    } else {
      bead.oval("hour", i % 5 ? "beam" : "star", [0, 1, 0], [1.55, 1.7, 1.55])
    }
  }
  const almanac = g.group("year", { rotate: [26, 0, -17] })
  almanac.line("round", "gold", ecliptic(46, 0))
  almanac.oval("pearl", "beam", [-34, 0, 31], [3.9, 3.9, 3.9])
  almanac.oval("jade", "jade", [34, 0, -31], [3.9, 3.9, 3.9])
  // 末一级灯丝和辐条围住球体，保留中心一块完整的暖色。
  g.line("aureole", "honey", meridian(18.7, 0))
  for (let i = 0; i < 24; i++) {
    const a = i * tau / 24
    const p = (r: number): Point => [r * sin(a), r * cos(a), 0]
    g.line("spoke-" + i, i % 2 ? "gold" : "beam", [p(14), p(i % 2 ? 20 : 23)])
  }
  g.oval("sun", "filament", [0, 0, 0], [14.7, 14.7, 14.7])
}
