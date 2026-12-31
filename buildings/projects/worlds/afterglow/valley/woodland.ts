import type { Fill, Part, Point } from "astra-canvas"
import { Joinery, clamp, grain, tau, wave } from "../../voyage/craft.ts"
import { sprig } from "../../first-spring/wilds/conifer/needles.ts"
import { hillside, index } from "./relief.ts"
import { houses, lighthouse, conservatory, campanile } from "./quarter.ts"
import { crown, gallery, wind } from "./site.ts"

const petals = [
  ["ruby", "coral", "rose", "sakura", "peach"],
  ["laurel", "foliage", "fern", "meadow", "sun"],
  ["moss", "iris", "wisteria", "sakura", "peach"],
  ["coral", "rose", "sakura", "peach", "ivory"],
]

// 一枝花的冠缘随高度开合。低垂的内侧更深，枝尖的高光连缀成短弧。
export const panicle: Fill = {
  name: "樱枝与藤穗", preview: "sakura",
  apply({ local: [x, y, z], params: { r, h, tint }, random, seed }) {
    const a = Math.atan2(z, x)
    const fleck = wave(x / 2 + y / 8, z / 2, seed)
    const d = Math.hypot(x, z) / r
    const edge = .78 + .12 * Math.sin(a * 4 + seed) + .23 * fleck
    if (d > edge) return
    const top = Math.sqrt(1 - (d / edge) ** 2)
    const lift = y / h
    if (lift > top * .82 + fleck * .17) return
    const hanging = .31 * grain(Math.floor(x), Math.floor(z), seed)
    if (lift < -.52 * top - hanging - .12 * Math.cos(6 * a)) return
    const warmth = .37 + .36 * lift + .31 * (fleck - .4) + .27 * (random(0) - .5)
    return petals[tint][Math.floor(clamp(warmth, 0, .999) * 5)]
  },
}

export const pine: Fill = {
  name: "冰川冷杉", preview: "laurel",
  apply({ local: [x, y, z], seed, params }) {
    const leaf = sprig(x, y, z, seed, params)
    if (leaf) return needles[leaf]
  },
}
const needles: Record<string, string> = {
  low: "firGreen", deep: "firDark", young: "firTip", edge: "firGrey", snow: "powder", dim: "frost", stem: "oak",
}

function cherry(g: Joinery, h: number, tone: number, seed: number): void {
  const rotation = tau * grain(seed, 108)
  const sign = Math.cos(rotation)
  const first: Point = [.13 * h * sign, .27 * h, .07 * h]
  const root: Point = [.5, -1, .5]
  const split: Point = [.035 * h, h * .53, -.05 * h]
  g.line("trunk", "keel", [root, first, split], Math.max(1.07, h * .072))
  const count = h >= 21 ? 9 : 6
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1), angle = rotation + i * 2.399963
    const radius = h * (.37 + .11 * grain(i, seed, 18)) * Math.sqrt(1 - t)
    const x = radius * Math.cos(angle), z = radius * Math.sin(angle)
    const y = (.47 + t * .4 + grain(i, seed, 97) * .1) * h
    const elbow: Point = [x * .69, y * .74, z * .65]
    g.line("bough-" + i, i % 3 ? "oak" : "umber", [i < 3 ? first : split, elbow, [x, y, z]], Math.max(.87, .041 * h))
    const r = h * (.218 + .085 * grain(seed, i))
    const height = h * (.139 + .068 * grain(seed, i, 241))
    g.add({
      kind: "box", id: "spray-" + i, fill: "panicle",
      center: [0, 0, 0], size: [2.32 * r, 2.15 * height, 2.32 * r],
      transform: { translate: [x, y, z] },
      params: { r, h: height, tint: tone },
      seed: seed + 107 * i,
    })
  }
}

/** 避开两条座位视线、山城和桥拱。大树先落地，零散的小树再钻进林窗。 */
export function woodland(): Part {
  const j = new Joinery()
  const forest = j.group("grove", undefined, "枝上雪与山下花")
  const m = hillside()
  const roots: [number, number, number][] = []
  const plant = (x: number, z: number, h: number, tone: number, fixed = false): void => {
    const i = index(x, z), y = m.height[i], snow = m.frost[i]
    const fir = tone < 0
    const radius = h * (fir ? .19 : .44)
    if (!fixed) {
      if (y < 5 || y > 135 || m.flow[i] > -.6 || m.grade[i] > (fir ? 2.85 : 1.24)) return
      if (x > -28 && x < 48 && z < -115 && z > -180) return
      if (z < -95 && x > -23 && x < 68 && y + h > 96) return
      if (m.distance[i] < radius + 6.5) return
      if (houses.some(home => Math.max(Math.abs(x - home.x) - home.a, Math.abs(z - home.z) - home.b) < radius + 3)) return
      if (Math.abs(x - conservatory[0]) < 37 + radius && Math.abs(z - conservatory[2]) < 25 + radius) return
      if (Math.hypot(x - lighthouse[0], z - lighthouse[2]) < 22 + radius) return
      if (Math.hypot(x - campanile[0], z - campanile[2]) < 14 + radius) return
      if (Math.hypot(x - gallery[0], z - gallery[2]) < 25 + radius) return
      if (Math.hypot(x - wind[0], z - wind[2]) < 11 + radius || Math.hypot(x - crown[0], z - crown[2]) < 11 + radius) return
      for (const [a, b, r] of roots) if ((x - a) ** 2 + (z - b) ** 2 < (.85 * (r + radius) + 1) ** 2) return
    }
    roots.push([x, z, radius])
    const seed = Math.floor(grain(x, z, 97) * 1e6)
    const id = (fir ? "fir-" : "sakura-") + x + "-" + z
    const transform = { translate: [x, y + 1, z] as Point }
    if (fir) {
      const r = Math.max(2, Math.round(radius))
      forest.add({
        id, kind: "box", seed, transform, center: [.5, h / 2, .5], size: [2 * r + 1, h, 2 * r + 1],
        params: { h, r, cap: clamp(.06 + snow * .84), shift: grain(x, z, 31) * tau, tiers: Math.max(3, Math.floor(h / 2.9)) },
        fill: "pine",
      })
    } else {
      cherry(forest.group(id, transform), h, tone, seed)
    }
  }
  const branches = [
    [-154, -23, 26, 0], [-73, -37, 24, 3], [-36, -28, 21, 0], [-18, -22, 16, 0], [9, -28, 21, 3],
    [-68, 21, 22, 0], [-62, 94, 23, 0], [-170, 90, 22, 3], [-174, 110, 20, 0],
    [-152, 149, 17, 0], [-56, 142, 13, 0], [-3, 160, 15, 3], [98, 58, 17, 0], [98, 93, 16, 0],
    [129, 92, 15, 3], [158, 68, 16, 0], [35, -53, 24, 3], [-3, -90, 24, 0], [30, -78, 16, 0],
    [1, -107, 21, 3], [53, -80, 22, 0], [46, -39, 20, 0], [106, 16, 16, 2], [56, 8, 18, 1],
    [12, -159, 22, -1], [10, -153, 13, -1], [47, -177, 23, -1], [15, -177, 16, -1],
  ]
  for (const [x, z, h, tone] of branches) plant(x, z, h, tone, true)
  for (let k = 0; k < 3200; k++) {
    const x = Math.floor(370 * grain(k, 121) - 185), z = Math.floor(392 * grain(k, 544) - 184)
    const i = index(x, z)
    if (m.height[i] < 0) continue
    const cold = m.height[i] > 38 || z < -38 || x < -145
    const patch = wave(x / 34, z / 26, 148)
    const conifer = cold || grain(k, 19) < .22
    if (patch < (cold ? .25 : .44)) continue
    const h = Math.round((conifer ? 10 : 9) + (conifer ? 15 : 9) * grain(k, 832))
    const tone = grain(k, 169)
    plant(x, z, h, conifer ? -1 : tone < .39 ? 0 : tone < .68 ? 1 : tone < .8 ? 2 : 3)
  }
  return j.parts[0]
}
