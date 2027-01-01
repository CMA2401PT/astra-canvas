import type { Fills, Point } from "astra-canvas"
import { grain, Joinery, seq, tau } from "@/shared/lib/joinery.ts"

const { abs, cos, floor, PI, sin } = Math

export const gardenFills: Fills = {
  balusters: {
    name: "雕石栏杆",
    preview: "cream",
    apply({ local: [x, y], uvw: [u] }) {
      if (y < 1) return "sand"
      if (y > 3) return "white"
      if (floor(x + 900) % 12 === 0 || u < 0.021 || u > 0.979) return "cream"
      return floor(x + 900) % 2 ? "cream" : undefined
    },
  },
  cypress: {
    name: "海风把柏枝吹向书窗",
    preview: "leaf",
    apply({ local: [x, , z], uvw: [,v], params: { radius }, random }) {
      const q = x / radius - 0.45 * v * v
      const r = q * q + (z / radius)**2
      const t = Math.pow(1 - v, 0.51) * Math.min(1, v * 13)
      if (r > t * (0.76 + 0.68 * random())) return
      if (q + z * 0.13 + 0.91 * v + 0.46 * random(1) > 1.14) return "fern"
      return random(2) < 0.24 ? "moss" : "leaf"
    },
  },
  blossom: {
    name: "明暗交叠的花瓣",
    preview: "petal",
    apply({ uvw: [u,v,w], random }) {
      if (random() < 0.14) return
      const light = v + u * 0.22 + w * 0.22 + random(1) * 0.38
      if (light < 0.52) return random(3) < 0.54 ? "leaf" : "bloom"
      if (light < 0.9) return "bloom"
      return light < 1.16 ? "petal" : "powder"
    },
  },
  foliage: {
    name: "绿篱与垂花",
    preview: "fern",
    apply({ random, uvw: [, v] }) {
      const u = random()
      if (u > 0.69) return random(2) > 0.66 ? "powder" : "petal"
      return v + random(1) > 1.2 ? "fern" : "leaf"
    },
  },
}

/** 柏树的高低和枝冠偏心从同一树高推导，连排栽下也能留住剪影。 */
export function pine(g: Joinery, id: string, at: Point, height: number): void {
  const t = g.group(id, { translate: at })
  const radius = height * 0.111
  t.box("box", "sand", [0, 0.5, 0], [4, 1, 4])
  t.box("bed", "moss", [0, 1.45, 0], [3, 1, 3])
  t.box("trunk", "walnut", [0, height * 0.19, 0], [1.52, height * 0.38, 1.55])
  t.add({
    id: "leaves",
    kind: "box",
    fill: "cypress",
    center: [0, 3 + height / 2, 0],
    size: [radius * 2.55, height, radius * 2.4],
    params: { radius },
  })
}

/** 花树的每一级枝梢只托一簇花，透过较低的树枝仍能望见窗灯。 */
export function cherry(g: Joinery, id: string, at: Point, height: number, seed: number): void {
  const t = g.group(id, { translate: at })
  t.cylinder("pot", "white", [0, 1, 0], 2.4, 2, 3.6)
  t.cylinder("soil", "moss", [0, 2.5, 0], 3.4, 1)
  t.line("trunk", "walnut", [[0, 2, 0], [0.6, height * 0.31, -0.2], [-1, height * 0.65, 0]], 1.35)
  for (let i = 0; i < 14; i++) {
    const a = i * tau * 0.382
    const r = (0.27 + grain(i, 42, seed) * 0.23) * height * (1 - i / 24)
    const y = (0.52 + i * 0.025 + grain(i, 23, seed) * 0.13) * height
    const tip: Point = [r * sin(a), y, r * cos(a)]
    const width = (0.12 + 0.105 * grain(6, i, seed)) * height
    t.line("branch-" + i, "oak", [[0, y * 0.51, 0], [tip[0] * 0.73, y * 0.73, tip[2] * 0.64], tip], 0.89)
    t.oval("cloud-" + i, "blossom", tip, [width * 1.12, width * 0.72, width])
  }
}

/** 散开的花穗沿墙垂下，墙内留出步行空间。 */
export function festoon(g: Joinery, id: string, at: Point, width: number, seed: number): void {
  const t = g.group(id, { translate: at })
  t.box("planter", "cream", [0, 0.5, 0], [width, 1, 3.2])
  t.box("box", "foliage", [0, 1.65, 0], [width, 1.84, 2.95])
  for (let i = 0; i < width / 2; i++) {
    const h = 0.84 + 5.5 * grain(i, seed, 56)**2
    const x = 2 * i - width / 2 + 0.7
    t.line("vine-" + i, "foliage", [[x, 1, 1], [x + 0.4, 0.5, 2.2], [x + sin(i), 0.5 - h, 2.4]], 1.06)
  }
}

/** 栏杆按一格空隙透光，短边收口用实心石墩。 */
export function rail(g: Joinery, id: string, foot: Point, width: number, turn = 0): void {
  const fence = g.group(id, { translate: foot, rotate: turn })
  fence.box("fence", "balusters", [0, 2, 0], [width, 4, 1.44])
  for (const side of [-1, 1]) {
    fence.box("pillar-" + side, "cream", [side * width * 0.5, 2, 0], [2.7, 4, 2.64])
    fence.box("cap-" + side, "white", [side * width * 0.5, 4.5, 0], [3.2, 1, 3.16])
  }
}

export function lamp(g: Joinery, id: string, at: Point, height = 4): void {
  const l = g.group(id, { translate: at })
  l.box("foot", "bronze", [0, 1, 0], [2.4, 2, 2.39])
  l.box("post", "deep", [0, height / 2, 0], [1.24, height, 1.29])
  l.box("gild", "brass", [0, height - 0.5, 0], [3, 1, 3])
  l.box("lamp", "honey", [0, height + 1.5, 0], [2.1, 3, 2.1])
  l.box("light", "beam", [0, height + 1.5, 0], [1.43, 3, 2.44])
  l.cylinder("hat", "deep", [0, height + 3.9, 0], 2.3, 1.8, 0.6)
  l.box("tip", "gold", [0, height + 5.4, 0], [1.26, 1.3, 1.4])
}

/** 绸旗的开叉尾部顺着海风卷起，靠旗杆的一列锁定在横梁上。 */
export function silk(g: Joinery, id: string, at: Point, height: number, width: number): void {
  const f = g.group(id, { translate: at })
  f.line("mast", "bronze", [[0, 0, 0], [0, height + 1, 0]], 0.9)
  f.oval("finial", "gold", [0, height + 1.44, 0], [1.21, 1.57, 1.21])
  const edge = (t: number): Point[] => seq(24, s => [
    s * width,
    height - abs(t - 0.51) * 0.5 - t * (width * 0.38 - s * 1.4) - s * 2 + s * sin(s * tau),
    2.6 * s * sin(s * PI * 2.4 + t * 1.7),
  ])
  f.strip("fold", "scarlet", edge(0), edge(0.88))
  f.strip("bottom", "wine", edge(0.88), edge(1))
  f.line("edge", "gold", edge(1))
}
