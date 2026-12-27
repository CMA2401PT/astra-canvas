import type { BuildContext, Fills, Node, Palette, Point } from "astra-canvas"
import { Assembly } from "./kit.ts"
import { Garden } from "./gardens.ts"

export const joinery: Palette = {
  oak: { name: "蜜色梣木", color: "#c8935f", texture: 0.34, pattern: "plank" },
  darkOak: { name: "热处理杉木", color: "#785042", texture: 0.39, pattern: "plank" },
  basin: { name: "温水镜池", color: "#3899a6", texture: 0.21, pattern: "water" },
  froth: { name: "出水口", color: "#ade4e7", texture: 0.24, pattern: "water" },
  sofa: { name: "陶红座椅", color: "#c05d41", texture: 0.21 },
  sand: { name: "杏色陶砖", color: "#d8bda0", texture: 0.21 },
}

export const marquee: Fills = {
  roofglass: {
    name: "蜂窝天幕",
    preview: "clear",
    apply({ local: [x, , z] }) {
      return Math.sin(z * 0.83 + x * 0.22) < -0.08 ? "mist" : "clear"
    },
  },
  carpet: {
    name: "入口地毯",
    preview: "sand",
    apply({ local: [x, , z] }) {
      const t = Math.floor(z),
        d = Math.floor(Math.abs(x - 8.5))
      return d === 5
        ? "brass"
        : d === 4
          ? "darkOak"
          : d === 3 && t % 4 === 0
            ? "lamp"
            : t % 3 === 0
              ? "sand"
              : "silk"
    },
  },
}

function stairs() {
  const a = new Assembly("entry")
  a.box("cut", "air", -1, 20, 69, 18, 25, 74)
  a.box("paving", "carpet", 4, 9, 87, 13, 10, 100)
  a.box("landing", "carpet", 2, 18, 70, 15, 20, 77)
  for (let i = 0; i < 10; i++) {
    const z = 86 - i,
      y = 10 + i
    a.box("step-" + i, "carpet", 2, y - 1, z, 15, y + 1, z + 1)
    for (const x of [1, 15]) {
      a.box("undercroft-" + i + "-" + x, "ink", x, 10, z, x + 1, y + 1, z + 1)
      a.box("flank-" + i + "-" + x, i % 4 === 0 ? "lamp" : "milk", x, y + 1, z, x + 1, y + 2, z + 1)
      a.box("guard-" + i + "-" + x, "brass", x, y + 2, z, x + 1, y + 3, z + 1)
    }
  }
  for (const x of [1, 15]) {
    a.box("foot-" + x, "lead", x - 1, 10, 73, x + 2, 18, 76)
    a.box("pier-" + x, "milk", x, 10, 71, x + 1, 21, 77)
    a.box("rail-" + x, "brass", x, 21, 71, x + 1, 22, 77)
    a.box("lamp-" + x, "lamp", x, 22, 74, x + 1, 23, 77)
  }
  a.box("way", "carpet", 2, 19, 44, 15, 20, 72)
  a.box("portal", "air", 2, 20, 49, 15, 29, 57)
  a.box("doorframe", "ink", 1, 29, 52, 16, 30, 55)
  a.box("header", "lamp", 2, 28, 53, 15, 29, 54)
  for (const x of [1, 15]) {
    a.box("jam-" + x, "brass", x - 1, 20, 51, x + 2, 29, 55)
    a.box("edge-" + x, "lamp", x, 20, 55, x + 1, 29, 56)
  }
  return a.group("南面入口与观景长阶")
}

function canopy() {
  const a = new Assembly("canopy")
  function pt(u: number, t: number): Point {
    return [
      8.5 + u * (10.5 + 10 * t),
      29.5 + 2.5 * t + u * u * (1 + 6 * t) - Math.sin(t * Math.PI) * 1.9,
      54 + 20 * t + Math.cos(u * Math.PI) * 2.35 * t,
    ]
  }
  const width = (t: number) => Array.from({ length: 25 }, (_, i) => pt(i / 12 - 1, t))
  const length = (u: number) => Array.from({ length: 13 }, (_, i) => pt(u, i / 12))
  for (let i = 0; i < 6; i++) {
    a.sleeve("panel-" + i, "roofglass", width(i / 6), width((i + 1) / 6), undefined, false)
    if (i % 2 === 0) a.line("hoop-" + i, "silk", width(i / 6))
  }
  for (let i = -4; i <= 4; i++) {
    a.line("purlin-" + i, i % 2 === 0 ? "milk" : "oak", length(i / 4), i % 2 === 0 ? 0.88 : 0)
    if (i % 2 === 0)
      a.line(
        "lamp-" + i,
        "gilt",
        length(i / 4).map(([x, y, z]) => [x, y - 0.96, z]),
      )
  }
  a.line("wing", "milk", width(1), 1.43)
  a.line(
    "nose",
    "brass",
    width(1).map(([x, y, z]) => [x, y, z + 1.32]),
  )
  a.line(
    "illumination",
    "lamp",
    width(1).map(([x, y, z]) => [x, y - 0.88, z + 1.14]),
  )
  for (const dir of [-1, 1]) {
    const x = 8.5 + dir * 10.5
    for (const [tag, t] of [
      ["foot", 0.22],
      ["bow", 0.72],
    ] as const) {
      const z = 54 + t * 20
      const foot: Point = [x, 20, z]
      const fork: Point = [x + dir, 26, z]
      a.disk(tag + "-base-" + dir, "ink", x, 20, z, 2.03, 1)
      a.line(tag + "-rib-" + dir, "milk", [foot, fork, pt(0.89 * dir, t)], 1.27)
      a.line(tag + "-small-" + dir, "oak", [fork, pt(0.43 * dir, t)], 0.96)
      a.line(tag + "-gold-" + dir, "gilt", [[x - dir, 20, z], [x, 25, z], pt(0.6 * dir, t)])
    }
  }
  return a.group("双翼采光雨棚")
}

export function bench(a: Assembly, id: string, x: number, y: number, z: number, w: number, dir = 1) {
  a.box(id + "-frame", "ink", x, y, z, x + w, y + 1, z + 1)
  a.box(id + "-seat", "oak", x, y + 1, z, x + w, y + 2, z + 2)
  a.box(id + "-back", "darkOak", x, y + 1, z + dir, x + w, y + 3, z + dir + 1)
  for (const u of [0, w - 1]) a.box(id + "-arm-" + u, "brass", x + u, y + 1, z, x + u + 1, y + 3, z + 2)
}

export function lamp(a: Assembly, id: string, x: number, y: number, z: number, h: number) {
  a.box(id + "-post", "lead", x, y, z, x + 1, y + h, z + 1)
  a.box(id + "-stem", "brass", x, y + h - 2, z, x + 1, y + h - 1, z + 1)
  a.box(id + "-lens", "lamp", x, y + h - 1, z, x + 1, y + h + 1, z + 1)
  a.box(id + "-cap", "ink", x, y + h + 1, z, x + 1, y + h + 2, z + 1)
}

function square({ random }: BuildContext) {
  const g = new Garden("orchard", random)
  g.bed("plum", -38, 10, 75, -8, 86, [
    [-34, 80, 12],
    [-21, 81, 16],
    [-14, 80, -12],
  ])
  g.bed("pair", 26, 10, 75, 53, 86, [
    [32, 81, -14],
    [36, 80, -9],
    [44, 79, 14],
  ])
  g.bed("slope", -89, 10, 60, -77, 72, [
    [-84, 67, -13],
    [-81, 64, 15],
  ])
  g.bed("field", 76, 10, 48, 92, 63, [
    [80, 53, 16],
    [87, 57, 11],
    [81, 58, -11],
  ])
  for (const x of [-7, 19]) {
    g.box("stone-" + x, "lead", x, 10, 76, x + 5, 11, 86)
    g.box("pond-" + x, "basin", x + 1, 10, 77, x + 4, 11, 85)
    g.box("jet-" + x, "froth", x + 2, 10, 78, x + 3, 13, 79)
    lamp(g, "post-" + x, x + 2, 10, 85, 6)
  }
  bench(g, "west", -12, 20, 63, 7)
  bench(g, "east", 20, 20, 63, 6)
  bench(g, "upper", -11, 35, 48, 8)
  bench(g, "landing", 6, 35, 49, 7)
  bench(g, "view", 42, 35, 25, 7)
  for (const [i, [x, y, z, h]] of [
    [-63, 20, 58, 6],
    [-13, 20, 68, 7],
    [24, 20, 67, 7],
    [52, 20, 59, 7],
    [78, 20, 30, 8],
    [-65, 35, 46, 6],
    [-11, 35, 54, 8],
    [17, 35, 54, 7],
    [39, 35, 43, 7],
    [56, 35, 20, 7],
    [-53, 49, 42, 6],
    [-14, 49, 42, 6],
    [14, 49, 10, 5],
    [52, 49, -40, 6],
  ].entries())
    lamp(g, "lantern-" + i, x, y, z, h)
  return g.group("入口樱花园与歇脚台")
}

export function portico(ctx: BuildContext): Node[] {
  return [stairs(), canopy(), square(ctx)]
}
