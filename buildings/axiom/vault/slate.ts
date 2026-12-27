import type { Palette } from "astra-canvas"
import { Form, metal, matte, abs, min, cos, round, clamp, sq, exp, hypot, type Q } from "../atelier.ts"

export const slate: Palette = {
  velvet: matte("墨黑毡面", "#020c0e", 0.042),
  shade: matte("幽绿", "#011011", 0.046),
  pool: matte("墨池", "#021516", 0.046),
  board: matte("夜色", "#03191a", 0.042),
  deep: matte("墨绿", "#021d1d", 0.041),
  verdigris: matte("铜绿", "#052222", 0.038),
  grid0: matte("细格 · 暗", "#051718", 0.052),
  grid1: matte("细格 · 中", "#061f20", 0.052),
  grid2: matte("细格 · 亮", "#082525", 0.052),
  grid3: matte("主格", "#0a2b2a", 0.052),
  notch: metal("游标灰", "#183838"),
  thread: metal("青墨弧", "#285250"),
  oxide: metal("青铜边", "#346967"),
  tin: metal("旧锡", "#50827e"),
  verdant: metal("绿锈", "#54a89b", 0.08),
  chrome: metal("锌白", "#bbd2cc", 0.25),
  foil: metal("铂白", "#e2e8e4", 0.21),
  lamp: metal("弧灯", "#96ffdc", 0.81),
  glass: metal("晶体", "#2ffacf", 0.9),
  mint: metal("碧蓝灯丝", "#10bc9d", 0.49),
  ember: metal("余辉", "#138878", 0.19),
  pin: metal("孔雀石", "#086058", 0.12),
  tar: metal("黑漆", "#091617"),
  edge: metal("冷铁", "#223537"),
  side: metal("枪灰", "#132429"),
  slit: metal("盲槽", "#010708"),
}
const x0 = -60,
  v0 = -48,
  x1 = 1732,
  v1 = 1168
const width = x1 - x0,
  height = v1 - v0
const swatch = ["velvet", "shade", "pool", "board", "deep", "verdigris"]
const thin = ["grid0", "grid0", "grid1", "grid1", "grid2", "grid2"]
const line = ["grid0", "grid1", "grid1", "grid2", "grid3", "grid3"]
const distance = (x: number, n: number) => abs(x - n * round(x / n))
function ground(g: Form) {
  const write = g.ink("layout", "每十六格一线的墨绿绘图纸", "pool", (x, v, _h, s) => {
    const u = x - 836,
      y = v - 544
    const w = min(x - x0, x1 - x),
      d = min(v - v0, v1 - v)
    const out = min(w, d)
    if (d + w < 21) return
    if (min(out, (w + d - 21) / 1.417) < 12.6) return
    if (out < 14) return "side"
    if (out < 17) return out < 15 ? "tar" : "edge"
    if (out < 18) return "notch"
    const a = s.cell[0],
      b = s.cell[2]
    const hair = distance(a, 16) < 1 || distance(b, 16) < 1
    const grid = distance(a, 128) < 1 || distance(b, 128) < 1
    const tone =
      1.97 +
      2.58 * exp(-sq(u / 504) - sq((y + 339) / 471)) +
      0.68 * exp(-sq(u / 911) - sq((y + 191) / 459)) -
      0.52 * sq(u / 836) -
      0.74 * sq(y / 574) +
      0.18 * cos(0.007 * (u + y)) +
      0.09 * cos(0.011 * u)
    const i = clamp(round(tone + 0.45 * (s.random(6) - 0.52)), 0, 5)
    // 蓝晒纸上每隔八个格区有一个套准十字。长刻度朝边框内侧。
    const dx = distance(a, 128),
      dy = distance(b, 128)
    if (dx + dy < 3 && (dx === 0 || dy === 0)) return i < 2 ? "grid2" : "notch"
    if (out < 27 && out > 24) return out < 25 ? "thread" : out < 26 ? "tar" : "grid0"
    if (out < 29 && out > 28) return "notch"
    if (out < 46) {
      const along = w <= d ? b : a
      if (distance(along, 128) === 0) return out < 39 ? "oxide" : "thread"
      if (distance(along, 32) === 0 && out < 37) return "thread"
      if (distance(along, 8) === 0 && out < 32) return "notch"
    }
    return (grid ? line : hair ? thin : swatch)[i]
  })
  g.bar("cyanotype", write, [x0, v0, -59], [x1, v1, -58])
}

function frame(g: Form) {
  // 一体折弯的外壳。侧视能看到台板内缘的槽与压住图纸的窄边。
  const ribs = [
    [0, -59],
    [0, -52],
    [2, -49],
    [5, -48],
    [7, -48],
    [9, -50],
    [11, -50],
    [12, -52],
    [15, -56],
    [15, -58.6],
  ]
  const rail = g.ink("rail", "制图台 · 轧边", "edge", (x, v, h) => {
    const w = min(x - x0, x1 - x),
      d = min(v - v0, v1 - v),
      r = min(w, d, (w + d - 21) / 1.417)
    const s = w < d ? v - v0 : x - x0
    const joint = distance(s, 128)
    if (joint < 0.99) return "slit"
    if (joint < 2.02) return "oxide"
    if (r < 1 && h < -54) return "side"
    if (r < 0.8) return "edge"
    if (r < 1.91) return "side"
    if (r < 2.64) return "tin"
    if (r < 5.3) return "edge"
    if (r < 6.9) return "side"
    if (r < 9.14) return "tar"
    if (r < 10) return s % 128 < 18 ? "ember" : "slit"
    if (r < 12.1) return "notch"
    if (r < 14.07) return "edge"
    return "slit"
  })
  function rect(d: number) {
    const l = x0 + d,
      r = x1 - d,
      t = v0 + d,
      b = v1 - d,
      m = 21 - 0.58 * d
    return [
      [l + m, t],
      [r - m, t],
      [r, t + m],
      [r, b - m],
      [r - m, b],
      [l + m, b],
      [l, b - m],
      [l, t + m],
    ]
  }
  g.skin(
    "tray",
    rail,
    ribs.length - 1,
    8,
    (t, w) => {
      const [d, z] = ribs[round(t * (ribs.length - 1))],
        pts = rect(d),
        p = pts[round(w * 8) % 8]
      return [p[0], p[1], z]
    },
    { loop: true, name: "截角铣边 · 碳钢制图台" },
  )
  const cap = g.ink("stud", "平头螺钉", "oxide", (_u, _v, h, s) => {
    const x = s.uvw[0] - 0.5,
      y = s.uvw[2] - 0.5
    if (h < -49) return "edge"
    if (hypot(x, y) > 0.412) return "tar"
    if (abs(x - y) < 0.13) return "slit"
    if (x < -0.24 || y < -0.18) return "tin"
    return "thread"
  })
  function pin(id: string, x: number, v: number) {
    g.ball("head-" + id, cap, [x, v, -48.32], [4.11, 4.11, 2.28])
  }
  for (let j = 0; j < 2; j++) {
    const x = j ? x0 + 6.3 : x1 - 6.3,
      v = j ? v0 + 6.3 : v1 - 6.3
    for (let i = 0; i < width / 128; i++) pin("u" + j + "-" + i, x0 + 64 + 128 * i, v)
    for (let i = 0; i < height / 128 - 0.4; i++) pin("v" + j + "-" + i, x, v0 + 56 + i * 122.4)
    for (let k = 0; k < 2; k++) {
      const sx = j ? 1 : -1,
        sy = k ? 1 : -1
      const l = j ? x0 : x1,
        t = k ? v0 : v1
      pin("corner-" + j + "-" + k, l + sx * 15.5, t + sy * 15.5)
      const corner = (a: number, b: number, h: number): Q => [l + sx * a, t + sy * b, h]
      const p = "clamp-" + j + "-" + k
      g.wire(
        p,
        "oxide",
        [corner(123, 20, -55), corner(43, 20, -55), corner(20, 43, -55), corner(20, 123, -55)],
        1.15,
      )
      g.wire(p + "-in", "ember", [
        corner(75, 22, -54),
        corner(46, 22, -54),
        corner(22, 46, -54),
        corner(22, 75, -54),
      ])
      g.wire(p + "-arrows", "tin", [corner(30, 48, -52), corner(30, 30, -52), corner(48, 30, -52)])
      g.ball(p + "-point", "mint", corner(37, 37, -50), [1.76, 1.76, 1.76])
    }
  }
}
export function draught() {
  const g = new Form()
  ground(g)
  frame(g)
  return g
}
