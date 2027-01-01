import type { Fill, Part, Point } from "astra-canvas"
import { Joinery, grain, seq, tau, wave } from "@/shared/lib/joinery.ts"
import { conservatory } from "./quarter.ts"

const herbs = ["ruby", "coral", "rose", "sakura", "wisteria", "iris", "ivory", "saffron"]

/** 采光带分开两张帆。每扇屋面中央的八瓣花沿筒拱摊开，海边一侧的檐口向上扬。 */
function canvas(u: number, z: number, y: number): string | undefined {
  const x = Math.abs(u), v = Math.abs(z)
  const rise = .048 * (v - 8) ** 2
  const lift = v > 8 ? rise * .48 : 0
  const curve = Math.floor(17 + 11 * Math.sqrt(1 - (x / 18) ** 2) + lift)
  const t = curve - y
  if (t < 0 || x > 17 || v > 23) return
  if (t > 2) return
  if (v >= 22) return t === 1 ? "chalk" : v === 23 ? "gold" : "copper"
  if (x >= 16) return t === 2 ? "bronze" : "gold"
  if (t === 2) return v % 10 === 0 ? "ashwood" : undefined
  if (x === 14 || v === 19) return t ? "stone" : "copper"
  if (x > 14 || v > 19) return "silk"
  const angle = Math.atan2(z * .78, u), r = Math.hypot(u, z * .78)
  const petal = Math.abs(Math.sin(angle * 4)) * 5.6 + 5.2
  if (r < 2.6) return t ? "amber" : "gold"
  if (r < 3.1 || r > 11 && r < 12) return "green"
  if (r < 10.6 && Math.abs(r - petal) < .88) return "copper"
  if (r < petal) return t ? "clear" : "skylight"
  if ((v === 16 && x % 3 === 0) || x === 12 && v % 4 === 0) return "gold"
  return t ? "ivory" : "silk"
}

/** 南北两面正对河港，让站在码头的人能透过花形窗一直看见山。 */
export const pavilion: Fill = {
  name: "双帆温室", preview: "silk",
  apply({ local: [xx, yy, zz] }) {
    const x = Math.floor(xx), z = Math.floor(zz), y = Math.floor(yy)
    const u = Math.abs(x) - 17, w = Math.abs(u), v = Math.abs(z)
    const seam = Math.abs((v + 5) % 10 - 5), edge = Math.max(v - 20, Math.abs(x) - 33)
    if (y < 0) {
      if (edge > 1) return
      if (y === -1) {
        if (v === 21 || w > 14) return v % 8 === 0 ? "gold" : "silk"
        if (w === 5 || v === 14) return "verdigris"
        if (w < 5 || v > 14) return w % 3 ? "stone" : "chalk"
        return "gravel"
      }
      if (edge === 0 || w === 15) return y === -2 ? "copper" : "stone"
      return
    }
    if (y === 0 && w <= 6 && v <= 21) return "air"
    if (y >= 14) {
      const cloth = canvas(u, z, y)
      if (cloth) return cloth
    }
    if (v > 21 || y > 29) return
    const side = w >= 14 && seam <= 1 && v <= 21
    if (side && y <= 18 && Math.abs(x) >= 2) {
      if (y < 2) return "rock1"
      if (y === 2 || y === 14 || y === 17) return "gold"
      if (y === 3 || y === 13 || y === 16) return "chalk"
      if (seam === 0 && w === 15) return "oak"
      if (seam === 1 && w === 15 || w === 16 && seam < 1) return "ashwood"
      if (seam < 1 && w === 14) return "amber"
    }
    if (v >= 20 && w <= 14) {
      const arch = Math.hypot(w, Math.max(0, y - 9))
      if (arch < 11.8) return
      if (arch < 14.82) {
        if (arch < 12.8) return "gold"
        if (arch < 13.5) return "oak"
        return "chalk"
      }
      if (y > 27 - Math.round(w * .33) || v > 20) return
      if (w % 4 === 0 || y % 5 === 0) return "bronze"
      return w === 6 || y === 24 ? "amber" : "glass"
    }
    if (Math.abs(x) === 33 && v <= 20 && y < 20) {
      if (y < 3) return "stone"
      if (y === 3 || y === 14 || y === 18) return "copper"
      if (seam === 3 && y < 14) return "gold"
      if (seam > 1) return "glass"
    }
    if (v === 18 && w < 11) {
      const r = Math.hypot(u, y - 18)
      if (r < 1.6) return "flame"
      if (r < 6.66) {
        if (r >= 5.45) return "gold"
        const phi = Math.atan2(y - 18, u)
        return Math.abs(Math.sin(phi * 4)) > .5 ? "prism" : "copper"
      }
      if (w === 0 && y >= 24 && y <= 30) return "bronze"
      if (y === 16 && w > 5) return "gold"
    }
    if (w === 15 && v < 20 && y === 18) return "oak"
    if (v < 13 && w >= 7 && w <= 12) {
      if (y === 0) return w === 7 || w === 12 || v === 12 ? "brick" : "moss"
      const patch = wave(x / 3, z / 4, 327)
      const h = Math.round(1.5 + patch * 2)
      if (y === h && grain(x, z, 26) > .27) return herbs[Math.floor(7.8 * wave(x / 6, z / 7, 108))]
      if (y < h) return y === 1 ? "foliage" : "fern"
    }
  },
}

function truss(wing: Joinery, z: number): void {
  const arch = wing.group("truss-" + z, { translate: [.5, 0, z + .5] })
  const roof = (t: number): Point => [14.85 * Math.cos(t * Math.PI), 13 + 12 * Math.sin(t * Math.PI), 0]
  arch.line("arch", "bronze", seq(38, roof), .96)
  arch.line("gold", "gold", seq(38, t => {
    const [x, y] = roof(t)
    return [x, y + 1.5, 0] as Point
  }), .71)
  arch.box("chord", "green", [0, 13, 0], [31, 1.45, 1.45])
  for (let k = 1; k <= 9; k++) {
    const [x, y, v] = roof(k / 10)
    arch.line("cord-" + k, "gold", [[x, 13, v], [x, y, v]], .61)
    if (k === 3 || k === 7) {
      arch.box("chain-" + k, "brassRail", [x, 11.5, v], [1.25, 3.4, 1.2])
      arch.box("oil-" + k, "amber", [x, 9, v], [1.85, 2.3, 1.8])
      arch.box("tray-" + k, "copper", [x, 8, v], [1.44, 1.1, 1.44])
    }
  }
}

function palm(plant: Joinery, h: number): void {
  plant.span("urn", "brick", -1, -1, -1, 1, 1, 1)
  plant.span("stem", "umber", 0, 1, 0, 0, h, 0)
  for (let k = 0; k < 9; k++) {
    const t = tau * k / 9
    const s = k % 2 ? 5.61 : 4.03
    plant.line("palm-" + k, k % 3 ? "foliage" : "fern", seq(10, v => [
      .5 + Math.cos(t) * s * v, h + 1.8 * Math.sin(Math.PI * v) - v * (1 + k % 3), .5 + Math.sin(t) * s * v,
    ] as Point), 1.08)
  }
  for (const i of [-1, 1]) plant.span("fruit-" + i, "saffron", i, h - 2, 0, i, h - 1, 0)
}

export function glasshouse(): Part {
  const root = new Joinery()
  const hall = root.group("market", { translate: conservatory }, "年初一的花市")
  hall.box("sails", "pavilion", [.5, 15, .5], [69, 40, 47])
  for (const s of [-1, 1]) {
    const wing = hall.group("wing-" + s, { translate: [17 * s, 0, 0] })
    for (const z of [-10, 0, 10]) truss(wing, z)
    for (const x of [-9, 9]) for (const z of [-5, 6]) {
      palm(wing.group("palm-" + x + "-" + z, { translate: [x, 0, z] }), z > 0 ? 11 : 13)
    }
    // 两排白百合比苗床高一头，留出中间的灯影和穿堂风。
    for (const x of [-7, 7]) for (const z of [-10, 0, 10]) {
      const lily = wing.group("lily-" + x + "-" + z, { translate: [x, 0, z] })
      lily.span("stem", "foliage", 0, 2, 0, 0, 5, 0)
      lily.span("bud", "saffron", 0, 6, 0)
      for (const v of [-1, 1]) {
        lily.span("leaf-" + v, "fern", v, 4, 0)
        lily.span("petal-" + v, "ivory", v, 6, 0)
        lily.span("sepal-" + v, "peach", 0, 6, v)
      }
    }
    for (const v of [-21, 21]) {
      wing.span("cap-" + v, "copper", 0, 31, v, 0, 36, v)
      wing.span("bead-" + v, "flame", 0, 37, v)
      for (const x of [-10, 10]) {
        wing.span("post-" + v + "-" + x, "bronze", x, 8, v, x, 13, v)
        wing.span("light-" + v + "-" + x, "amber", x - 1, 6, v, x, 8, v)
        wing.span("foot-" + v + "-" + x, "gold", x - 1, 5, v, x, 5, v)
      }
    }
  }
  return root.parts[0]
}
