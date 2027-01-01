import type { Fills, Point } from "astra-canvas"
import { Joinery, seq } from "@/shared/lib/joinery.ts"
import { cherry, festoon, lamp, pine, rail } from "./gardens.ts"
import { column } from "./rotunda.ts"

const { abs, cos, floor, hypot, PI, sin, max, min, round } = Math

export const quayFills: Fills = {
  landing: {
    name: "临海台阶上的镶边",
    preview: "cream",
    apply({ local: [x, y, z] }) {
      const d = abs(x)
      const edge = min(112 - d, 158 - z, 246 - d - z)
      if (edge < 0) return
      if (y < 11) {
        if (edge > 1.35) return
        if (y < 2) return "shade"
        if (y > 9) return "sand"
        const a = min(abs((d + 9) % 18 - 9), abs((z + 9) % 18 - 9))
        return a < 1 ? "cream" : y < 4 ? "ash" : "blush"
      }
      if (edge < 2) return "white"
      if (edge === 2) return "jade"
      if (abs(z - 124) === 5) return "gold"
      if (d < 9) return d === 7 ? "gold" : "wine"
      return (floor(x / 4) + floor(z / 4)) % 2 === 0 ? "sand" : "cream"
    },
  },
  plinth: {
    name: "水线上的连拱",
    preview: "ash",
    apply({ local: [x, y, z], params: { count }, uvw: [u, , w] }) {
      const d = abs((u * count % 1) - 0.5) * 18
      if (y < 1) return "shade"
      if (y < 3 || y > 30) return "sand"
      if (y < 11) return y > 9 ? "cream" : d > 7 ? "sand" : "ash"
      if (y < 13 || y > 28) return "cream"
      const r = hypot(d, max(0, y - 20))
      if (r > 8.1) return "sand"
      if (r > 6.92) return "white"
      if (r > 5.7) return "brass"
      if (w > 0.58) return
      if (d < 0.69 || abs(y - 20.5) < 0.68) return "bronze"
      return sin(x + z) * 0.17 + sin(2 * floor(u * count)) > -0.65 ? "honey" : "indigo"
    },
  },
  stair: {
    name: "总馆门前的二十级玉阶",
    preview: "white",
    apply({ local: [x, y, z] }) {
      const h = 32 - max(0, min(20, floor((z - 95) * 0.8)))
      const edge = 24 + max(0, floor((z - 95) / 3)) - abs(x)
      if (edge < 0) return
      if (edge <= 1) return y > h + 1 ? undefined : y >= h ? "white" : y > h - 2 ? "brass" : "sand"
      if (y >= h || y < h - 2) return
      if (abs(x) < 9) return abs(x) === 7 ? "gold" : "rose"
      return y > h - 1 ? "cream" : "sand"
    },
  },
  crossing: {
    name: "贯通两条运河的横堤",
    preview: "sand",
    apply({ local: [x, y, z] }) {
      if (y > 11) {
        if (abs(z - 124) === 7) return "white"
        if (abs(z - 124) === 5) return "gold"
        if (abs(z - 124) === 4) return "jade"
        return x % 5 ? "sand" : "cream"
      }
      if (y > 10) return "ash"
      if (abs(z - 124) < 6) return
      const u = abs((abs(x) - 99) % 30 - 15)
      const r = hypot(u, y * 1.69)
      if (r < 12) return
      if (r < 13.5) return "white"
      if (u >= 13.5 && y < 2) return "shade"
      return r < 14.7 ? "brass" : "sand"
    },
  },
}

/** 两侧的小码头只围四壁，顶面画相同的浅石边线，水下留给整片海。 */
export function wharf(g: Joinery, id: string, x: number, z: number, w: number, d: number, h: number): void {
  const t = g.group(id, { translate: [x, 0, z] })
  t.box("base", "ash", [0, h - 0.5, 0], [w + 1, 1, d + 1])
  t.box("path", "sand", [0, h - 0.5, 0], [w - 2, 1, d - 2])
  for (const side of [-1, 1]) {
    for (const turn of [0, 90]) {
      const a = turn ? d : w, b = turn ? w : d
      const wall = t.group("wall-" + side + "-" + turn, { rotate: turn + (side > 0 ? 0 : 180) })
      wall.box("quay", "shade", [0, (h - 2) / 2, b / 2 - 0.5], [a, h, 1.27])
      wall.box("cap", "cream", [0, h - 1.5, b / 2], [a, 1, 2])
      for (let k = -a / 2 + 1; k <= a / 2; k += 12) {
        wall.box("pier-" + k, "ash", [k, (h - 2) / 2, b / 2], [2.12, h, 2])
        wall.box("edge-" + k, "white", [k, h - 2.5, b / 2], [2.12, 1, 2.5])
      }
    }
  }
}

function terrace(g: Joinery): void {
  const foot = g.group("terrace", undefined, "水门长廊")
  const arc = (r: number, y: number): Point[] => seq(88, t => [r * cos(t*PI), y, -r * sin(t*PI)])
  foot.strip("rear", "ash", arc(99,-1), arc(99,32), 1.65)
  for (const [i, h] of [1.5, 11.5, 30.5].entries()) foot.line("foot-" + i, "sand", arc(99, h), 1.74)
  for (let j = 0; j < 15; j++) {
    const l = foot.group("support-" + j, { rotate: j * 180 / 14 - 90 })
    l.box("quoin", "blush", [0, 15, -99], [4, 32, 4])
    l.box("collar", "cream", [0, 29, -99], [5, 4, 5])
    l.box("water", "shade", [0, 1, -99], [5.5, 4, 5.5])
    l.box("lamp", "honey", [0, 18, -101], [1.2, 4, 1.4])
  }
  const vents = (id: string, at: Point, turn: number, width: number) => {
    const bay = foot.group(id, { translate: at, rotate: turn })
    const n = round(width / 18)
    bay.add({
      id: "arcade", kind: "box", center: [0, 15, 0], size: [width, 32, 2.4], fill: "plinth", params: { count: n },
    })
    bay.box("course", "white", [0, 30.5, 1.35], [width, 1, 3])
    bay.box("band", "brass", [0, 29.5, 1], [width, 1, 2])
    for (let k = 0; k <= n; k++) {
      const x = (k / n - 0.5) * width
      column(bay, "pier-" + k, [x, 12, 2], 14, 1.36)
      bay.box("support-" + k, "ash", [x, 5, 1.3], [3, 12, 3.17])
    }
  }
  vents("front", [0, 0, 93], 0, 288)
  foot.box("front-deck", "cream", [0, 31.5, 93], [295, 1, 10])
  for (const s of [-1, 1]) {
    vents("side-" + s, [144*s, 0, 21], 90*s, 144)
    vents("back-" + s, [115*s, 0, -51], 180, 58)
    foot.box("court-" + s, "cream", [s * 122, 31.5, 21], [50, 1, 145])
    foot.box("corner-" + s, "sand", [s * 91, 31.5, -25], [15, 1, 52])
  }
}

function courtyard(g: Joinery): void {
  const f = g.group("court", undefined, "水阶花园")
  f.box("stone", "landing", [0, 5.5, 123], [225, 13, 71])
  f.box("road", "crossing", [-7, 5.5, 124], [387, 13, 15])
  f.box("steps", "stair", [0, 22, 105], [69, 24, 32])
  for (const s of [-1, 1]) {
    const side = f.group("garden-" + s, { scale: [s, 1, 1] })
    rail(side, "portal", [55, 32, 96], 54)
    rail(side, "loge", [112, 32, 96], 52)
    for (const x of [39, 65, 98, 135]) festoon(side, "flowers-" + x, [x, 33, 97], 15, 27*x+s)
    for (const x of [29, 81, 139]) lamp(side, "gaslight-" + x, [x, 36, 96], 5)
    for (const x of [35, 50, 61, 105, 131]) pine(side, "pine-" + x, [x, 32, 89], 12 + x % 13)
    for (const x of [43, 118]) cherry(side, "cherry-" + x, [x, 32, 88], 14 + x % 5, x * s)
    for (let k = 0; k < 4; k++) {
      const z = 95 + k * 7, h = 32 - floor((z - 95) * 0.8)
      lamp(side, "stairlight-" + k, [23 + floor((z - 95) / 3), h + 1, z])
    }
    wharf(side, "promenade", 131, 105, 42, 21, 12)
    wharf(side, "jetty", 163, 125, 24, 27, 12)
    rail(side, "bridge", [130, 12, 131], 37)
    for (const x of [105, 130, 151]) lamp(side, "bridge-light-" + x, [x, 12, 131])
    rail(side, "garden-edge", [62, 12, 156], 44)
    for (const x of [40, 85]) lamp(side, "landing-light-" + x, [x, 16, 156], 4)
    for (const x of [39, 55, 78, 96]) pine(side, "tree-" + x, [x,12,140], 11 + x % 9)
    for (const x of [54, 75]) {
      festoon(side, "cascade-" + x, [x, 13, 156], 21, 211 + x)
      cherry(side, "bloom-" + x, [x,12,149], 16 - x % 3, x * s)
    }
    side.box("couch", "walnut", [62, 13, 136], [14, 2, 1.8])
    side.box("bench", "pear", [62, 12.5, 135], [14, 1, 1.8])
    for (let k = 0; k < 5; k++) {
      const x = 35 + k * 16
      side.box("box-" + k, "cream", [x, 13, 105], [11, 2, 5])
      side.box("flowers-" + k, "foliage", [x, 14.8, 105], [11, 1.7, 5])
      lamp(side, "post-" + k, [x - 8, 12, 105])
    }
  }
  for (let k = 0; k < 9; k++) {
    const w = 69 - 3 * k, z = 159 + 2*k
    f.box("approach-" + k, "sand", [0, 9.5-k, z], [w, 3, 2.2])
    f.box("curve-" + k, "white", [0, 10.5-k, z + 0.54], [w+1, 1.17, 1.24])
    for (const s of [-1, 1]) f.box("mould-" + k + "-" + s, "cream", [s*w/2, 10-k, z], [3, 3, 3])
  }
  wharf(f, "low-quay", 0, 179, 54, 9, 3)
  for (const s of [-1, 1]) lamp(f, "low-light-" + s, [s*25, 3, 181])
}

/** 踏面高十二格的东西横堤与主岛桥同高，中央红毯引向三十二格处的书墙。 */
export function quays(g: Joinery): void {
  terrace(g)
  courtyard(g)
}
