import type { BuildContext, Fills, Palette, Point } from "astra-canvas"
import { Assembly, type Plan } from "./kit.ts"
import { mod } from "./finishes.ts"

export const botanical: Palette = {
  timber: { name: "落叶乔木", color: "#643c39", pattern: "plank", texture: 0.52 },
  bark: { name: "老枝", color: "#352f34", pattern: "plank", texture: 0.41 },
  juniper: { name: "刺柏", color: "#225749", texture: 0.51, pattern: "leaf" },
  shade: { name: "暗绿", color: "#477744", texture: 0.46, pattern: "leaf" },
  olive: { name: "橄榄嫩叶", color: "#89ad42", texture: 0.42, pattern: "leaf" },
  citron: { name: "芽绿", color: "#c4d963", texture: 0.42, pattern: "leaf" },
  lawn: { name: "种植层", color: "#77a443", texture: 0.59 },
  peony: { name: "重瓣樱", color: "#ed779c", pattern: "leaf", texture: 0.32 },
  cloud: { name: "晴雪樱", color: "#ffaabb", pattern: "leaf", texture: 0.32 },
  rose: { name: "红萼", color: "#ae426c", pattern: "leaf", texture: 0.42 },
  blush: { name: "白樱", color: "#ffd0d2", pattern: "leaf", texture: 0.24 },
  daisy: { name: "雏菊", color: "#fff7d4", shape: "flower" },
  buttercup: { name: "毛茛", color: "#ffcf30", shape: "flower" },
  cosmos: { name: "波斯菊", color: "#ff71ad", shape: "flower" },
  gentian: { name: "龙胆", color: "#8883ec", shape: "flower" },
  poppy: { name: "冰岛罂粟", color: "#ff6651", shape: "flower" },
}

export const flora: Fills = {
  sakura: {
    name: "樱花云",
    preview: "cloud",
    apply({ uvw: [u, v, w], random }) {
      const edge = (u - 0.5) ** 2 + (v - 0.5) ** 2 + (w - 0.5) ** 2
      if (edge > 0.175 && random(0) < (edge - 0.175) * 5.25) return
      const r = v * 0.75 + random(1) * 0.59
      return r < 0.12 ? "shade" : r < 0.34 ? "rose" : r < 0.73 ? "peony" : r < 1.11 ? "cloud" : "blush"
    },
  },
  shrub: {
    name: "绣线菊",
    preview: "olive",
    apply({ uvw: [, v], random }) {
      if (v > 0.51 && random(5) < 0.2) return random(3) > 0.47 ? "cloud" : "peony"
      const r = random(1) + v * 0.67
      return r < 0.55 ? "juniper" : r < 0.99 ? "shade" : r < 1.36 ? "olive" : "citron"
    },
  },
  spire: {
    name: "铅笔柏",
    preview: "juniper",
    apply({ uvw: [, v], random }) {
      return v * 0.45 + random(1) < 0.98 ? "juniper" : "shade"
    },
  },
  petals: {
    name: "地被花毯",
    preview: "cosmos",
    apply({ local: [x, , z], random }) {
      const r = random(0)
      if (r < 0.27) return
      if (r > 0.92) return "olive"
      const t = Math.sin(x * 0.55 + z * 0.48) + Math.cos(x * 0.19 - z * 0.74) + random(1) * 0.85
      return t < -0.89 ? "cosmos" : t < -0.22 ? "gentian" : t < 0.64 ? "daisy" : t < 1.17 ? "buttercup" : "poppy"
    },
  },
  vine: {
    name: "垂藤",
    preview: "shade",
    apply({ along, random }) {
      if (random(2) > 0.77) return random(3) > 0.37 ? "peony" : "cloud"
      return mod(Math.floor(along), 4) === 1 ? "olive" : random() > 0.57 ? "juniper" : "shade"
    },
  },
}

export class Garden extends Assembly {
  random: BuildContext["random"]
  constructor(id: string, random: BuildContext["random"]) {
    super(id)
    this.random = random
  }

  cherry(id: string, x: number, y: number, z: number, h: number) {
    const random = (k: string) => this.random(this.id + "-" + id + "-" + k)
    const a = random("lean") * Math.PI * 2
    const elbow: Point = [x + Math.cos(a) * h * 0.12, y + h * 0.31, z + Math.sin(a) * h * 0.12]
    const fork: Point = [x + Math.cos(a) * h * 0.06, y + h * 0.51, z + Math.sin(a) * h * 0.06]
    this.line(id + "-stem", "bark", [[x, y + 0.47, z], elbow, fork], h * 0.077)
    for (let i = 0; i < 6; i++) {
      const angle = a + i * 2.39996
      const r = h * (i === 5 ? 0.084 : 0.22 + random("width-" + i) * 0.15)
      const jx = x + r * Math.cos(angle),
        jz = z + r * Math.sin(angle)
      const y1 = y + h * (i === 5 ? 0.858 : 0.5 + 0.043 * i + random("height-" + i) * 0.11)
      const scale = h * (0.68 + 0.32 * random("scale-" + i))
      this.line(id + "-branch-" + i, "timber", [
        i < 2 ? elbow : fork,
        [(x + jx) * 0.5, y1 - 0.15 * h, (z + jz) * 0.5],
        [jx, y1, jz],
      ])
      this.ball(id + "-crown-" + i, "sakura", [jx, y1, jz], [scale * 0.317, scale * 0.212, scale * 0.28])
    }
  }

  cedar(id: string, x: number, y: number, z: number, h: number) {
    this.line(id + "-bark", "timber", [
      [x, y, z],
      [x, y + h * 0.6, z],
    ])
    this.disk(id + "-low", "spire", x, y + 1, z, h * 0.14, h * 0.42, h * 0.11)
    this.disk(id + "-high", "spire", x, y + 0.37 * h, z, h * 0.125, h * 0.65, 0.4)
  }

  bed(id: string, x: number, y: number, z: number, a: number, b: number, trees: [number, number, number][]) {
    this.box(id + "-bed", "milk", x, y, z, a, y + 1, b)
    this.box(id + "-turf", "lawn", x + 1, y, z + 1, a - 1, y + 1, b - 1)
    this.box(id + "-flowers", "petals", x + 1, y + 1, z + 1, a - 1, y + 2, b - 1)
    trees.forEach(([u, v, h], i) => {
      if (h > 0) this.cherry(id + "-cherry-" + i, u, y + 1, v, h)
      else this.cedar(id + "-cedar-" + i, u, y + 1, v, -h)
    })
    for (let i = x + 3; i < a - 2; i += 5) {
      const s = this.random(this.id + id + i + "-shrub") * 1.54 + 1.24
      this.ball(
        id + "-bush-" + i,
        "shrub",
        [i, y + 1, z + 1.4 + (b - z - 2.8) * this.random(id + i + "-offset")],
        [s, s * 0.66, s * 0.77],
      )
    }
  }

  // Let the growth follow the lip of the terrace, then spill over its face.
  trail(id: string, a: Plan, b: Plan, y: number, length: number, density = 0.81) {
    const [x, z] = a,
      [u, v] = b,
      n = Math.ceil(Math.hypot(u - x, v - z))
    for (let i = 0; i < n; i++) {
      const key = id + "-" + i,
        t = i / n
      const r = this.random(this.id + key)
      if (r > density) continue
      const px = x + (u - x) * t,
        pz = z + (v - z) * t
      const h = 1 + length * (0.35 + 0.32 * Math.sin(i * 0.59) + 0.45 * r)
      this.line(key, "vine", [
        [px - ((v - z) * 1.82) / n, y + 0.54, pz + ((u - x) * 1.82) / n],
        [px, y + 0.4, pz],
        [px + 0.24 * Math.sin(t * 14), y - h, pz + 0.26 * Math.cos(t * 13)],
      ])
      if (i % 4 === 0) this.ball(key + "-bud", "shrub", [px, y + 0.32, pz], [1.81, 1.32, 1.84])
    }
  }
}
