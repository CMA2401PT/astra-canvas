import type { Fills, Point } from "astra-canvas"
import { Joinery, seq, tau } from "@/shared/lib/joinery.ts"
import { skylight } from "./skylight.ts"

const { abs, atan2, cos, floor, hypot, PI, round, sin } = Math
const top = 169
const domeRise = 65
const domeRadius = 85

/** 沿同一半径放栏杆、檐口和圆顶的起脚，避免斜向出现缝隙。 */
export function band(
  group: Joinery, id: string, color: string, r: number, y: number, thickness: number, height: number,
): void {
  const n = Math.max(28, Math.ceil(r * 1.4))
  const rim = (radius: number): Point[] => seq(n, t => [radius * sin(tau * t), y, radius * cos(tau * t)])
  group.strip(id, color, rim(r - thickness / 2), rim(r + thickness / 2), height)
}

export const envelope: Fills = {
  ceiling: {
    name: "书墙顶的暗蓝拱肩",
    preview: "deep",
    apply({ local: [x, , z] }) {
      const r = hypot(x, z + 9)
      if (r < 72 || hypot(x, Math.min(z, 0)) > 99) return
      if (r < 74) return "gold"
      if (r > 85) return abs(x) % 7 === 0 ? "ash" : "sand"
      return "night"
    },
  },
  crown: {
    name: "穹顶内的星图与穹顶外的赤陶",
    preview: "terra",
    apply({ local: [x, y, z], random }) {
      const r = hypot(x, z)
      const a = atan2(x, z)
      const t = atan2(y / domeRise, r / domeRadius)
      const outside = hypot(r / domeRadius, y / domeRise) >= 0.995
      if (!outside) {
        const ray = abs(sin(6 * a)) * r
        if (ray < 5 || abs(t - 0.29) < 0.012 || abs(t - 1.04) < 0.014) return "brass"
        if (random(4) > 0.99) return "beam"
        return cos(24 * a) * sin(12 * t) > 0.57 ? "indigo" : "night"
      }
      const standingSeam = abs(sin(24 * a)) * r
      const roll = sin(30 * t + 0.3 * cos(24 * a))
      if (standingSeam < 15) return roll > 0.85 ? "brass" : "bronze"
      if (roll > 0.95 || y < 3) return "copper"
      const light = 0.24 + 0.18 * cos(12 * a) + 0.35 * (1 - cos(t)) + 0.23 * cos(48 * a)
      if (light < 0.1) return random() > 0.7 ? "copper" : "rose"
      if (light > 0.63) return "sunset"
      return random(3) < 0.2 ? "copper" : "terra"
    },
  },
  lanternWindows: {
    name: "鼓座上三十二扇采光窗",
    preview: "cream",
    apply({ local: [x, y, z] }) {
      const a = atan2(x,z) * 32 / tau
      const u = abs(a - round(a)) * 16
      const v = Math.max(0, y - 155)
      const h = hypot(u, v)
      if (y < 145 || y > 163) return y < 143 || y > 165 ? "white" : "sand"
      if (h < 4.2) {
        if (hypot(x,z) > 81.2) return
        if (u < 0.7 || abs(y - 154.5) < 0.51) return "bronze"
        return round(a) % 5 ? "honey" : "pane"
      }
      if (h < 5.5) return "bronze"
      if (h < 6.7 || u > 7.1) return "white"
      return "sand"
    },
  },
  archHead: {
    name: "正门的叠券与楣石",
    preview: "sand",
    apply({ local: [x,y,z] }) {
      const u = abs(x), v = Math.max(0, y - 60)
      const r = hypot(u, v)
      if (r < 72.6) return
      if (r < 74.9) return "indigo"
      if (r < 76) return "gold"
      if (r < 82.5) return floor(atan2(u, v) * 32) % 2 ? "cream" : "sand"
      if (r < 85) return z > 79 ? "white" : "sand"
      if (r < 86.5) return "brass"
      if (r < 88) return "white"
      if (y > 137.5) return y >= 140 ? "cream" : "ash"
      if (y > 98 && z > 79) return "cream"
      return y < 39 || u > 92 ? "ash" : "sand"
    },
  },
  outerWall: {
    name: "沿书墙转弯的后立面",
    preview: "sand",
    apply({ local: [x,y,z] }) {
      const r = hypot(x, Math.min(z, 0))
      const d = z < 0 ? abs(atan2(x,-z)) * 194 / Math.PI : z
      const u = z < 0 ? abs(atan2(x,-z) / PI * 14 % 1) : z / 21 % 1
      const w = abs(u - 0.5) * 21
      const v = (y - 32) % 21
      if (v < 3 || v > 19) return v > 19 ? "cream" : "ash"
      if (w > 8) return w > 9 ? "cream" : "white"
      const arch = hypot(w, Math.max(0, v - 11))
      if (arch > 7.9) return "sand"
      if (arch > 6.1 || v < 4) return "cream"
      if (r > 97.5) return
      if (w < 0.9 || abs(v - 11.5) < 0.7) return "bronze"
      return sin(floor(d / 21) + 32 * floor(y / 21)) > -0.7 ? "honey" : "indigo"
    },
  },
}

/** 柱脚和柱头向外放大一级，栏板与窗框就能退在阴影里。 */
export function column(
  bay: Joinery, id: string, foot: Point, height: number, radius: number,
): void {
  const g = bay.group(id, { translate: foot })
  const collar = 1.4 * radius
  g.box("block", "sand", [0, radius, 0], [3.3 * radius, 2 * radius, 3.3 * radius])
  g.cylinder("toe", "white", [0, 2 * radius, 0], collar, 1.45 * radius, radius)
  g.cylinder("shaft", "cream", [0, height / 2, 0], radius, height - 3 * radius, 0.88 * radius)
  g.cylinder("heel", "brass", [0, radius * 2.74, 0], radius + 0.38, 1.2)
  g.cylinder("collar", "brass", [0, height - 2.37 * radius, 0], radius + 0.43, 1.28)
  g.cylinder("capital", "white", [0, height - radius, 0], radius, 2 * radius, 1.59 * radius)
  g.box("head", "sand", [0, height - 0.7, 0], [3.34 * radius, 1.6, 3.34 * radius])
}

function front(g: Joinery): void {
  const gate = g.group("door", undefined, "总馆南面 · 日光券")
  gate.box("arch", "archHead", [0, 87, 78.5], [191, 110, 3.5])
  const edge = (r: number, z: number): Point[] =>
    seq(96, t => [r * cos(t * PI), 60 + r * sin(t * PI), z])
  for (const [i, [r, z, thickness, paint]] of ([
    [72.7, 80.2, 1.8, "brass"], [73.6, 82, 0.93, "gold"], [74.35, 80.8, 1.12, "cream"],
    [75.9, 82, 1, "brass"], [80.9, 81.5, 1.83, "white"], [84.2, 81, 1.47, "cream"],
    [72.5, 76.9, 1.2, "honey"], [77.2, 80.89, 0.86, "sand"],
  ] as const).entries()) gate.line("cord-" + i, paint, edge(r,z), thickness)
  for (let i = 1; i < 40; i++) {
    const a = PI * i / 40
    const boss = gate.group("boss-" + i, {
      translate: [78 * cos(a), 60 + 78 * sin(a), 81.4],
      rotate: [0, 0, i * 4.5 - 90],
    })
    boss.box("keystone", "cream", [0, 0, 0], [i % 5 ? 1.1 : 3, i % 5 ? 4.4 : 8, 1.8])
    if (i % 5 === 0) boss.oval("seal", "brass", [0, 0, 1], [2.34, 2.34, 1.12])
  }
  for (const s of [-1, 1]) {
    for (const z of [72, 84]) column(gate, "column-" + s + "-" + z, [s * 78, 32, z], 29, 4.1)
    column(gate, "pier-" + s, [s * 90, 32, 83], 104, 3.8)
    const wing = gate.group("spandrel-" + s, { scale: [s, 1, 1] })
    wing.box("strip", "cream", [82.5, 97, 81], [3, 76, 2.3])
    wing.line("ribbon", "brass", [[83.5, 61, 82.5], [83.5, 136, 82.5]], 0.85)
    const eye = wing.group("eye", { translate: [69, 122, 81.1] })
    eye.cylinder("center", "deep", [0, 0, 0], 7, 2, 7, {rotate: [90, 0, 0]})
    eye.ring("border", "white", [0, 0, 0], 6.8, 1.6, {translate: [0,0,1.2], rotate: [90, 0, 0]})
    eye.ring("tracery", "brass", [0, 0, 0], 5.4, 0.92, {translate: [0,0,1.6], rotate: [90, 0, 0]})
    for (let k = 0; k < 4; k++) {
      const a = PI / 4 * k
      eye.line("bar-" + k, "gold", [[-5 * sin(a), -5 * cos(a), 1.9], [5 * sin(a), 5 * cos(a), 1.9]])
    }
    eye.oval("light", "beam", [0, 0, 2], [1.9, 1.8, 1.4])
  }
  gate.box("crown", "sand", [0, 142, 81], [193, 3, 7])
  gate.box("edge", "white", [0, 143.5, 81], [196, 1, 9])
  gate.box("shadow", "brass", [0, 140.5, 81], [193, 1, 6])
  // 金印的轴线与吊起的日轮同心。
  gate.oval("cog", "brass", [0, 138, 83], [5, 5, 2.1])
  gate.ring("dial", "gold", [0, 0, 0], 4.8, 1.15, { translate: [0, 138, 84], rotate: [90, 0, 0] })
  gate.oval("eye", "beam", [0, 138, 85], [2, 2, 1.5])
}

/** 旋转剖面得到内外连成一体的双面瓦壳，顶部为承放灯亭的开口。 */
function dome(g: Joinery): void {
  const center: Point = [0, top, -9]
  const cap = g.group("cap", { translate: center }, "苍穹与赤陶")
  const ribs = 112
  const horizon = (t: number, a: number, delta = 0): Point => [
    (domeRadius + delta) * sin(a) * cos(t),
    (domeRise + delta) * sin(t),
    (domeRadius + delta) * cos(a) * cos(t),
  ]
  const p = (j: number): Point[] => seq(ribs, u => horizon(j * 1.438 / 25, u * tau))
  for (let j = 0; j < 25; j++) cap.strip("tiles-" + j, "crown", p(j), p(j + 1), 2.24)
  for (let i = 0; i < 48; i++) {
    const a = (i + 2) * tau / 48
    const rib = cap.group("seam-" + i)
    const line = (offset: number, height: number): Point[] =>
      seq(32, t => horizon(t * 1.438, a + offset, height))
    if (i % 4 !== 0) {
      rib.line("rivet", "copper", line(0, 1.47), 0.81)
      continue
    }
    rib.line("rib", "cream", line(0, 1.7), 1.72)
    for (const s of [-1, 1]) rib.line("edge-" + s, "brass", line(0.028 * s, 1.92), 0.92)
    rib.line("line", "white", line(0, 3.1), 0.89)
    rib.line("inside", "gold", line(0, -1.55), 0.93)
    rib.box("spring", "gold", horizon(0.056, a, 2.55), [4, 4, 4])
    for (const j of [0.22, 0.5, 0.87, 1.19]) {
      rib.oval("pin-" + j, "brass", horizon(j, a, 2.64), [1.9, 1.97, 1.92])
    }
  }
  skylight(cap, center, domeRadius, domeRise)
}

export function cupola(g: Joinery, id: string, origin: Point, size: number, color: string): void {
  const pavilion = g.group(id, { translate: origin, scale: size })
  pavilion.cylinder("sole", "white", [0, 0.1, 0], 14.4, 2.7)
  pavilion.cylinder("trim", "brass", [0, 2, 0], 12.8, 2)
  pavilion.cylinder("shaft", "cream", [0, 3.5, 0], 11.9, 2)
  pavilion.cylinder("glass", "honey", [0, 12.5, 0], 5.9, 17)
  for (let i = 0; i < 8; i++) {
    const bay = pavilion.group("bay-" + i, { rotate: i * 45 })
    bay.box("grille", "bronze", [0, 12.5, 6.2], [1.4, 18, 2.1])
    column(bay, "beam", [0, 4, 9.4], 15, 1.52)
    bay.line("key", "brass", [[0, 7, 11.1], [0, 18, 11.1]])
  }
  pavilion.cylinder("eave", "white", [0, 20, 0], 12.5, 2.6)
  pavilion.cylinder("gold", "brass", [0, 21.7, 0], 12.9, 1.65)
  pavilion.oval("dome", color, [0, 22.9, 0], [11.6, 11, 11.6])
  for (let i = 0; i < 8; i++) {
    const a = i * tau / 8
    pavilion.line("gilt-" + i, "gold", seq(15, t => [
      12.2 * sin(a) * cos(t * PI / 2), 23 + 11.3 * sin(t * PI / 2), 12.2 * cos(a) * cos(t * PI / 2),
    ]), 1.01)
  }
  pavilion.cylinder("throat", "bronze", [0, 34, 0], 3.8, 3, 2.1)
  pavilion.cylinder("spindle", "gold", [0, 38.5, 0], 1.8, 9, 0.89)
  pavilion.oval("bead", "brass", [0, 43, 0], [3, 3, 3])
  pavilion.oval("heart", "beam", [0, 43.4, 1.7], [1.97, 1.97, 1.97])
  pavilion.cylinder("finial", "gold", [0, 47.4, 0], 1.37, 6, 0.3)
}

/** 圆顶与藏书墙之间的环形光廊。正面不封窗，远看也能看见人造太阳。 */
export function rotunda(library: Joinery): void {
  const g = library.group("rotunda", undefined, "日光总馆")
  g.box("study", "clockFloor", [0, 31.5, 41], [198, 1, 100])
  const rear = g.group("rear")
  const half = (r: number, height: number): Point[] =>
    seq(78, t => [r * cos(t * PI), height, -r * sin(t * PI)])
  rear.strip("floor", "clockFloor", half(1, 31.5), half(100, 31.5), 1)
  rear.strip("shell", "outerWall", half(97.3, 31), half(97.3, 143), 2.26)
  for (const s of [-1, 1]) {
    g.box("wing-" + s, "outerWall", [s * 97.3, 87, 39], [2.26, 112, 79])
    for (const z of [0, 21, 42, 63]) column(g, "upright-" + s + "-" + z, [s * 99.4, 32, z], 106, 2.1)
  }
  for (let i = 1; i < 14; i++) {
    const a = PI * i / 14
    column(rear, "post-" + i, [99 * cos(a), 32, -99 * sin(a)], 106, 2.13)
  }

  front(g)
  const drum = g.group("drum", { translate: [0, 0, -9] })
  const circle = (r: number, y: number): Point[] => seq(132, t => [r * sin(tau * t), y, r * cos(tau * t)])
  g.box("shelf", "ceiling", [0, 137.5, -10], [199, 1, 180])
  band(drum, "seat", "brass", 81.5, 138.5, 4, 1.1)
  band(drum, "inner", "gold", 72.6, 137, 2.25, 3.3)
  drum.strip("windows", "lanternWindows", circle(81.4, 139), circle(81.4, 168), 2.93)
  for (const [i, [r, y, width, height, color]] of ([
    [83, 141, 4, 3.4, "sand"], [82, 143, 5, 2, "cream"], [82, 145, 6, 1, "brass"],
    [82, 163, 4.7, 1.8, "cream"], [82, 164.5, 6, 1.4, "ash"], [83, 166, 6.1, 1.8, "white"],
    [83.6, 168, 6.5, 2.5, "sand"], [83.8, 169.4, 8.1, 1.4, "white"],
  ] as const).entries()) band(drum, "lip-" + i, color, r, y, width, height)
  for (let i = 0; i < 32; i++) {
    const g = drum.group("rail-" + i, { rotate: 360 * (i + 0.5) / 32 })
    column(g, "post", [0, 145, 83.4], 18, i % 4 === 0 ? 2.15 : 1.58)
  }
  dome(g)
  cupola(g, "lantern", [0, 233, -9], 1.06, "terra")
}
