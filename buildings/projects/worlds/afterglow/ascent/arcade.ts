import type { Point } from "astra-canvas"
import { Joinery, mix, seq, tau } from "@/shared/lib/joinery.ts"
import { ascentPath, pierRuns } from "./path.ts"

// 转弯处的桥桩互相离得近，直道的悬拱跨得更远。大跨每隔几座张开一扇星窗。
interface Pier {
  s: number
  depth: number
  foot: number
  grounded: boolean
  rose: boolean
}

function stations(run: number[]): Pier[] {
  // 老港的跨海桥从第二对扶栏柱正下方穿过。这里用一跨代替两跨，给下层让道。
  return run.map((s, i) => {
    const y = ascentPath.at(s)[1]
    const grounded = s < 350
    const rose = !grounded && i > 0 && i < run.length - 1 && i % 3 === 2
    const span = ((run[i + 1] ?? s + 40) - (run[i - 1] ?? s - 40)) / 2
    const depth = Math.min(y - 5.5, rose ? 46 : span * (.48 + .1 * (i % 2)))
    const belly = rose ? 36 : 20 + 4 * (i % 3)
    return { s, depth, foot: grounded ? y + 2 : depth + belly, grounded, rose }
  }).filter(p => p.s !== 72)
}

const { at } = ascentPath

// 两边的券脚各自落在柱身的金箍上，拱顶跟着桥面走。大柱绕开星窗，留出透光的孔。
function arch(g: Joinery, a: Pier, b: Pier, side: number): void {
  const span = b.s - a.s
  const start = a.s + (a.rose ? 2.6 : 0)
  const end = b.s - (b.rose ? 2.6 : 0)
  const root = (pier: Pier) => pier.rose ? pier.depth - 6 : pier.depth
  const profile = (t: number, size: number) => {
    const u = .5 - .5 * Math.cos(t * Math.PI)
    const flare = t < .5 ? a.rose : b.rose
    const s = mix(start, end, u) + (flare ? 6.9 * Math.sin(t * tau) : 0)
    const chord = mix(root(a), root(b), u) - 6.5
    return { s, h: -6.5 - size * chord * (1 - Math.sin(Math.PI * t)) }
  }
  const curve = (d: number, lift: number, size: number) => seq(28, t => {
    const { s, h } = profile(t, size)
    return at(s, d * side, lift + h)
  })
  g.line("soffit", "ash", curve(4.97, -.65, 1), 1.6)
  g.line("rib", "stone", curve(5.83, .27, 1), 1.37)
  g.line("piping", "edge", curve(6.89, -.16, 1), .81)
  g.line("chain", "gold", curve(5.84, .6, .57), .89)
  const middle = (a.s + b.s) / 2
  g.box("key", "bronze", at(middle, side * 5.9, -5.2), [3.28, 4.9, 3.28])
  g.oval("clasp", "amber", at(middle, side * 7.43, -5.21), [1.1, 1.82, 1.1])
  // 斜拉杆在拱肩处分担细长石肋的重量。桥底和券顶之间保留透空三角。
  for (const [i, t] of [.2, .44, .56, .8].entries()) {
    const { s, h } = profile(t, 1)
    const shift = (t < .5 ? 1 : -1) * span * .072
    g.line("tie-" + i, i === 0 || i === 3 ? "gold" : "iron", [at(s, 5.72 * side, h), at(s + shift, 5.72 * side, -3.6)], .79)
  }
}

// 圆心固定在柱轴上，纵坡只改变托住星窗的两根外肋。上下桥面始终能透过金环互望。
function astrolabe(g: Joinery, s: number, side: number): void {
  const height = at(s)[1] - 18
  const point = (x: number, y: number, d: number): Point => {
    const [a, , b] = at(s + x, side * d)
    return [a, height + y, b]
  }
  const ring = (r: number, d: number) => seq(36, t => point(r * Math.cos(t * tau), r * Math.sin(t * tau), d))
  g.line("dial", "bronze", ring(9, 5.58), 1.12)
  g.line("halo", "edge", ring(8.79, 6.67), .8)
  if (side === 1) {
    // 两扇外窗共享一颗星。星心夹在两根横轴之间，斜看时不会重影。
    for (const arm of [-1, 1]) {
      g.line("axis-" + arm, "bronze", [point(arm * 8.8, 0, -5.86), point(arm * 8.8, 0, 5.86)], .91)
    }
    g.line("polar", "gold", seq(8, (_, k) => {
      const a = k * tau / 8
      const r = k % 2 === 0 ? 8.8 : 1.9
      return point(r * Math.cos(a), r * Math.sin(a), 0)
    }), .8)
    g.oval("star", "flame", point(0, 0, 0), [1.75, 2.28, 1.75])
  }
  for (const hand of [-1, 1]) {
    const s0 = s + hand * 10.5
    g.line("spring-" + hand, "stone", [
      at(s0, side * 5.82, -3.1), point(10.3 * hand, 0, 5.82),
      point(8.1 * hand, -9.3, 5.82), point(2 * hand, -20, 5.82),
      point(0, -24, 5.82),
    ], 1.44, true)
    g.line("curl-" + hand, "gold", [
      point(9.2 * hand, -.5, 5.87), point(4.2 * hand, -10, 6.26), point(0, -13.85, 6.26),
    ], .88, true)
  }
}

function supports(g: Joinery, pier: Pier, side: number): void {
  const { s, depth, foot, grounded, rose } = pier
  const start = rose ? 27 : 3
  const end = grounded ? foot : depth + 1
  const d = side * 5.35
  const [x, , z] = at(s, d)
  const y = at(s)[1]
  const band = (id: string, fill: string, below: number, h: number, r: number) =>
    g.cylinder(id, fill, [x, y - below, z], r, h)
  if (rose) astrolabe(g.group("rose"), s, side)
  const r = grounded ? 2.2 : 1.58
  g.line("stone", "stone", [at(s, d, -start), at(s, d, -end)], r)
  g.line("lip", "paper", [at(s, d + side * r, -start), at(s, d + side * r, -end)], .81)
  band("join", "bronze", depth - .9, 2, r + 1.15)
  band("join-gilt", "gold", depth, 1.16, r + 1.35)
  if (!rose) {
    band("cap", "iron", 5.55, 2.75, r + 1.24)
    band("crown", "edge", 4.55, 1.31, r + 1.52)
    band("inlay", "gold", 7.5, 1.51, r + .63)
  }
  if (grounded) {
    band("shoe", "shade", foot - 3, 6, 3.72)
    band("step", "stone", foot - 6.45, 2.69, 3.28)
    band("step-cap", "gold", foot - 7.37, 1.08, 3.59)
    for (let k = depth + 14; k < foot - 9; k += 21) {
      band("wrap-" + k, "ash", k, 3.04, 2.89)
      band("fillet-" + k, "edge", k - 1.3, 1.2, 3.01)
    }
    return
  }
  // 高空的双柱向桥心合龙，只留一盏滴形灯和一根尖梢。
  const joint = depth + 11
  g.line("pinch", "stone", [at(s, d, -depth), at(s, d * .64, -depth - 5), at(s, .37 * side, -joint)], 1.58, true)
  g.line("belt", "gold", [at(s, d + side, -depth), at(s, side * 5.13, -depth - 4), at(s, side, -joint - 2)], .91)
}

function pendant(g: Joinery, pier: Pier): void {
  const { s, rose, depth, foot } = pier
  g.line("brace", "iron", [at(s, -5.45, -4.12), at(s, 5.45, -4.12)], 1.42)
  g.line("transept", "edge", seq(15, t =>
    at(s, -5.43 * Math.cos(t * Math.PI), -depth + Math.sin(t * Math.PI) * Math.min(8.21, depth - 4.5))
  ), 1.04)
  if (pier.grounded) return
  const spot = (h: number) => at(s, 0, -h)
  const h = depth + 10
  g.cylinder("point", "gold", spot((h + foot) / 2), .86, foot - h, 1.89)
  g.cylinder("base", "bronze", spot(h), 2.35, 4.78, 3.18)
  g.cylinder("rim", "edge", spot(h + 1.27), 2.87, 1.24)
  if (rose) {
    g.cylinder("cover", "green", spot(h + 3.25), 3.66, 2.26, 1.8)
    g.oval("glow", "amber", spot(h + 6.5), [2.2, 3.52, 2.2])
    g.oval("wick", "flame", at(s, 1.5, -h - 6.84), [1, 2.28, 1])
    g.cylinder("cap", "bronze", spot(h + 9.36), 1.24, 2.35, 2.73)
  }
  g.oval("filigree", "edge", spot(foot - 1.38), [1.45, 1.37, 1.45])
  g.line("needle", "copper", [spot(foot), spot(foot + 3.85)], .77)
  g.oval("point-light", "amber", spot(foot + 4.11), [1.03, 1.56, 1.03])
}

export function arcade(g: Joinery): void {
  for (const [k, run] of pierRuns.entries()) {
    const line = g.group("run-" + k)
    const piers = stations(run)
    for (const [i, p] of piers.entries()) {
      const post = line.group("pier-" + i)
      for (const side of [-1, 1]) {
        supports(post.group("shaft-" + side), p, side)
        if (i > 0) arch(post.group("arch-" + side), piers[i - 1], p, side)
      }
      pendant(post.group("spindle"), p)
    }
  }
}
