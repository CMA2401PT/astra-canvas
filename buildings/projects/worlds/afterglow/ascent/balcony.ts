import type { Point } from "astra-canvas"
import { Joinery, grain, mix, seq } from "@/shared/lib/joinery.ts"
import { ascentPath, galleryWalk, portWalk, scarfWalk } from "./path.ts"

// 回弧前的窄桥向下弯进云里，最后一道拱与回廊入口齐平，不在入口另立一对灯柱。
function inClouds(g: Joinery): void {
  const { at } = galleryWalk
  const piers = [14, 39, 65, 86]
  for (const side of [-1, 1]) {
    const edge = g.group(side > 0 ? "in" : "out")
    const d = 3.21 * side
    edge.line("gilt", "gold", seq(38, t => at(14 + 72 * t, d, -1.2)), .94)
    edge.line("rail", "paper", seq(38, t => at(14 + 72 * t, d, .65)), .92)
    for (const [i, s] of piers.entries()) {
      const p = edge.group("brace-" + i)
      p.line("post", "stone", [at(s, d, 1), at(s, d, -15), at(s, 0, -21)], 1.14)
      p.oval("ring", "gold", at(s, d, -15), [1.75, 1.12, 1.75])
      if (i !== 3) {
        p.line("lamp", "bronze", [at(s, d, 1), at(s, d, 4)], .9)
        p.oval("light", "amber", at(s, d, 4), [1, 1.61, 1])
      }
      if (i === 0) continue
      const bow = (depth: number, off: number) => seq(16, t => {
        const a = t * Math.PI
        return at(mix(piers[i - 1], s, .5 - .5 * Math.cos(a)), side * off, -depth + 10 * Math.sin(a))
      })
      p.line("arch", "stone", bow(15, 3), 1.22)
      p.line("binding", "edge", bow(15.42, 3.97), .78)
    }
    edge.line("branch", "edge", seq(19, t => scarfWalk.at(10 + 19 * t, side * 2.84, .66)), .82)
    edge.line("shoulder", "stone", seq(19, t => scarfWalk.at(3 + 31 * t, side * 2.16, -4 - 55 * (t - .5) ** 2)), 1.37)
  }
  for (const [i, s] of piers.entries()) {
    g.line("point-" + i, "copper", [at(s, 0, -20), at(s, 0, -25)], 1.01)
    g.oval("gem-" + i, "flame", at(s, 0, -25.25), [1.28, 1.64, 1.28])
  }
  g.line("root", "shade", [scarfWalk.at(3, 0, -2.5), scarfWalk.at(3, 0, -19)], 2.71)
  g.line("leaf", "gold", [scarfWalk.at(3, 0, -19), at(14, 0, -21)], 1.08)
}

// 从海上带来一小片花枝。花沿着同一根藤着生，长短随风，不遮挡旅人身旁的落脚处。
function vines(g: Joinery, x: number, count: number, seed: number): void {
  g.box("ledge", "green", [x, 768.8, 118.9], [count + 2, 1.48, 2.81])
  g.box("earth", "bronze", [x, 769.8, 118.9], [count + 1, 1, 2.15])
  for (let i = 0; i < count; i++) {
    const branch = g.group("branch-" + i)
    const u = grain(i, 1, seed), v = grain(i, 2, seed)
    const length = 2 + 14 * u ** 1.8
    const point = (t: number): Point => [
      x + i + .5 - count / 2 - t * (v + 1.2) + .69 * Math.sin(8 * t + i),
      770.61 + v * 1.23 - t * length,
      118.35 + Math.min(2.7, 16.8 * t) + .5 * Math.sin(6.32 * t + 5 * u),
    ]
    branch.line("vine", "darkLeaf", seq(12, point), .89)
    for (let f = 0; f < 6; f++) {
      const at = point(f / 6)
      const r = 1.61 - f * .12
      branch.oval("leaf-" + f, f % 3 === 1 ? "fern" : "darkLeaf", at, [r, r * .92, r])
      if (f > 1 && grain(seed * i, f) < .75) continue
      const [a, b, c] = at
      const color = ["blush", "petal", "coral", "blush", "petal", "flame"][(i + f) % 6]
      branch.oval("flower-" + f, color, [a - .33, b + (f ? .1 : r), c + (f ? r : 0)], [1.25, 1.03, 1.18])
    }
  }
}

// 旅人脚下是一座朝海面合拢的花台。十二条肋从窗格和转角汇到同一盏灯。
function prow(g: Joinery): void {
  const spindle: Point = [-162.5, 724.5, 104]
  const edges: [number, number][] = [
    [-184, 118], [-173, 118], [-162.5, 118], [-152, 118], [-141, 118],
    [-141, 104], [-141, 90], [-152, 90], [-162.5, 90], [-173, 90], [-184, 90], [-184, 104],
  ]
  for (const [i, [x, z]] of edges.entries()) {
    const post = g.group("column-" + i)
    const [a, b] = edges[(i + 1) % edges.length]
    const t0 = 747 + .23 * Math.abs(x + 162.5)
    const curve = (r: number, y: number): Point => [mix(spindle[0], x, r), y, mix(spindle[2], z, r)]
    post.line("stem", "stone", [
      curve(.98, 767), curve(1, t0), curve(.87, t0 - 8), curve(.39, 735), spindle,
    ], 1.44, true)
    post.line("fillet", "edge", [
      curve(1.075, 767), curve(1.07, t0), curve(.96, t0 - 8), curve(.44, 734), spindle,
    ], .89, true)
    post.cylinder("capital", "shade", [x, 764, z], 2.37, 3.4, 2.83)
    post.cylinder("step", "gold", [x, 765.1, z], 3.01, 1.17)
    post.cylinder("socket", "green", [x, t0 + 2.2, z], 2, 2.18, 2.08)
    post.cylinder("lip", "gold", [x, t0 + .85, z], 2.32, 1.33)
    const arch = (y: number) => seq(14, t => {
      const c = .5 - .5 * Math.cos(t * Math.PI)
      return [mix(x, a, c), y + 7 * Math.sin(t * Math.PI), mix(z, b, c)] as Point
    })
    post.line("rib", "stone", arch(755), 1.46)
    post.line("gilt", "gold", arch(753.9), .91)
    post.line("eave", "paper", [[x, 763, z], [a, 763, b]], 1.45)
    const mid = [(x + a) * .5, 759, (z + b) * .5] as Point
    post.line("lamp-hanger", "bronze", [[mid[0], 762, mid[2]], mid], .9)
    post.oval("lamp", "amber", [mid[0], 757.6, mid[2]], [1.31, 1.99, 1.31])
  }
  g.cylinder("cup", "green", spindle, 3.01, 5.71, 5.21)
  g.cylinder("brim", "edge", [-162.5, 722.5, 104], 3.88, 1.43)
  g.oval("light", "amber", [-162.5, 717, 104], [2.9, 5.69, 2.9])
  g.cylinder("point", "copper", [-162.5, 707.5, 104], .91, 12.03, 2.73)
  for (const x of [-184, -173, -162, -152, -141]) {
    g.span("baluster-" + x, "bronze", x, 768, 117, x, 771, 117)
    g.span("cap-" + x, "gold", x, 772, 117)
  }
  g.span("rail", "cord", -184, 771, 117, -141, 771, 117)
  g.span("inset", "edge", -184, 770, 117, -141, 770, 117)
  vines(g.group("west"), -181.5, 10, 240)
  vines(g.group("east"), -148.5, 7, 108)
}

// 栈道进入港池时从原有岸墙上挑出，木桩在水线处多一圈铜箍。
function wharf(g: Joinery): void {
  for (const [i, s] of [112, 99, 86, 73, 60, 47, 34].entries()) {
    for (const side of [-1, 1]) {
      const k = g.group("p-" + i + "-" + side)
      const [x, , z] = portWalk.at(portWalk.length - s, side * 3.12)
      k.cylinder("foot", "bronze", [x, 1.42, z], 1.12, 7.31, 1.33)
      k.cylinder("rim", "green", [x, 1.1, z], 1.75, 1.25)
      k.cylinder("cap", "edge", [x, 3.42, z], 2.12, 1.19)
    }
  }
  for (const side of [-1, 1]) {
    g.line("trim-" + side, "edge", seq(31, t => portWalk.at(portWalk.length - 112 + 78 * t, side * 4, -1.17)), .86)
  }
}

// 桥头的拱门从岸侧地面开始。看向山谷时可以透过金色开孔看见远山。
function gate(g: Joinery): void {
  const s = 24
  const p = (d: number, h: number) => ascentPath.at(s, d, h)
  for (const side of [-1, 1]) {
    const j = g.group("gate-" + side)
    const d = 6.14 * side
    j.line("mast", "stone", [p(d, -2), p(d, 10.44)], 1.54)
    j.line("trim", "gold", [p(d + 1.1 * side, .31), p(d + 1.1 * side, 11)], .94)
    j.cylinder("plinth", "shade", p(d, 1), 2.24, 2.87)
    j.cylinder("cap", "gold", p(d, 2.65), 2.36, 1.49)
    j.cylinder("capital", "green", p(d, 10.41), 2.43, 2.71)
    j.cylinder("key", "edge", p(d, 11.61), 2.63, 1.23)
    j.cylinder("needle", "copper", p(d, 15.09), 1.71, 6.83, .9)
    j.oval("lamp", "amber", p(d, 18.78), [1.48, 1.86, 1.48])
  }
  const arch = (d: number, h: number) => seq(29, t =>
    p(d * Math.cos(t * Math.PI), h + 5.61 * Math.sin(t * Math.PI)),
  )
  g.line("bow", "stone", arch(6.13, 9.62), 1.37)
  g.line("rim", "gold", arch(5.83, 8.24), .86)
  g.line("pearl", "bronze", [p(0, 15.31), p(0, 11.71)], .91)
  g.oval("light", "flame", p(0, 11.14), [1.48, 1.97, 1.48])
}

export function landings(g: Joinery): void {
  wharf(g.group("wharf"))
  gate(g.group("gate"))
  inClouds(g.group("fork"))
  prow(g.group("balcony"))
}
