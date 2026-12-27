import type { Point } from "astra-canvas"
import { abs, hypot, tau, PI } from "../atelier.ts"
import { Bay, p, radial, notch, polar } from "./joinery.ts"

function flight(g: Bay, s: number) {
  const id = s < 0 ? "west-" : "east-"
  // 阶梯边缘用侧板，不把楼梯整块填实。左右梯相差一个朝向。
  g.box(
    id + "stairs",
    (x, y, z) => {
      const h = 209 - abs(x)
      const v = y - h,
        d = abs(z - 468)
      if (d === 5 && v < -1 && v >= -5) return v === -5 ? "copper" : abs(x) % 4 === 0 ? "teal" : "ravine"
      if (d >= 4) {
        if (v === 1) return abs(x) % 6 === 1 ? "lamp" : "teal"
        if (v === 0) return "brass"
        if (v >= -3 && v <= -1) return abs(x) % 6 === 1 ? "iron" : "blue"
        return
      }
      if (!v) return s > 0 ? "stepW" : "stepE"
      if (v === -1) return d === 2 ? "copper" : "ebony"
      if (v === -2 && d < 2) return abs(x) % 4 === 0 ? "lamp" : "teal"
    },
    [s * 17, 147, 463],
    [s * 55, 193, 473],
    "stone",
    "可步行的石梯",
  )
  g.box(
    id + "landing",
    (x, y, z) => {
      const d = abs(z - 468)
      if (y === 153) return d > 3 ? "copper" : d === 3 ? "peacock" : x % 5 === 0 ? "pearl" : "basalt"
      if (y > 153) return d > 3 && abs(x) <= 58 ? "grille" : undefined
      if (d === 4 || (d === 3 && y === 152)) return "teal"
      if (y === 152) return "ravine"
    },
    [s * 56, 151, 464],
    [s * 64, 154, 472],
    "basalt",
    "展廊平台",
  )
  // 电缆沿斜向穿过几道短吊柱。
  for (const z of [463, 473]) {
    g.rod(id + "strut-" + z, "brass", [p(17 * s, 194, z), p(55 * s, 156, z)])
    g.rod(id + "cord-" + z, "peacock", [p(17 * s, 187, z), p(55 * s, 149, z)], 0.81)
    g.cable(
      id + "high-" + z,
      "teal",
      [p(18 * s, 208, z), p(29 * s, 190, z), p(44 * s, 174, z), p(55 * s, 171, z)],
      0.81,
    )
    for (const i of [0, 1, 2, 3, 4]) {
      const x = 20 + 8 * i,
        a = x * s,
        t = 209 - x
      const tag = id + z + "-" + i
      g.box(tag + "-pin", "copper", [a, t - 5, z], [a, t + 1, z])
      g.box(tag + "-tower", "grille", [a, t + 2, z], [a, t + 8, z])
      g.box(tag + "-lantern", "ochre", [a, t + 3, z])
    }
  }
  for (const j of [0, 1, 2]) {
    const x = s * (24 + 12 * j),
      y = 209 - abs(x)
    g.box(id + "tie-" + j, "copper", [x, y + 10, 462], [x, y + 10, 474])
    for (const z of [462, 474]) {
      const code = id + j + "-" + z
      g.box(code + "-iron", "blue", [x, y - 5, z], [x, y + 9, z])
      g.box(code + "-wedge", "peacock", [x - 1, y + 8, z], [x + 1, y + 9, z])
      g.sphere(code + "-stone", "lamp", p(x, y + 7, z), 1.5)
      g.cable(code + "-stay", "brass", [p(x, y + 10, z), p(x + 3 * s, y + 20, z), p(x + 7 * s, 225, z)])
    }
    g.box(id + "tie-lamp-" + j, "lamp", [x, y + 10, 466], [x, y + 10, 470])
  }
}

function plinth(g: Bay, s: number) {
  const id = s < 0 ? "folio-" : "cylinder-",
    cx = 100 * s,
    cz = 472
  // 两座托盘以相同旋转节距刻八个观测方位，托盘中部留空，顶面承接展品。
  g.box(
    id + "seat",
    (x, y, z) => {
      const u = x - cx,
        v = z - cz,
        r = hypot(u, v),
        d = radial(8, u, v),
        rib = radial(32, u, v)
      if (y === 121 && r <= 28.22) {
        if (r > 27.1) return "brass"
        if (r > 25.3) return d < 1.03 ? "ochre" : "green"
        if (r > 24.6) return "copper"
        if (r > 15.1) return d < 0.76 ? "white" : d < 1.53 ? "teal" : notch(6, r) < 0.62 ? "blue" : "ravine"
        if (r > 13.7) return "lamp"
        return d < 0.6 ? "brass" : "peacock"
      }
      if (y > 121) return
      const h = y - 105,
        edge = 17 + h * 0.63 + (h > 7 ? 1.5 : 0)
      if (r > edge + 0.94 || r < edge - 1.18) return
      if (d < 1.21) return h % 3 === 1 ? "ochre" : "copper"
      if (h === 15 || h === 3) return "brass"
      if (h === 8 || h === 12) return "teal"
      if (rib < 0.86 && h >= 10) return "blue"
      if (rib < 0.63 && h < 7) return "lamp"
      return "ebony"
    },
    [cx - 30, 105, cz - 30],
    [cx + 30, 121, cz + 30],
    "teal",
    "八角承台",
  )
  for (let i = 0; i < 8; i++) {
    const t = ((i + 0.5) * PI) / 4,
      code = id + "curve-" + i
    const q = (r: number, h: number): Point => polar(cx + 0.5, h + 0.5, cz + 0.5, r, t)
    g.rod(code, "teal", [q(11, 91), q(14, 107), q(24, 123)], 1.48)
    g.rod(code + "-edge", "brass", [q(13, 91), q(15, 106), q(26, 123)])
    g.sphere(code + "-hub", "copper", q(26.5, 122), 1.83)
    g.sphere(code + "-light", s < 0 ? "lamp" : "ochre", q(26.5, 123.5), 1.1)
  }
  g.box(
    id + "heel",
    (x, y, z) => {
      const u = x - cx,
        v = z - cz,
        r = hypot(u, v),
        k = y - 87,
        d = radial(12, u, v)
      if (r > 16.2 || (r < 10.2 && k < 18)) return
      if (k < 4 || k === 18) return k === 2 ? "peacock" : k === 1 ? "copper" : "ravine"
      if (r > 13.84 && d > 2.2) return
      if (d < 0.96) return k % 8 === 0 ? "lamp" : "teal"
      if (r > 12.4) return k % 6 === 3 ? "amber" : "basalt"
      if (d > 1.17) return "smoked"
    },
    [cx - 17, 87, cz - 17],
    [cx + 17, 105, cz + 17],
    "basalt",
    "压铸底座",
  )
  g.ring(id + "sole", "peacock", p(cx, 87, cz), 21, 0.9)
  g.ring(id + "line", "brass", p(cx, 89, cz), 18.42)
}

function platform(g: Bay, s: number) {
  const tag = s < 0 ? "reading-" : "spark-",
    cx = s * 100,
    cz = 472
  g.box(
    tag + "rim",
    (x, y, z) => {
      const u = x - cx,
        v = z - cz,
        d = hypot(u, v),
        r = radial(16, u, v),
        m = radial(8, u, v)
      const open = Math.abs(x) < 70 && ((v >= -9 && v <= 5) || (v >= 10 && v < 22))
      const p = y - 153
      if (d < 36 || d > 44.3) return
      if (p === 0) {
        if (d < 36.97 || d > 43.23) return m < 2.14 ? "ochre" : "copper"
        if (d < 38.18 || d > 42) return r < 0.64 ? "lamp" : "teal"
        if (r < 1) return m < 1.4 ? "bone" : "iron"
        if (notch(PI / 32, Math.atan2(u, v)) * d < 0.46 && abs(d - 40) < 1.18) return "blue"
        return m < 6 ? "stone" : "basalt"
      }
      if (p > 0) {
        if (!open && d > 43.05) return p === 1 ? "grille" : r < 0.86 ? "ochre" : undefined
        if (d < 37.1 && r > 1.9 && p === 1) return "glass"
        if (d < 37.39 && r <= 0.85 && p === 1) return "lamp"
        return
      }
      if (d > 42 && p >= -2) return p === -1 ? "ravine" : "teal"
      if (d < 37.58 && p > -4) return r < 0.92 ? "lamp" : p === -1 ? "peacock" : "copper"
      if (r < 1.22 && p > -4) return p === -3 ? "brass" : "blue"
      if (p === -1 && d < 41) return "ebony"
    },
    [cx - 45, 150, cz - 45],
    [cx + 45, 155, cz + 45],
    "teal",
    "环廊 · 十六个刻度",
  )
  g.ring(tag + "lip", "brass", p(cx, 149, cz), 40, 1.12)
  for (let i = 0; i < 16; i++) {
    const a = (tau * (i + 0.5)) / 16,
      q = (r: number, h: number, t = a) => polar(cx + 0.5, h + 0.5, cz + 0.5, r, t)
    const id = tag + "bracket-" + i
    g.cable(id, "basalt", [q(42, 152), q(43, 148), q(34, 135), q(30, 129), q(24, 116)], 1.14)
    g.rod(id + "-stripe", "copper", [q(41, 152), q(42, 148), q(33, 135), q(29, 129), q(24, 116)])
    g.rod(id + "-sole", "peacock", [q(37, 151), q(37, 147), q(34, 139), q(33, 135)])
    g.sphere(id + "-joint", "brass", q(34, 135), 1.86)
    g.sphere(id + "-button", i % 2 ? "ochre" : "lamp", q(32.7, 135), 1.24)
  }
}

// 从地脚弯向冠部的四副主肋。开放的上段让在穹顶漫游的玩家能看到整个展品。
function lantern(g: Bay, s: number) {
  const code = s < 0 ? "ink-" : "fire-",
    cx = s * 100
  const post = (d: number, t: number): Point => polar(cx + 0.5, 0, 472.5, d, t)
  for (let i = 0; i < 8; i++) {
    const a = (tau * (i + 0.5)) / 8
    const beam = (r: number, h: number, delta = 0): Point => {
      const [x, , z] = post(r, a + delta)
      return [x, h + 0.5, z]
    }
    const id = code + "rib-" + i
    // 上部梁脚向内退，给卷边和转角留出距离。
    g.cable(
      id,
      "basalt",
      [beam(37, 87), beam(41, 116), beam(46.5, 149), beam(44.4, 177), beam(35, 194), beam(21, 206), beam(8, 211)],
      1.65,
    )
    g.cable(
      id + "-casing",
      "teal",
      [beam(39, 87), beam(43, 116), beam(48, 149), beam(46, 177), beam(36.4, 195), beam(21, 208), beam(8, 213)],
      1.1,
    )
    g.cable(
      id + "-wire",
      "brass",
      [
        beam(36, 87),
        beam(39.3, 116),
        beam(45, 149),
        beam(42.84, 177),
        beam(33.7, 193),
        beam(21, 204),
        beam(8, 209),
      ],
      0.92,
    )
    g.cable(id + "-fire", "lamp", [beam(38, 116), beam(42.7, 145)])
    g.cable(id + "-flash", "pearl", [beam(42, 177), beam(32.63, 192), beam(21, 203), beam(8, 208)])
    for (const h of [121, 168, 193]) {
      const t = h === 121 ? 42 : h === 168 ? 45.3 : 36
      g.sphere(id + "-" + h, "copper", beam(t, h), 2.8)
      g.sphere(id + "-bulb-" + h, "ochre", beam(t - 2.3, h), 1.65)
    }
    g.rod(id + "-drop", "grille", [beam(38, 192), beam(38, 182)])
    g.sphere(id + "-dew", s > 0 ? "ochre" : "lamp", beam(38, 181), 1.37)
    if (i % 2 === 0)
      g.cable(id + "-sash", "amber", [
        beam(40, 88),
        beam(49, 115),
        beam(49, 155),
        beam(48, 177, -0.03),
        beam(48.7, 224, -0.06),
      ])
  }
  for (const [y, r] of [
    [105, 40],
    [181, 42],
    [195, 31],
    [202, 21],
    [207, 12],
    [211, 7],
    [220, 7],
  ]) {
    g.ring(code + "cap-" + y, y === 220 ? "peacock" : "teal", p(cx, y, 472), r, 1.19)
    if (y > 110) g.ring(code + "shaft-" + y, "brass", p(cx, y + 2, 472), r)
  }
  g.box(
    code + "gem",
    (x, y, z) => {
      const r = hypot(x - cx, z - 472),
        k = abs(y - 209)
      if (k > 8 || r > 1 + 8 - k) return
      if (r > 7.9 - k) return y % 4 === 0 ? "brass" : "peacock"
      if (k < 4 && r < 4) return
      return s < 0 ? "lamp" : "ochre"
    },
    [cx - 9, 201, 463],
    [cx + 9, 217, 481],
    "lamp",
    "穹顶吊灯",
  )
  for (let i = 0; i < 4; i++) {
    g.rod(
      code + "fix-" + i,
      "brass",
      [polar(cx + 0.5, 213.5, 472.5, 7, (i * PI) / 2), polar(cx + 0.5, 224.5, 472.5, 10, (i * PI) / 2)],
      1.04,
    )
  }
}

export function arcades() {
  const g = new Bay()
  for (const s of [-1, 1]) {
    plinth(g, s)
    lantern(g, s)
    flight(g, s)
    platform(g, s)
  }
  return g
}
