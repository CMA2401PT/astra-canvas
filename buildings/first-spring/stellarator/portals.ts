import type { Fills, Point } from "astra-canvas"
import { Assembly, PI, TAU, sin, cos, polar, samples, arc } from "./shapes.ts"

export const thresholdFills: Fills = {
  lobby: {
    name: "温室入口",
    preview: "warmglass",
    apply({ local: [x, y, z], params: { r } }) {
      const d = r - Math.hypot(x, z),
        a = Math.atan2(x, z)
      if (z > 0 && Math.abs(x) < 4 && y < 12) return
      if (d > 1.47) return
      if (Math.abs(sin(9 * a)) < 0.18) return "bronze"
      return y > 13 ? "panel" : "warmglass"
    },
  },
  threshold: {
    name: "木格舷梯",
    preview: "oak",
    apply({ local: [x, y, z] }) {
      if (Math.abs(x) > 3.5) return Math.floor(z) % 4 === 0 && y > 8 ? "hotLight" : "pearl"
      if (Math.abs(x) > 2.5) return "brass"
      return z % 2 < 1 ? "oak" : "cedar"
    },
  },
}

function bridge(g: Assembly, id: string, x: number, z: number, elevated: boolean) {
  const unit = g.group(id, "暖河上的木桥", { translate: [x, 0, z] })
  const end = elevated ? 14 : 16
  unit.box("clearing", "air", [0, 6.5, 0], [end * 2 + 2, 1, 8])
  for (let j = -end; j < end; j++) {
    const h = elevated ? 0 : Math.min(3, Math.floor((end - Math.abs(j + 0.5)) / 2))
    unit.box("board" + j, j % 3 === 0 ? "cedar" : "oak", [j + 0.5, 5.5 + h, 0], [1, 1, 6])
    for (const k of [-1, 1]) {
      const p = "end" + j + "-" + k
      unit.box(p, "brass", [j + 0.5, 5.5 + h, 3.5 * k], [1, 1, 1])
      unit.box(p + "-rail", "fence", [j + 0.5, 6.5 + h, 3.5 * k], [1, 1, 1])
      if (j % 7 === 0) {
        unit.box(p + "-stay", "steel", [j + 0.5, 6.5 + h, 3.5 * k], [1, 2, 1])
        unit.box(p + "-lamp", "hotLight", [j + 0.5, 7.5 + h, 3.5 * k], [1, 1, 1])
      }
    }
  }
  for (const side of [-1, 1]) {
    if (!elevated)
      unit.line(
        "beam" + side,
        "teak",
        samples(16, (u) => [(2 * u - 1) * end, 4.9 + 2.7 * sin(PI * u), side * 2.4]),
        0.82,
      )
    for (const k of [-1, 1]) unit.box("pier" + k + "-" + side, "shell", [side * 9.5, 6, k * 2.5], [2, 2, 2])
  }
}

// 两格一升。供访客从庭院两侧登上二层回廊，也能沿热桥前往机房和科研站。
function stairs(g: Assembly, key: string, x: number, z: number, roofCut: boolean) {
  const unit = g.group(key, "叠水阶梯", { translate: [x, 0, z] })
  if (roofCut) unit.box("opening", "air", [0, 18.5, 13], [11, 5, 26])
  for (let j = 0; j < 14; j++) {
    const at = j * 2 + 1
    unit.box("step" + j, "threshold", [0, 6 + j, at], [10, 2, 2])
    for (const k of [-1, 1]) {
      const p = "trim" + j + "-" + k
      unit.box(p, "fence", [4.5 * k, 7.5 + j, at], [1, 1, 2])
      if (j % 4 !== 0) continue
      unit.box(p + "-base", "steel", [4.5 * k, 7.5 + j, at + 0.5], [1, 2, 1])
      unit.box(p + "-cap", "lamp", [4.5 * k, 8.5 + j, at + 0.5], [1, 1, 1])
    }
  }
  for (const k of [-1, 1]) {
    unit.line(
      "brace" + k,
      "alum",
      [
        [k * 3.7, 6, 2],
        [k * 3.7, 18, 27.8],
      ],
      1.3,
    )
    for (const t of [12, 23]) {
      unit.box("foot" + k + "-" + t, "steel", [k * 3.5, 6 + t * 0.25, t], [2, t * 0.5, 2])
      unit.box("base" + k + "-" + t, "brass", [k * 3.5, 7.5, t], [2.5, 1, 2.4])
    }
  }
}

function lobby(g: Assembly, key: string, x: number, z: number, r: number, upper: boolean) {
  const wing = g.group(key, "暖房休息室", { translate: [x, 0, z] })
  wing.disc("lightwell", "air", 0, 0, 6, 16, r + 0.51)
  wing.disc("skirting", "cedar", 0, 0, 5, 6, r + 0.5)
  wing.disc("wall", "lobby", 0, 0, 6, 16, r).params = { r }
  wing.arc("sill", "brass", r, 6.1, 0.93)
  for (let j = 0; j < 12; j++) {
    const a = arc(j + 0.5, 12)
    wing.line("rib" + j, "shell", [polar(a, r + 0.5, 7), polar(a, r + 0.5, 13), polar(a, r + 2.3, 17.1)], 1.36)
    wing.line("trim" + j, "gilt", [polar(a, r + 1.5, 8), polar(a, r + 1.5, 13), polar(a, r + 3.23, 16.9)])
    wing.line("beam" + j, "seal", [polar(a, r, 16.6), polar(a, 1, 17.4)], 1.15)
    wing.line("light" + j, "lamp", [polar(a, r - 3, 12.5), polar(a, r - 3, 16.6)])
  }
  wing.disc("clear", "air", 0, 0, 20, 21, r + 8)
  wing.disc("roof", "steel", 0, 0, 16, 18, r + 1, r + 3)
  wing.disc("shelf", "shell", 0, 0, 18, 20, r + 3.5)
  wing.arc("inlay", "brass", r + 3.5, 18.33, 0.94)
  wing.arc("rail", "fence", r + 3.2, 20.4, 0)
  wing.disc("garden", "bed", 0, 0, 19, 21, r + 2).params = { offset: x }
  if (upper) {
    const v = wing.group("upper", "玻璃值班室", { translate: [0, 0, -3] })
    v.disc("deck", "alum", 0, 0, 19, 21, r - 1)
    v.disc("counter", "steel", 0, 0, 21, 24, 5.25)
    v.arc("screens", "led", 5.6, 24, 0.91)
    v.arc("sill", "bronze", r - 3, 21, 0.93)
    v.arc("bars", "steel", r - 3, 27, 1.27)
    v.skin("glass", "glass", 30, 1, (t, w) => polar(0.24 + t * (TAU - 0.48), r - 3 - w, 21 + 6 * w))
    for (let j = 0; j < 10; j++) {
      const t = arc(j + 0.5, 10)
      v.line("column" + j, "pearl", [polar(t, r - 2, 21), polar(t, r - 4, 26), polar(t, r - 2, 28)], 1.04)
    }
    v.disc("lid", "shell", 0, 0, 28, 30, r - 1)
    v.arc("trim", "gilt", r - 0.72, 28.3, 0.91)
    v.disc("tray", "bed", 0, 0, 29, 31, r - 2).params = { offset: z }
  }
  for (const k of [-1, 1]) {
    const id = "bench" + k
    wing.box(id, "zinc", [k * 7, 6.5, 3], [2, 1, 6])
    wing.box(id + "-rest", "cyan", [k * 8.5, 7.1, 3], [1, 2.2, 6])
    wing.box(id + "-table", "oak", [k * 5, 7.5, 3], [2, 1, 4])
    wing.box(id + "-leg", "teak", [k * 5, 6.5, 3], [2, 1, 2])
    wing.box(id + "-book", "foundry", [k * 5.5, 8.5, 3.5], [1, 1, 1])
    wing.box(id + "-pot", "shell", [k * 7, 7, -2], [3, 2, 3])
    wing.oval(id + "-leaves", "green", [k * 7, 9.8, -2], [2.4, 2.4, 2.4])
    wing.oval(id + "-petals", "blush", [k * 7, 11.2, -2], [2.25, 1.77, 2.25])
  }
}

function sign(portal: Assembly) {
  // 迎宾厅的三叶太阳徽，轮廓与内池的泉心呼应。
  const g = portal.group("medal", "日芒徽章", { translate: [0, 23, 2.5] })
  g.disc("dial", "navy", 0, 0, -1.5, 1, 5.15).transform = { rotate: [90, 0, 0] }
  g.line(
    "rim",
    "gilt",
    samples(27, (u) => [5.3 * sin(TAU * u), 5.3 * cos(TAU * u), 1]),
    1.2,
  )
  for (let j = 0; j < 3; j++) {
    const t = arc(j, 3)
    g.line(
      "petal" + j,
      "hotLight",
      samples(6, (u) => [3.8 * u * sin(t + 0.7 * u), 3.8 * u * cos(t + 0.7 * u), 1.67]),
    )
  }
  g.oval("heart", "whiteLight", [0, 0, 1.7], [1.22, 1.22, 1.22])
}

function gate(g: Assembly, south: boolean) {
  const p = g.group(south ? "south" : "north", south ? "迎春门" : "凝雪门", {
    translate: south ? [-18, 0, 135] : [0, 0, -133],
    rotate: south ? 0 : 180,
  })
  const w = south ? 13 : 11
  for (let n = 0; n < 5; n++) {
    const dz = -n * 14.5
    const q = p.group("bay" + n, "门廊 " + (n + 1), { translate: [0, 0, dz] })
    const root = n === 0
    const r = root ? w : 9.25
    const rib = (u: number, offset: number, z: number): Point => [
      (r + offset) * cos(PI * u),
      10.6 + ((root ? 9.6 : 5.3) + offset) * sin(PI * u),
      z,
    ]
    for (const k of [-1, 1]) {
      const id = "left" + k
      q.box(id + "-shoe", "navy", [k * r, 7.5, 0], [root ? 5 : 3.5, 3, root ? 6 : 4])
      q.box(id + "-trim", "brass", [k * r, 8.5, 0], [root ? 5.3 : 3.8, 1, root ? 6.3 : 4.2])
      q.box(id + "-leg", "shell", [k * r, 12, 0], [root ? 4 : 3, 10, root ? 5 : 3.4])
      q.box(id + "-panel", "steel", [k * r, 12, 0.3], [root ? 1.7 : 1.4, 9, root ? 5.5 : 3.9])
      q.box(id + "-light", "hotLight", [k * r, 11.5, root ? 3.4 : 2.4], [1.45, 5, 1.45])
      q.line(
        id + "-wing",
        "pearl",
        [
          [k * r, 12, 0],
          [k * (r + 2), 16, 0],
          [k * (r + 6), 17.7, 0],
        ],
        1.65,
      )
      if (root) {
        q.line(
          id + "-tie",
          "alum",
          [
            [k * r, 16, 0],
            [k * r, 18, -3],
            [k * 9, 17, -15],
          ],
          1.86,
        )
        q.line(id + "-tielight", "lamp", [
          [k * r, 15, 0],
          [k * r, 17, -3],
          [k * 9, 16, -15],
        ])
      }
    }
    q.line(
      "arch",
      "shell",
      samples(18, (u) => rib(u, 0, 0)),
      root ? 2.25 : 1.56,
    )
    q.line(
      "rim",
      "brass",
      samples(18, (u) => rib(u, -0.38, root ? 2.07 : 1.41)),
      1.02,
    )
    q.line(
      "filigree",
      "lamp",
      samples(18, (u) => rib(u, root ? -1.42 : -1.05, root ? 1.66 : 1.22)),
    )
    if (!root) {
      q.box("chord", "steel", [0, 17, 0], [3, 3, 3])
      q.box("lantern", "hotLight", [0, 14.5, 0], [2, 2, 2])
      for (const k of [-1, 1]) {
        q.line(
          "streak" + k,
          "brass",
          [
            [4 * k, 17, 0.2],
            [4 * k, 17, 14.4],
          ],
          0.89,
        )
        q.line("lamp" + k, "whiteLight", [
          [4 * k, 16.2, 4.3],
          [4 * k, 16.2, 10.4],
        ])
      }
    } else {
      q.skin("canopy", "alum", 18, 3, (u, v) => rib(u, 2.15, -14 * v))
      q.line(
        "wreath",
        "ivy",
        samples(18, (u) => rib(u, 2.54, -0.5)),
        1.35,
      )
      q.line(
        "roses",
        "rose",
        samples(18, (u) => rib(u, 3.38, -0.4)),
        0.97,
      )
    }
  }
  if (south) sign(p)
  else {
    p.box("keystone", "navy", [0, 21, 0], [8, 4, 5])
    p.box("keystone-trim", "status", [0, 21, 2.5], [6, 1, 1])
    for (const k of [-1, 1])
      p.line(
        "pin" + k,
        "gilt",
        [
          [k * 3, 22, 0],
          [k * 3, 25, 0],
        ],
        0.92,
      )
  }
}

export function entries() {
  const g = new Assembly("vestibule", "南北门与访客回廊")
  gate(g, true)
  gate(g, false)
  lobby(g, "west", -46, 120, 15, true)
  lobby(g, "east", 55, 113, 16, false)
  stairs(g, "center", -4, 78, true)
  for (const sign of [-1, 1]) {
    stairs(g, "step" + sign, sign * 66, -23, false)
    g.box("opening" + sign, "air", [sign * 78, 20.5, 0.5], [14, 1, 11])
    g.box("path" + sign, "alum", [sign * 82, 19.5, 0.5], [22, 1, 11])
    g.box("pad" + sign, "shell", [sign * 66, 19.5, 7], [10, 1, 6])
    g.box("foot" + sign, "steel", [sign * 66, 12, 7.5], [3, 14, 3])
    g.box("sill" + sign, "fence", [sign * 60.5, 20.5, 2.5], [1, 1, 16])
    g.box("edge" + sign, "fence", [sign * 66, 20.5, 9.5], [10, 1, 1])
  }
  bridge(g, "drift", 16, 61, false)
  bridge(g, "service", 18, 100, true)
  return g.node
}
