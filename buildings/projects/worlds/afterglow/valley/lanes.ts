import type { Fill, Part, Point } from "astra-canvas"
import { Joinery, beacon, grain, seq } from "@/shared/lib/joinery.ts"
import { hillside, index } from "./relief.ts"

/** 同一块石阶同时承接小巷和廊桥。每隔八格的黄铜菱形嵌在路面，不妨碍行走。 */
export const lane: Fill = {
  name: "灯影石街", preview: "stone",
  apply({ local: [xx, yy, zz] }) {
    const x = Math.floor(xx), y = Math.floor(yy), z = Math.floor(zz)
    const i = index(x, z), hill = hillside(), kerb = hill.kerb[i]
    if (kerb < 0) return
    const y0 = hill.street[i], t = y - y0
    if (t > 0 || t < -2) return
    if (t === 0) return "air"
    const dx = Math.abs((Math.abs(x) + 4) % 8 - 4)
    const dz = Math.abs((Math.abs(z) + 4) % 8 - 4)
    if (t === -2) return kerb < .9 ? "chalk" : "ash"
    if (kerb < .65) return "copper"
    if (kerb < 1.25) return "silk"
    if (dx + dz <= 1) return dx + dz ? "gold" : "amber"
    if (z > 188 && x < -57) return z % 5 ? "ashwood" : "umber"
    const spot = grain(Math.floor(x / 2), z, 86)
    return spot < .12 ? "ash" : spot < .45 ? "gravel" : "stone"
  },
}

/** 拱券只在外沿加宽。内圈用深色铜带，连续的半圆跨在水面的倒影里可以合拢。 */
export const arch: Fill = {
  name: "河上的石券", preview: "chalk",
  apply({ local: [xx, yy, zz], params: { span, n, r, width, raised } }) {
    const x = Math.floor(xx), y = Math.floor(yy), z = Math.abs(Math.floor(zz))
    const p = Math.round(x / span)
    const pier = Math.abs(x - p * span), dx = span / 2 - pier
    if (z > width + 1 || x < -2 || x > span * n + 2) return
    const drop = Math.max(0, y + 4 + r)
    const radial = Math.hypot(dx, drop)
    if (y < -2) {
      if (pier <= 2 && z <= width + 1) {
        if (y < -r - 8 || y === -r - 2) return "rock1"
        if (y === -r - 3) return "gold"
        if (z >= width) return pier === 2 ? "stone" : "chalk"
        if (z > width - 3 || pier === 2) return "stone"
        return
      }
      if (radial < r || z > width) return
      if (radial < r + 1.16) return z >= width - 1 ? "gold" : "copper"
      if (radial < r + 2.1 || y === -3) return "silk"
      if (z === width) return
      if (pier % 5 === 0) return "chalk"
      if (z >= width - 1) return "stone"
      return
    }
    if (y === -2 && z <= width) return "gold"
    if (y < 0 || z < width) return
    if (!raised && zz > 0 && x > 3 && x < 11 && y < 5) return
    if (z === width && y < 2) {
      if (pier < 2 || y === 0) return pier < 2 ? "silk" : "stone"
      return "brassRail"
    }
    if (raised || z > width || y < 2) return
    const trim = Math.hypot(span / 4 - Math.abs(pier - span / 4), Math.max(0, y - 6))
    if (x < 0 || x > span * n) return
    if (y <= 12 && trim > 5.63) {
      if (trim < 6.67 || y === 5 || y === 11) return "gold"
      return y === 2 || y === 9 ? "stone" : "chalk"
    }
  },
}

function banks(
  g: Joinery,
  name: string,
  anchor: Point,
  span: number,
  n: number,
  width: number,
  depth: number,
  raised = false,
): void {
  const bridge = g.group(name, { translate: anchor })
  bridge.add({
    id: "stone", fill: "arch", kind: "box",
    center: [span * n / 2 + .5, (13 - depth) / 2, .5], size: [span * n + 5, depth + 13, 2 * width + 3],
    params: { span, n, width, r: span / 2 - 2, raised: +raised },
  })
  for (let i = 0; i <= n; i++) {
    const x = span * i
    for (const s of [-1, 1]) {
      const z = s * width
      const end = bridge.group("pier-" + i + "-" + s, { translate: [x, 0, z] })
      if (raised || i === 0 || i === n) beacon(end, "light", [.5, 1, .5], true)
      if (raised) continue
      end.span("weight", "gold", 0, -4, s, 0, -12, s)
      end.span("drop", "iron", 0, -13, 2 * s, 0, -16, 2 * s)
      end.span("lit", "amber", -1, -18, 2 * s, 1, -17, 3 * s)
      end.span("tin", "copper", -1, -19, 2 * s, 1, -19, 3 * s)
      for (let k = -3; k <= 3; k++) {
        const h = Math.floor(grain(k, i + s * 13, 41) * 7) + 3
        const edge = s * (Math.abs(k) < 3 ? 2 : 1)
        end.span("leaf-" + k, "laurel", k, -h, edge, k, 0, edge)
        end.span("vine-" + k, k % 2 ? "foliage" : "fern", k, -h + 1, edge + s, k, 0, edge + s)
        end.span("bud-" + k, k % 3 ? "wisteria" : "rose", k, -h, edge + s, k, 2 - h, edge + s)
      }
    }
  }
  if (raised) return
  for (let z = -7; z <= 7; z++) {
    const y = 16 - Math.floor(Math.abs(z) * .58)
    bridge.span("lining-" + z, "oak", -1, y - 1, z, n * span + 1, y - 1, z)
    bridge.span("merlon-" + z, z % 3 ? "green" : "verdigris", -1, y, z, n * span + 1, y, z)
    for (const x of [0, span, 2 * span, 3 * span]) {
      bridge.span("fold-" + x + "-" + z, "gold", x, y, z)
      if (Math.abs(z) < 6) bridge.span("frame-" + x + "-" + z, "chalk", x, 12, z, x, y - 1, z)
    }
  }
  bridge.span("ridge", "gold", 0, 17, 0, n * span, 17, 0)
  for (let k = 1; k <= 5; k++) {
    const x = k * 14
    bridge.span("hook-" + k, "bronze", x, 11, 0, x, 15, 0)
    bridge.span("glass-" + k, "amber", x - 1, 9, -1, x + 1, 10, 1)
    bridge.span("cup-" + k, "gold", x, 8, 0)
  }
}

/** 木架两侧垂藤，阳光能从斜撑和叶间落到人行道上。 */
function pergola(g: Joinery, name: string, point: Point, n: number): void {
  const shade = g.group(name, { translate: point })
  for (const s of [-1, 1]) {
    shade.span("top-" + s, "oak", -1, 6, s * 3, n * 6 + 1, 6, s * 3)
    for (let i = 0; i <= n; i++) {
      const x = 6 * i
      const pillar = shade.group("upright-" + s + "-" + i)
      pillar.span("base", "stone", x, -1, s * 3, x, 1, s * 3)
      pillar.span("shaft", "ashwood", x, 1, s * 3, x, 5, s * 3)
      pillar.span("outer", "laurel", x, 0, s * 4, x, 6, s * 4)
      pillar.span("light", "amber", x, 4, s * 2)
      if (i === n) continue
      pillar.line("stem", "laurel", seq(10, t => [x + .5 + t * 6, 7.2 - 2 * Math.sin(Math.PI * t), .5 + s * 4] as Point), .68)
      for (let j = 0; j < 5; j++) {
        const u = x + 1 + j, y = Math.round(7 - 2.3 * Math.sin(Math.PI * (j + 1) / 6))
        pillar.span("bunch-" + j, j % 2 ? "iris" : "wisteria", u, y - (j % 3), s * 4, u, y, s * 4)
      }
    }
  }
  for (let k = 0; k <= n * 6; k += 2) {
    shade.span("batten-" + k, "umber", k, 7, -4, k, 7, 4)
    for (let z = -4; z < 5; z++) {
      const b = grain(k, z, n)
      if (b > .78 && z % 2) continue
      shade.span("green-" + k + "-" + z, b < .28 ? "fern" : "foliage", k, 8, z, b > .63 ? k : k + 1, 8, z)
    }
  }
}

export function stoneStreets(): Part {
  const j = new Joinery()
  const city = j.group("passages", undefined, "新年的街道")
  const hill = hillside()
  for (let x = -176; x < 150; x += 14) for (let z = -12; z < 220; z += 14) {
    let lo = Infinity, hi = -Infinity
    for (let u = x; u < x + 14; u++) for (let v = z; v < z + 14; v++) {
      const i = index(u, v)
      if (hill.kerb[i] < 0) continue
      lo = Math.min(lo, hill.street[i] - 2)
      hi = Math.max(hi, hill.street[i] + 1)
    }
    if (hi > lo) city.box("lane-" + x + "-" + z, "lane", [x + 7, (lo + hi) / 2, z + 7], [14, hi - lo, 14])
  }
  banks(city, "arcade", [-83, 43, 72], 28, 3, 5, 32)
  banks(city, "shore", [-69, 21, 170], 16, 4, 3, 16, true)
  pergola(city, "grape", [55, 21, 143], 7)
  pergola(city, "roses", [-151, 56, 28], 5)
  pergola(city, "orchard", [18, 27, 122], 3)
  return j.parts[0]
}
