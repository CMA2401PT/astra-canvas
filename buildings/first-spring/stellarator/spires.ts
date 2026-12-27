import type { Fills, Point } from "astra-canvas"
import { Assembly, TAU, arc, sin, cos, polar } from "./shapes.ts"
import { axis } from "./magnets.ts"

// 按南侧主观景线错开塔尖的高低和投影。相邻几座共享立面细部，冠部不同。
export const masts = [
  { bearing: -41, radius: 125, height: 71, wings: 1, deck: 35 },
  { bearing: 48, radius: 124, height: 85, wings: 2, deck: 42 },
  { bearing: 118, radius: 126, height: 117, wings: 3, deck: 55 },
  { bearing: 196.5, radius: 128, height: 103, wings: 1, deck: 46 },
  { bearing: 257, radius: 125, height: 124, wings: 2, deck: 59 },
] as const
export const towerFills: Fills = {
  fins: {
    name: "散热鳍片",
    preview: "steel",
    apply({ local: [x, y, z], params: { h } }) {
      const q = (y - 20) / (h - 20)
      const r = Math.hypot(x, z),
        a = Math.atan2(x, z)
      if (r < 7.7 - q * 3.6 && r > 2.8) return
      if (r <= 2.8) return r < 2 ? "abyss" : "cyan"
      const slot = cos(16 * a)
      if (slot > 0.42) return y % 8 < 1.4 ? "lamp" : "navy"
      return sin(8 * a) < 0 ? "steel" : "seal"
    },
  },
  office: {
    name: "塔座暖房",
    preview: "glass",
    apply({ local: [x, y, z], params: { r } }) {
      const d = r - Math.hypot(x, z),
        a = Math.atan2(x, z)
      if (d > 1.35) return
      if (z > 0 && Math.abs(x) < 2.5 && y < 12) return
      if (cos(12 * a) > 0.84) return "steel"
      if (y % 5 < 1) return "brass"
      return sin(3 * a) < 0.38 ? "glass" : "warmglass"
    },
  },
}
function floor(g: Assembly, name: string, y: number, radius: number, lamps: number) {
  g.disc(name + "-collar", "navy", 0, 0, y - 2, y, radius - 3, radius - 0.3)
  g.disc(name + "-ledge", "alum", 0, 0, y, y + 1, radius + 0.2)
  g.arc(name + "-trim", "brass", radius, y + 0.32, 1.07)
  g.arc(name + "-guard", "fence", radius - 0.42, y + 1.6, 0)
  for (let k = 0; k < lamps; k++) {
    const a = arc(k, lamps)
    g.line(
      name + "-mark" + k,
      k % 3 === 0 ? "whiteLight" : "gilt",
      [polar(a, radius - 1.3, y - 1.3), polar(a, radius + 0.45, y + 0.7)],
      0.95,
    )
  }
}

function rod(g: Assembly, base: number, tip: number, r: number) {
  const collar = base + (tip - base) * 0.38
  g.disc("damp", "steel", 0, 0, base, collar, r * 1.38, r * 0.96)
  g.disc("ring", "gilt", 0, 0, collar - 1, collar + 1, r * 1.39)
  g.disc("core", "brass", 0, 0, collar, tip - 3, r * 0.96, 0.99)
  g.disc("tip", "whiteLight", 0, 0, tip - 3, tip, 1)
  g.disc("red", "foundry", 0, 0, tip, tip + 1.3, 0.91)
  if (r >= 1.5)
    for (let k = 0; k < 3; k++) {
      const a = arc(k, 3)
      g.line("stay" + k, "pearl", [polar(a, r * 1.26, base), polar(a, r * 1.17, collar - 2)], 0.91)
      g.line("ray" + k, "gilt", [polar(a, r * 0.91, collar + 1), polar(a, 0.83, tip - 3)])
    }
}

function receiver(g: Assembly, y0: number, y1: number, j: number) {
  const depth = y1 - y0
  g.disc("mast", "navy", 0, 0, y0, y1 - 4, 3.6, 2)
  for (let k = 0; k < 5; k++) {
    const t = arc(k, 5)
    g.line("bar" + k, k === 2 ? "amber" : "titanium", [polar(t, 3.7, y0), polar(t, 2.2, y1 - 4)], 1)
  }
  const y = y0 + 0.6 * depth
  g.disc("head", "steel", 0, 0, y - 1.67, y + 2, 4.25)
  g.arc("belt", j % 2 === 0 ? "status" : "lamp", 4.27, y, 1.13)
  g.disc("crown", "alum", 0, 0, y1 - 4, y1 - 2, 2.2, 3.7)
  g.disc("sensor", "brass", 0, 0, y1 - 2, y1, 4.2, 3.2)
  g.arc("optic", "gilt", 3.5, y1, 0)
  g.disc("tip", "whiteLight", 0, 0, y1, y1 + 2, 1.8, 1.2)
}

function tower(g: Assembly, i: number) {
  const { bearing: angle, radius, height, wings, deck } = masts[i]
  const a = (angle * TAU) / 360,
    [x, , z] = polar(a, radius, 0)
  const floorRadius = wings === 1 ? 13 : 15
  const mark = g.group("spire" + i, ["校准塔", "磁场监测", "冷却分配", "极光接收", "垂直输运"][i], {
    translate: [x, 0, z],
    rotate: angle,
  })
  const plinth = mark.group("plinth", "塔基暖房")
  plinth.disc("clear", "air", 0, 0, 20, 21, floorRadius + 4.3)
  plinth.disc("drum", "office", 0, 0, 6, 18, floorRadius).params = { r: floorRadius }
  plinth.disc("core", "steel", 0, 0, 6, 18, 5)
  plinth.arc("step", "shell", floorRadius, 6.45, 0.89)
  plinth.arc("lower", "bronze", 5, 7.5, 0.95)
  plinth.arc("lowerLight", "lamp", 5, 11.5, 0.95)
  for (let j = 0; j < 12; j++) {
    const t = arc(j + 0.5, 12)
    plinth.line(
      "col" + j,
      "shell",
      [polar(t, floorRadius + 0.5, 7), polar(t, floorRadius + 0.5, 14), polar(t, floorRadius + 2.4, 17.7)],
      1.22,
    )
    plinth.line("lum" + j, "hotLight", [polar(t, floorRadius + 1.6, 8), polar(t, floorRadius + 1.6, 13)])
  }
  floor(plinth, "garden", 19, floorRadius + 3, 12)
  plinth.arc("bed", "ivy", floorRadius + 1, 20.4, 1.27)
  const chamber = mark.group("trunk", "热交换塔")
  const collar = height - 31
  chamber.disc("body", "fins", 0, 0, 20, collar, 9.5, 5.9).params = { h: collar }
  chamber.disc("root", "seal", 0, 0, 20, 22, 11, 9.2)
  for (let j = 0; j < 8; j++) {
    const t = arc(j + 0.5, 8)
    chamber.line(
      "stile" + j,
      j % 2 === 0 ? "pearl" : "titanium",
      [polar(t, 12.4, 20.5), polar(t, 9.3, 26), polar(t, 6, collar)],
      j % 2 === 0 ? 1.65 : 1.05,
    )
    chamber.line("band" + j, j % 4 === 0 ? "amber" : "gilt", [
      polar(t, 13.8, 21.6),
      polar(t, 10.7, 27),
      polar(t, 7.2, collar),
    ])
    if (j % 2 === 1) chamber.line("web" + j, "navy", [polar(t, 9.6, deck - 9), polar(t, 11.6, deck - 3)], 1.47)
  }
  floor(chamber, "service", deck, 12.4, 8)
  if (collar > deck + 16) {
    chamber.arc("bridge", "brass", 7.1, deck + 10, 0.9)
    chamber.arc("light", "lamp", 7.1, deck + 11, 0)
  }
  const upper = mark.group("upper", "塔冠")
  floor(upper, "dispatch", collar, 8.6, 6)
  upper.disc("lantern", "panel", 0, 0, collar + 0.8, collar + 6, 5.9, 5.1)
  upper.disc("lantern-roof", "brass", 0, 0, collar + 6, collar + 8, 6.1, 4.7)
  for (let j = 0; j < 8; j++) {
    const t = arc(j, 8)
    upper.line(
      "pillar" + j,
      j % 2 === 0 ? "hotLight" : "pearl",
      [polar(t, 5.85, collar + 1.5), polar(t, 5.41, collar + 6.1)],
      0.95,
    )
  }
  rod(upper.group("antenna", "定向天线"), collar + 8, height, 2.3)
  if (i === 2 || i === 4) {
    const s = i === 4 ? -1 : 1
    upper.line(
      "beam",
      "steel",
      [
        [-8 * s, collar + 15, 0],
        [7 * s, collar + 15, 0],
      ],
      0.98,
    )
    upper.line("wire", "cable", [
      [-8 * s, collar + 15, 0],
      [0, height - 6, 0],
      [7 * s, collar + 15, 0],
    ])
    upper.line(
      "whip",
      "gilt",
      [
        [7 * s, collar + 10, 0],
        [7 * s, collar + 21, 0],
      ],
      0.95,
    )
    upper.line(
      "tip",
      "lamp",
      [
        [7 * s, collar + 21, 0],
        [7 * s, collar + 23, 0],
      ],
      0.93,
    )
  }
  if (i === 4) {
    const sight = upper.group("sight", "三轴指向仪", { translate: [0, collar + 15, 0] })
    sight.arc("rim", "gilt", 7.8, 0, 0.94).transform = { rotate: [44, 0, 15] }
    sight.arc("inclination", "brass", 7.6, 0, 0.88).transform = { rotate: [-52, 0, 18] }
  }
  if (i === 2)
    for (const k of [-1, 1]) {
      const side = upper.group("flag" + k, "翼形接收器")
      side.line(
        "strut",
        "shell",
        [
          [5 * k, collar, 0],
          [9 * k, collar + 8, 0],
          [10 * k, collar + 18, 0],
        ],
        1.21,
      )
      side.line("edge", "gilt", [
        [8 * k, collar + 4, 0],
        [10 * k, collar + 9, 0],
        [10 * k, collar + 23, 0],
      ])
      side.line("filament", "cable", [
        [10 * k, collar + 21, 0],
        [4 * k, collar + 7, 0],
      ])
    }
  for (let j = 0; j < wings; j++) {
    const t = wings === 1 ? -1.12 : [1.32, -1.32, 0.45][j]
    const arm = mark.group("petal" + j, "伴塔", { translate: polar(t, 12, 0), rotate: (t * 360) / TAU })
    const y = deck + 7 + (j === 0 ? 7 : 0) + (i === 2 ? 5 : 0)
    arm.line(
      "fork",
      "steel",
      [
        [0, deck - 7, -5],
        [0, deck - 1, 0],
      ],
      1.84,
    )
    arm.line(
      "feed",
      "cyan",
      [
        [0, 22, 0],
        [0, deck - 2, 0],
      ],
      1.35,
    )
    if ((j + i) % 2 === 0) receiver(arm, deck, y, j)
    else rod(arm, deck, y + 5, 1.8)
  }

  // 服务梯桥从塔内侧接入磁环护套，下方有一根回水管。
  const [ax, ay, az] = axis(a)
  const link: Point = [ax, ay - 12, az]
  const at = (h: number, advance: number, o = 0) => polar(a, radius - advance, h, o)
  for (const k of [-1, 1]) {
    g.line("link" + i + "-" + k, "steel", [at(deck - 2, 6, k * 2.5), at(deck - 2, 18, k * 2.5), link], 1.55)
    g.line(
      "chute" + i + "-" + k,
      k === 1 ? "cyan" : "brass",
      [at(deck - 4, 6, k * 2.5), at(deck - 4, 18, k * 2.5), [ax, ay - 12.5, az]],
      1.22,
    )
  }
  g.line("inspector" + i, "alum", [at(deck, 6), at(deck, 18), [ax, ay - 10, az]], 1.94)
}

export function towers() {
  const g = new Assembly("spire", "仪器塔群")
  for (let i = 0; i < masts.length; i++) tower(g, i)
  return g.node
}
