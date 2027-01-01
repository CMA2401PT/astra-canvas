import type { Fill, Part, Point } from "astra-canvas"
import { Joinery, beacon, grain, seq } from "@/shared/lib/joinery.ts"

const sheds: Point[] = [[-165, 11, 204], [-134, 11, 205], [-95, 11, 204]]
const slips = [-169, -116, -76]
export const pontoon: Point = [-116, 5, 259]

/** 先从高处的花市下到工棚，再由坡道去水边。泊位之间留空，能从船上看见木桩。 */
export const dock: Fill = {
  name: "双层木栈埠", preview: "ashwood",
  apply({ local: [xx, yy, zz] }) {
    const x = Math.floor(xx), y = Math.floor(yy), z = Math.floor(zz)
    const a = x + 183, b = z - 189
    const finger = Math.min(...slips.map(t => Math.abs(x - t)))
    if (a < 0 || b < 0 || a > 119) return
    if (z > 242 && (finger > 4 || z > (x < -150 ? 250 : x < -90 ? 261 : 254))) return
    const staircase = finger <= 4 && z >= 226 && z < 235
    const edge = staircase || z > 242
    const level = z < 226 ? 11 : staircase ? 10 - Math.floor((z - 226) * 6 / 9) : 5
    const t = y - level
    if (t >= 0) {
      if (z === 225 && finger > 4 && t <= 1) return t === 1 && x % 5 ? "brassRail" : "oak"
      if (edge && finger === 4 && t === 0) return "copper"
      return
    }
    const pile = edge ? finger === 3 && z % 5 === 0 : a % 6 < 2 && (b % 9 < 2 || z === 241 || z === 242)
    if (pile) return y === 0 || y === level - 3 ? "iron" : y === 1 ? "green" : "keel"
    if (t === -1) {
      if (edge && finger === 4 || z === 242 || z === 225) return "gold"
      return (z % 4 ? grain(x, z) > .25 : z % 8 === 0) ? "ashwood" : "umber"
    }
    if (t === -2 && (a % 6 === 0 || b % 9 === 0 || finger === 3 || z === 242)) return "oak"
    if (z > 222 && z <= 225 && t === -3) return "umber"
    if (z === 225 && y >= 5 && finger > 4) return a % 6 < 2 ? "gold" : "brick"
  },
}

/** 帆匠的铺面兼作船坞。卷轴上方留着整道拱窗，让泊船人看见里面的暖灯。 */
export const sailmaker: Fill = {
  name: "补帆人家", preview: "terracotta",
  apply({ local: [xx, yy, zz], params: { tint } }) {
    const x = Math.floor(xx), z = Math.floor(zz), y = Math.floor(yy), u = Math.abs(x), v = Math.abs(z)
    const r = Math.hypot(u, Math.max(0, y - 7)), ridge = Math.floor(26 - .72 * u)
    const edge = Math.min(11 - u, 12 - v)
    const oak = tint === 2 ? "bronze" : "oak"
    if (y === ridge + 1 && u === 0) return z % 3 ? "gold" : "copper"
    if (y > ridge || edge < -2) return
    if (y >= ridge - 1) {
      if (v === 14) return y === ridge ? "copper" : "chalk"
      if (v === 13) return "bronze"
      if (!u || z % 6 === 0 || u === 13) return tint ? "tangelo" : "jade"
      return tint ? "terracotta" : "green"
    }
    if (edge < -1) return
    if (v > 11) {
      if (r < 6.42) return
      if (r < 7.5) return "gold"
      if (r < 8.4) return v === 13 ? "silk" : oak
      const eye = Math.hypot(x, y - 19)
      if (eye < 2.4) return v === 12 ? "amber" : !x || y === 19 ? "oak" : undefined
      if (eye < 3.63) return tint === 1 ? "gold" : "verdigris"
      if (edge < 0) return u % 4 || y > 15 ? undefined : "stone"
      if (u >= 9 && y < 14) {
        if (y < 2 || y === 13) return "chalk"
        return y === 7 || y === 4 || y === 10 || u === 11 ? oak : "amber"
      }
      if (!x || y === 16 || u === 8) return "ashwood"
      return tint === 1 ? "apricot" : "silk"
    }
    if (u === 11) {
      if (z % 4 === 0 || y < 2 || y === 7 || y >= 13) return y === 7 || y === 15 ? "copper" : "stone"
      if (y === 3 || y === 10) return "umber"
      return z % 2 ? "amber" : oak
    }
    if (u === 12 && z % 4 === 0) return y === 7 ? "edge" : y < 1 ? "rock1" : "chalk"
    if (edge === 1 && y < 2 && u >= 7) return "oak"
    if (y === 15 && v % 4 === 0 && u < 11) return "keel"
    if (v % 4 === 0 && y + u === 22 && y > 14) return "ashwood"
    if (y === 18 && v % 4 === 0 && u < 9) return "gold"
  },
}

function workroom(g: Joinery, tint: number): void {
  g.add({
    id: "vault", kind: "box", fill: "sailmaker", center: [.5, 14, .5], size: [27, 28, 29], params: { tint },
  })
  g.span("winch", "bronze", -6, 10, 6, 6, 11, 7)
  for (const x of [-6, 6]) {
    const side = g.group("drum-" + x, { translate: [x, 0, 6] })
    side.cylinder("axle", "oak", [.5, 8, .5], 1.5, 16)
    for (const y of [1, 8, 12]) side.cylinder("rim-" + y, "copper", [.5, y + .5, .5], 2.1, 1)
    side.span("cap", "gold", 0, 14, 0, 0, 16, 0)
    side.span("lamp", "amber", 0, 7, 2, 0, 9, 2)
  }
  // 中间一匹帆布正被风吹向码头。两翼已经裁下的布收在梁上。
  const cloth = tint === 0 ? "jade" : tint === 1 ? "terracotta" : "bluebell"
  for (let x = -4; x <= 4; x++) {
    const rim = (u: number): Point[] => seq(15, t => [
      u + .14 * Math.sin(6 * t), 10 - (tint === 1 ? 8.5 : 4.8) * t, 7 + (1.92 + .18 * u) * Math.sin(t * 3.4) + t * t * 6,
    ] as Point)
    g.strip("sheet-" + x, Math.abs(x) === 3 ? cloth : "ivory", rim(x), rim(x + 1), .82)
  }
  for (let x = -8; x < 9; x += 4) {
    g.span("rack-" + x, "oak", x, 0, -7, x, 2, -4)
    g.span("roll-" + x, x % 8 ? "silk" : cloth, x - 1, 3, -7, x + 1, 4, -4)
    g.span("glow-" + x, "amber", x, 13, -7, x, 14, -7)
  }
  const striped = tint === 1 ? "lacquer" : tint === 0 ? "bluebell" : "saffron"
  for (let i = -8; i <= 8; i++) {
    const fill = Math.floor((i + 8) / 2) % 2 ? striped : "ivory"
    g.span("canopy-" + i, fill, i, 11, 14, i, 11, 15)
    g.span("ruffle-" + i, fill, i, 9, 16, i, 10, 17)
  }
  for (const x of [-8, 8]) {
    g.span("pole-" + x, "oak", x, 0, 16, x, 11, 16)
    g.span("foot-" + x, "gold", x, 0, 16, x, 1, 16)
    g.span("lamp-" + x, "amber", x, 7, 17)
    g.span("crown-" + x, "gold", x, 8, 17)
  }
}

function skiff(g: Joinery, tint: string, open: boolean): void {
  const curve = (s: number, level: number): Point[] => seq(35, t => [
    s * (1.7 + .75 * level) * (.22 + Math.sin(Math.PI * t) ** .68),
    level + .12 + 2.1 * (2 * t - 1) ** 4,
    (t - .5) * (22 + 1.6 * level),
  ] as Point)
  g.strip("bottom", "keel", curve(-1, 0), curve(1, 0), 1.1)
  for (const s of [-1, 1]) {
    g.strip("hull-" + s, tint, curve(s, 0), curve(s, 2), .92)
    g.line("edge-" + s, "edge", curve(s, 2.7), .78)
  }
  for (const z of [-6, 0, 6]) g.box("bench-" + z, "ashwood", [0, 2, z], [5.4, 1, 1.81])
  g.box("mast", "oak", [0, 10.6, 0], [1.1, 20, 1.13])
  g.line("halyard", "copper", [[0, 3, -10], [0, 20, 0], [0, 4, 13]])
  if (open) {
    const f = (s: number): Point[] => seq(21, t => [
      Math.sin(Math.PI * s) * t * 2.8, 19 - 14 * t, 1 + (.6 + 8.4 * t) * s,
    ] as Point)
    for (let i = 0; i < 7; i++) g.strip("canvas-" + i, i === 5 ? tint : "silk", f(i / 7), f((i + 1) / 7), .87)
  } else g.box("roll", "ivory", [0, 5, 4], [1.76, 1.63, 9])
  g.line("flag", "velvet", [[0, 20, 0], [2, 20, 0], [6, 18, .56]], .83)
  g.box("star", "flame", [0, 21, 0], [1.15, 1.2, 1.08])
}

/** 商铺前的灯串越过工棚，把三个泊位串起来。道口和升降坡两端不设货堆。 */
export function wharf(): Part {
  const root = new Joinery()
  const port = root.group("wharf", undefined, "替明天缝好风帆")
  port.box("quay", "dock", [-123.5, 6, 225.5], [120, 16, 73])
  for (const [i, p] of sheds.entries()) workroom(port.group("shed-" + i, { translate: p }), i)
  for (const [i, x] of slips.entries()) {
    for (const s of [-1, 1]) {
      const d = port.group("finger-" + i + "-" + s, { translate: [x + s * 4, 0, 0] })
      for (const z of [235, 243, i === 1 ? 260 : 250]) {
        d.span("bollard-" + z, "keel", 0, -1, z, 0, 6, z)
        d.span("brass-" + z, "gold", 0, 6, z)
        if (z > 247) beacon(d, "signal", [.5, 5, z + .5], true)
      }
    }
  }
  // 沿坡送到海边的花分色系装箱，空箱仍旧摞在两侧。
  for (const [i, x] of [-174, -156, -139, -115, -96, -71].entries()) {
    for (const s of [-1, 1]) {
      const z = i === 3 ? 250 : 232
      const u = i === 3 ? -116 + s * 4 : x + s * 2
      const basket = port.group("bouquet-" + i + "-" + s, { translate: [u, 5, z] })
      basket.span("crate", "oak", -1, 0, -2, 1, 0, 2)
      basket.span("leaves", "foliage", -1, 1, -2, 1, 1, 2)
      const dyes = (i + s) % 3 ? ["rose", "peach", "coral", "sakura"] : ["iris", "wisteria", "ivory", "saffron"]
      for (let k = 0; k < 5; k++) {
        const v = k % 3 - 1
        basket.span("bud-" + k, dyes[(k + i) % 4], v, 2, k - 2, v, k === 2 ? 3 : 2, k - 2)
        basket.span("spike-" + k, k % 2 ? "fern" : "saffron", v > 0 ? -1 : 1, 2, k - 2)
      }
    }
  }
  const lanterns = [-181, -156, -136, -106, -85, -65]
  for (const [i, x] of lanterns.entries()) {
    const span = port.group("post-" + i, { translate: [x, 11, 225] })
    span.span("shaft", "keel", 0, -11, 0, 0, 8, 0)
    beacon(span, "lamp", [.5, 6, .5], true)
    span.span("band", "copper", 0, 3, 0)
    if (!i) continue
    const previous = lanterns[i - 1]
    const string = seq(18, t => [.5 + (previous - x) * t, 9 - 3.24 * Math.sin(t * Math.PI), .5] as Point)
    span.line("wire", "bronze", string)
    for (let k = 2; k < 18; k += 2) {
      const [u, y, z] = string[k]
      span.box("lamp-" + k, k % 4 ? "flame" : "amber", [u, y - 1, z], [1.24, 1.57, 1.16])
    }
  }
  for (const [i, x] of [-174, -127, -93, -68].entries()) {
    const cargo = port.group("goods-" + i, { translate: [x, 5, 236] })
    for (let k = 0; k < 3; k++) {
      const barrel = cargo.group("box-" + k, { translate: [k % 2 * 4, 0, Math.floor(k / 2) * 4] })
      const h = 3 + (i + k) % 2
      barrel.cylinder("cask", "umber", [.5, h / 2, .5], 1.74, h)
      barrel.cylinder("band", "bronze", [.5, h - .5, .5], 1.8, 1)
      barrel.span("lid", "ashwood", 0, h - 1, 0)
    }
  }
  const boats = new Joinery()
  port.add({ kind: "group", id: "boats", sampling: "touch", children: boats.parts })
  skiff(boats.group("launch", { translate: [-141, 0, 258], rotate: 36 }), "lacquer", true)
  skiff(boats.group("olive", { translate: [-99, 0, 259], rotate: -19 }), "green", false)
  skiff(boats.group("sloop", { translate: [-190, 0, 214], rotate: 13 }), "bluebell", true)
  return root.parts[0]
}
