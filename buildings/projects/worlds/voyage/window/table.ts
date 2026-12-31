import { blueStar, chimeCell } from "./view.ts"
import { curve, tau, type Timber } from "./wood.ts"

// 暖屋前部的 11 × 9 格留给两个人。座面比写字台高一格，站在休息垫上看得到窗外弯曲的天际。
export function observationRoom(g: Timber) {
  const t = g.branch("nook", "雪谷的旧地毯")
  t.box("rug", "wool", [11, 11, -5], [19, 11, 5])
  t.box("band", "vanilla", [12, 11, -4], [18, 11, 4])
  t.box("inset", "rouge", [13, 11, -3], [17, 11, 3])
  t.box("plinth", "cedar", [15, 12, -2], [16, 12, 3])
  t.box("step", "wool", [14, 12, -2], [14, 12, 3])
  t.box("seat", "rouge", [15, 13, -2], [16, 13, 3])
  t.box("throw", "vanilla", [15, 13, 2], [16, 13, 2])
  t.box("patch", "honey", [15, 13, 0])
  t.box("patch-2", "bloom", [15, 13, 1])

  const desk = g.branch("desk", "桌上两杯茶")
  for (let x = 19; x <= 24; x++) {
    desk.box("board-" + x, x % 3 === 0 ? "elm" : "honey", [x, 12, -7], [x, 12, 6])
    desk.block("seam-" + x, "oak", [x + 0.985, 13, 0], [0.03, 0.01, 14])
  }
  desk.block("rim", "gilt", [19, 12.84, 0], [0.04, 0.08, 14])
  desk.block("mat", "linen", [21, 12.54, -2.5], [4, 0.94, 5])
  for (const x of [19.38, 19.53, 21.8, 22.05])
    desk.block("weft-" + x, "rouge", [x, 13.01, -2.65], [0.05, 0.04, 4.68])
  for (const [name, x, z, size, color, sign] of [
    ["left", 22.5, -2.5, 1, "glaze", -1],
    ["right", 21.5, -0.5, 0.86, "cobalt", 1],
  ] as const) {
    const cup = desk.branch(name, sign < 0 ? "瓷杯" : "青杯")
    cup.disk("saucer", "bronze", [x, 13.055, z], size * 0.67, 0.11)
    cup.disk("bowl", color, [x, 13.1 + size * 0.47, z], size * 0.42, size * 0.94, size * 0.58)
    cup.disk("trim", "gilt", [x, 13.10 + size * 0.94, z], size * 0.6, 0.04)
    cup.disk("tea", "tea", [x, 13.13 + size * 0.94, z], size * 0.5, 0.028)
    cup.line("handle", "giltWire", curve(12, u => [
      x, 13.1 + size * (0.5 + 0.29 * Math.cos(u * Math.PI)), z + sign * size * (0.42 + 0.56 * Math.sin(u * Math.PI)),
    ]), 0.072)
  }
  littleSun(desk.branch("orrery", "数字太阳 · 多出的一小时"))
  booksAndPine(g.branch("shelf", "一小截森林"))
  porthole(g.branch("frame", "有风的舷窗"))
  chime(g.branch("chime", "风铃"))
  star(g.branch("star", "靠右才看得见的蓝星"))
}

function littleSun(g: Timber) {
  const x = 21.5, y = 14.2, z = 3.5
  g.disk("foot", "bronze", [x, 13.15, z], 0.85, 0.3, 0.62)
  g.disk("step", "gilt", [x, 13.33, z], 0.6, 0.12)
  g.disk("base", "brass", [x, 13.52, z], 0.42, 0.35, 0.36)
  g.orb("core", "seed", [x, y, z], [0.72, 0.68, 0.72])
  for (const [id, angle] of [["hour", 0.02], ["meridian", 1.15]] as const)
    g.line(id, "giltWire", curve(36, u => [
      x + 1.08 * Math.sin(angle) * Math.sin(u * tau),
      y + 1.08 * Math.cos(u * tau),
      z + 1.08 * Math.cos(angle) * Math.sin(u * tau),
    ]), 0.077)
  const dial = (u: number, r: number) => [
    x + r * Math.sin(tau * u), y + r * 0.33 * Math.cos(tau * u), z + r * 0.944 * Math.cos(tau * u),
  ] as const
  g.line("ecliptic", "bronze", curve(48, u => dial(u, 1.22)), 0.11)
  g.line("rim", "gilt", curve(48, u => dial(u, 1.34)), 0.035)
  for (let k = 0; k < 25; k++) {
    const u = 0.8 + k / 25
    g.line("minute-" + k, "candle", [dial(u, 1.28), dial(u, k === 0 ? 1.56 : 1.37)], k === 0 ? 0.06 : 0.028)
  }
  g.orb("knob", "giltWire", [x, 15.34, z], [0.1, 0.105, 0.1])
}

function booksAndPine(g: Timber) {
  g.box("low", "oak", [18, 12, 6], [24, 12, 9])
  g.box("edge", "cedar", [19, 13, 6], [23, 13, 9])
  g.box("ledge", "honey", [22, 14, 7], [24, 14, 9])
  g.box("back", "beam", [19, 14, 9], [24, 19, 9])
  for (const [k, color] of (["lapis", "cedar", "pine", "wool", "honey"] as const).entries()) {
    const x = 19.25 + k * 0.47, h = 2.4 + (k * 7 % 5) / 4
    g.block("cover-" + k, color, [x, 13 + h / 2, 6.29], [0.42, h, 1.52])
    for (const y of [13.23, 12.6 + h]) g.block("edge-" + k + "-" + y, "gilt", [x, y, 5.52], [0.4, 0.085, 0.03])
  }
  g.disk("jar", "glaze", [22.5, 15.36, 7.5], 0.48, 0.78, 0.73)
  g.disk("lip", "brass", [22.5, 15.7, 7.5], 0.77, 0.13)
  g.line("trunk", "oak", [[22.5, 15.63, 7.5], [22.5, 17.6, 7.5]], 0.14)
  for (let k = 0; k < 15; k++) {
    const u = k / 15, a = 2.4 * k, r = 1.41 - u, y = 15.87 + 1.22 * u
    const dx = Math.sin(a), dz = Math.cos(a)
    g.line("twig-" + k, "pine", [[22.5, y, 7.5], [22.5 + r * dx, y + 0.36, 7.5 + r * dz]], 0.08)
    for (let side = -1; side <= 1; side++) {
      const l = r * (1 - 0.14 * Math.abs(side)), h = 0.34 * side
      g.line("bough-" + k + "-" + side, side === 1 ? "buds" : "pine",
        [[22.5 + 0.24 * dx, y + 0.2, 7.5 + 0.24 * dz],
        [22.5 + l * dx - h * dz, y + 0.48, 7.5 + l * dz + h * dx]], 0.16)
    }
  }
  g.box("foliage", "pine", [22, 16, 7])
  g.box("tips", "buds", [22, 17, 7])
  g.orb("light", "ochre", [22.5, 17.5, 6.5], [0.17, 0.17, 0.17])
  g.line("hook", "giltWire", [[23.5, 18.25, 7.5], [23.5, 20.5, 7.5]], 0.06)
  g.disk("lantern", "candle", [23.5, 17.86, 7.5], 0.45, 1.04)
  g.disk("hood", "brass", [23.5, 18.59, 7.5], 0.67, 0.35, 0.27)
  g.disk("base", "bronze", [23.5, 17.22, 7.5], 0.58, 0.15)
}

function porthole(g: Timber) {
  g.box("sill", "oak", [25, 12, -11], [25, 12, 10])
  g.block("ledge", "sill", [25, 13.27, 0], [2, 0.57, 17])
  g.block("light", "edge", [24.3, 13.57, -0.5], [0.48, 0.06, 15])
  g.box("pane-left", "cedar", [24, 13, -9], [25, 21, -8])
  g.block("plate-left", "bronze", [24.45, 15.98, -6.5], [1, 6, 1])
  g.block("left-glint", "gilt", [24.44, 14.5, -6.5], [1.02, 1, 1.05])
  g.block("left-rivet", "joint", [24.36, 17.5, -6.5], [1, 1, 1.05])
  g.box("head", "cedar", [25, 18, -10], [25, 18, 9])
  g.block("gild", "gilt", [25, 18.02, 0], [0.09, 0.11, 20])
  for (const side of [-1, 1]) {
    const frame = g.branch(side === -1 ? "left" : "right", "铜包木肋")
    frame.box("post", "beam", [24, 13, 9 * side], [25, 21, 10 * side])
    const arch = (x: number, w: number) => curve(30, u => [
      x, 13 + 8.8 * Math.sin(u * Math.PI / 2), side * (0.2 + (w - (side < 0 ? 1.83 : 0)) * Math.cos(u * Math.PI / 2)),
    ])
    frame.line("mould", "oak", arch(25.45, 8.6), 0.92)
    frame.line("strap", "bronze", arch(24.67, 8.5), 0.46)
    frame.line("sun", "gilt", arch(24.32, 8.12), 0.13)
    for (const i of [2, 7, 12, 17, 22]) {
      const [x, y, z] = arch(24.13, 8.5)[i]
      frame.orb("rivet-" + i, "gilt", [x, y, z], [0.14, 0.18, 0.18])
    }
  }
  // 收在一侧的厚帘让开蓝星的光路。
  g.box("backing", "wool", [25, 13, 6], [25, 20, 8])
  for (let k = 0; k < 7; k++) {
    const x = 23.83 - 0.39 * Math.cos(k * 2.5)
    g.line("fold-" + k, (["rouge", "scarlet", "wool"] as const)[k % 3], curve(12, u => [
      x, 13.12 + u * 8.28, 5.74 + 0.27 * k - (1 - k / 7) * 0.85 * (2 * u - 0.73) ** 2,
    ]), 0.4)
  }
  g.block("tie", "brass", [23.8, 15.64, 6.66], [1.68, 0.62, 2.32])
  g.block("piping", "gilt", [23.78, 15.47, 6.66], [1.76, 0.11, 2.56])
}

// 迎风的铜片既是风铃的低音部，也是挡住一颗星的小遮片。位置按格心固定。
function chime(g: Timber) {
  const [cx, cy, cz] = chimeCell
  const x = cx + 0.5, y = cy + 0.5, z = cz + 0.5
  g.line("chain", "tassel", [[x, y + 1.46, z], [x, 20.3, z]], 0.07)
  g.disk("bell", "bronze", [x, y + 1.28, z], 0.98, 0.5, 0.28)
  g.disk("rim", "gilt", [x, y + 1, z], 0.82, 0.09)
  g.block("leaf", "bloom", [x, y + 0.08, z], [0.3, 1.46, 0.88])
  g.block("stripe", "gilt", [x - 0.16, y + 0.1, z - 0.19], [0.045, 1.35, 0.08])
  g.block("brass", "brass", [x, y + 0.88, z], [0.33, 0.39, 0.85])
  g.line("tail", "tassel", [[x, y - 0.61, z], [x, y - 1.03, z]], 0.04)
  for (let k = -1; k <= 1; k++)
    g.line("threads-" + k, "tassel", [[x, y - 0.96, z], [x, y - 1.39, z + k * 0.13]], 0.042)
  for (const k of [-1, 1]) {
    g.disk("tongue-" + k, "giltWire", [x, y + 0.5 + k * 0.12, z + k * 0.74], 0.087, 1.04 - k * 0.25)
  }
}

function star(g: Timber) {
  const [x, y, z] = blueStar
  g.block("ray", "blue", [x, y, z], [0.7, 4.05, 0.5])
  g.block("cross", "blue", [x, y, z], [0.7, 0.5, 2.3])
  g.orb("heart", "sirius", [x, y, z], [0.63, 0.68, 0.68])
}
