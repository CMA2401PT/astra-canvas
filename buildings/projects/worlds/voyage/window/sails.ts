import { patch, type Point } from "astra-canvas"
import { curve, type Timber } from "./wood.ts"

// 贯通的双坡屋面挡住西侧夜风。脊线偏到观景窗一侧，日光帆顺势向后扬起。
function top(x: number) {
  return Math.round(29 - (x < 8 ? 0.218 : 0.308) * Math.abs(x - 8))
}

export function roof(root: Timber) {
  const g = root.branch("roof", "海蓝立缝铜屋面")
  for (let x = -22; x <= 29; x++) {
    const h = top(x)
    g.box("under-" + x, "beam", [x, h - 1, -16], [x, h - 1, 16])
    g.box("tile-" + x, (["patina", "marine", "patina", "shade", "marine"] as const)[(x + 25) % 5], [x, h, -16], [x, h, 16])
    for (const d of [-1, 1]) {
      const z = d * 12
      if (x >= -18 && x <= 25 && h > 23)
        g.box("gable-" + x + "-" + d, x % 5 === 0 ? "oak" : "cedar", [x, 23, z], [x, h - 1, z])
      g.box("copper-" + x + "-" + d, "bronze", [x, h - 1, d * 17], [x, h, d * 17])
      g.box("gold-" + x + "-" + d, "gilt", [x, h, d * 18])
    }
  }
  for (let z = -16; z <= 16; z += 4) {
    g.line("cleat-" + z, z % 8 === 0 ? "brass" : "ice", [
      [-21.5, 23.42, z + 0.5], [8.5, 29.83, z + 0.5], [29.5, 23.37, z + 0.5],
    ])
  }
  for (const x of [-22, 29, 8]) {
    const y = top(x)
    g.box("rib-" + x, "brass", [x, y, -18], [x, y, 18])
    for (const z of [-18, 18]) {
      g.box("scroll-" + x + "-" + z, "bronze", [x, y - 1, z], [x, y + 1, z])
      g.box("tip-" + x + "-" + z, "gilt", [x, y + 2, z])
    }
  }
  g.box("cap", "gilt", [8, 30, -18], [8, 30, 18])
  for (const d of [-1, 1]) {
    const front = g.branch(d < 0 ? "rear" : "front", "阁楼小窗")
    const z = 14 * d
    front.box("plate", "beam", [5, 22, z], [11, 26, z])
    front.box("glass", "ochre", [6, 23, 15 * d], [10, 25, 15 * d])
    front.box("spine", "oak", [8, 23, 15 * d], [8, 25, 15 * d])
    front.box("cross", "brass", [6, 24, 16 * d], [10, 24, 16 * d])
    front.box("sill", "honey", [5, 22, 15 * d], [11, 22, 15 * d])
    front.line("guy", "oak", [[-17.5, 22.5, z + 0.5], [8.5, 27.5, z + 0.5], [25.5, 22.5, z + 0.5]], 0.87)
  }
  lantern(root.branch("lantern", "一盏留在船头的灯"))
  sails(root.branch("sails", "三片借光的金叶"))
}

function lantern(g: Timber) {
  g.box("arm", "oak", [25, 21, 13], [34, 21, 13])
  g.box("ridge", "gilt", [28, 22, 13], [35, 22, 13])
  g.line("brace", "brass", [[25.5, 17.5, 13.5], [30.5, 21.5, 13.5]])
  g.box("hanger", "joint", [33, 18, 13], [33, 21, 13])
  g.disk("dome", "bronze", [33.5, 18.12, 13.5], 3.35, 1.74, 0.89)
  g.disk("upper", "brass", [33.5, 17.32, 13.5], 3.05, 0.8)
  g.disk("glass", "ochre", [33.5, 15, 13.5], 2.31, 4.3, 2.5)
  g.box("heart", "candle", [32, 14, 12], [34, 16, 15])
  for (const dx of [-2, 2]) for (const dz of [-2, 2]) {
    const x = 33 + dx, z = 13 + dz
    g.box("rail-" + dx + "-" + dz, "bronze", [x, 13, z], [x, 17, z])
    g.box("pin-" + dx + "-" + dz, "gilt", [x, 16, z])
  }
  g.disk("heel", "brass", [33.5, 12.5, 13.5], 2.1, 1, 2.87)
  g.disk("cap", "bronze", [33.5, 11.5, 13.5], 0.65, 1, 2)
  g.box("bud", "gilt", [33, 10, 13])
}

function sails(g: Timber) {
  for (const d of [-1, 1]) {
    const z = 7.5 * d
    g.line("yard-" + d, "bronze", [[14.5, 27.5, z], [5.5, 35.5, z], [-12.5, 46.5, z]], 0.82)
    g.line("mast-" + d, "brass", [[-15.5, 24.5, z], [-12.5, 46.5, z]])
    g.line("backstay-" + d, "rope", [[-19.5, 16.5, z], [-29.5, 44.5, z]])
    g.line("heave-" + d, "joint", [[-21.5, 23.5, z], [-1, 31.5, z], [11.5, 27.5, z]])
  }
  for (let k = 0; k < 3; k++) {
    const a = g.branch("wing-" + k, "第 " + (k + 1) + " 面帆")
    const x0 = 12.5 - k * 9, y0 = 30 + k * 6.75
    // 鼓起的织物以七片缝合，两张边帆收成铜青色的包边。
    const section = (u: number, v: number, arch: number): Point => [
      x0 - 27 * u + 3.1 * (v - 0.5),
      y0 + 2.25 * u + 1.65 * (1 - v) + arch, 9.5 - 18 * v,
    ]
    for (let i = 0; i < 7; i++) {
      const u = i / 7, u1 = (i + 1) / 7
      const knots = [0, 0.5, 1].map(v => [
        section(u, v, v === 0.5 ? 1.44 : 0),
        section((u + u1) * 0.5, v, v === 0.5 ? 2.05 : 0.48),
        section(u1, v, v === 0.5 ? 1.44 : 0),
      ])
      a.add({ id: "gore-" + i, fill: i % 2 ? "sail" : "silk", ...patch(knots, { steps: [2, 6] }) })
      a.line("bone-" + i, "seam", curve(8, v => section(u, v, 2.88 * v * (1 - v))))
    }
    for (const v of [0, 1]) {
      a.line("luff-" + v, "gilt", [section(0, v, 0), section(1, v, 0)])
      a.line("tension-" + v, "brass", [section(0, v, -0.8), section(1, v, -0.8)])
    }
    a.line("end", "gilt", curve(9, v => section(1, v, 2.88 * v * (1 - v))))
  }
}
