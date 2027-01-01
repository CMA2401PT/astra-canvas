import type { Fill, Palette, Point } from "astra-canvas"
import { Joinery, grain, paints, seq, swatch } from "@/shared/lib/joinery.ts"

export const pigments: Palette = {
  ...paints("stone", "chalk", "ash", "vellum", "paper", "shade", "wine", "persimmon", "copper", "bronze", "gold",
    "edge", "green", "iron", "ink", "ashwood", "umber", "keel", "amber", "flame", "fern", "bud", "darkLeaf", "petal"),
  cream: swatch("贝灰泥", "#f3dab5", .19),
  coral: swatch("新瓦", "#e27343", .22, "tile"),
  rose: swatch("砖粉", "#bd5035", .22, "brick"),
  red: swatch("朱印", "#d63126", .14),
  ebony: swatch("油墨", "#111b2b", .05, "metal"),
  dusk: swatch("铁锈", "#344d60", .18, "metal"),
  jade: swatch("孔雀石", "#229e96", .17, "metal"),
  mint: swatch("海玻璃", "#6ed9cc", .11, "glass", .2),
  lake: { ...swatch("彩窗 · 碧青", "#197991", .09, "glass", .15), opacity: .82 },
  sun: { ...swatch("彩窗 · 琥珀", "#ffba57", .08, "glass", .47), opacity: .84 },
  ruby: swatch("彩窗 · 玫瑰", "#f66745", .06, "glass", .25),
  blossom: swatch("蔷薇", "#ffc6c6", .13, "leaf"),
  mist: { ...swatch("汽 · 白烟", "#ffefdc", .07), opacity: .81 },
  veil: { ...swatch("汽 · 暖云", "#ffded0", .07), opacity: .49 },
  steam: { ...swatch("汽 · 蓝灰", "#b4b8ce", .1), opacity: .57 },
  half: { ...swatch("半阶 · 石灰岩", "#f8dcb7", .14), shape: "slab" },
  plank: { ...swatch("半阶 · 栗木", "#a66439", .18, "plank"), shape: "slab" },
}

// 工厂侧墙的砖券往里收两层。最深处是彩色铅条窗，外沿只在拱上砌一圈石楔。
export const windows: Fill = {
  name: "高窗与低窗", preview: "cream",
  apply({ uvw: [u, v, w], params: p, random }) {
    const bay = Math.floor(u * p.n)
    const x = (u * p.n - bay - .5) * p.pitch
    const a = Math.abs(x)
    const y = v * p.h
    const r = .35 * p.pitch
    const bottom = y < 13
    const h = bottom ? y : y - 13
    const head = (bottom ? 12 : p.h - 14) - r - 1
    const d = Math.hypot(x, Math.max(0, h - head))
    if (y < 2) return y < 1 ? "shade" : "ash"
    if (y > 11.9 && y < 14) return y > 13 ? "vellum" : "bronze"
    if (y > p.h - 2) return "stone"
    if (h < 2.1 || a > r + 1.4 || d > r + 1.5)
      return a > p.pitch * .5 - 1.18 ? "stone" : random(1) < .08 ? "vellum" : "cream"
    if (d > r) return a < .94 && h > head ? "gold" : "paper"
    if (w > .57) return
    if (a < .55 || Math.abs(h - head) < .57 || Math.abs(h - 3.4) < .56) return "keel"
    if (h > head && a > .7 && Math.abs(h - head - a) < .7) return "copper"
    if (h > head) return bay % 3 === 0 ? "mint" : "sun"
    if ((bay + p.salt) % 3 === 0) return h > 4 ? "lake" : "green"
    return h > 4 ? "sun" : "amber"
  },
}

// 室外手挂的铜灯带一只倒扣的防雨帽。
export function lantern(g: Joinery, x: number, y: number, z: number): void {
  g.box("loop", "iron", [x, y + 2.3, z], [1.24, 3, 1.24])
  g.cylinder("roof", "green", [x, y + 1.1, z], 2.28, 1.6, .9)
  g.cylinder("oil", "amber", [x, y - .74, z], 1.31, 2.47, 1.67)
  g.cylinder("foot", "gold", [x, y - 2.3, z], 1.38, 1.22)
  g.oval("wick", "flame", [x, y - .42, z + .71], [.86, 1.42, .92])
}

// 檐下花箱的枝条沿墙而下。每枝从泥土生出，花点附着在叶团向阳的一面。
export function roses(g: Joinery, x: number, y: number, z: number, n: number, drop: number): void {
  const salt = Math.floor(x + z + y)
  g.box("box", "green", [x, y, z], [n + 2, 2.02, 3.32])
  g.box("rim", "gold", [x, y + .3, z + 1.62], [n + 2, .94, 1.03])
  g.box("soil", "bronze", [x, y + 1, z], [n + 1, 1.08, 2.73])
  for (let i = 0; i < n; i++) {
    const vine = g.group("vine-" + i)
    const fall = drop * grain(i, salt) ** 1.6
    const u = x + i - .5 * (n - 1)
    const length = Math.ceil(fall / 1.7) + 1
    const curve = (t: number): Point => [
      u + .61 * Math.sin(i + 5 * t),
      y + 2.1 - fall * t,
      z + .35 + 1.95 * Math.min(1, t * 4) + .51 * Math.cos(i + 6 * t),
    ]
    vine.line("stem", "darkLeaf", seq(9, curve), .92)
    for (let k = 0; k <= length; k++) {
      const [a, b, c] = curve(k / length)
      const p = grain(k, i, salt)
      const r = 1.5 - .52 * k / length
      vine.oval("shade-" + k, p < .55 ? "fern" : p < .69 ? "bud" : "darkLeaf", [a, b, c], [r, r, r])
      if (k > 0 && p < .78) continue
      const bloom = p < .43 ? "blossom" : p < .91 ? "petal" : "red"
      vine.oval("rose-" + k, bloom, [a, b + (k ? 0 : r * .76), c + (k ? r : .55)], [1.12, .91, 1.01])
    }
  }
}
