import { defineBuilding, type Fills, type Point } from "astra-canvas"
import { Craft, camera, gallery, fills, mod, offset, palette, polar, range, tau } from "../craft.ts"
import { bench, glasshouse, glazing, lantern, station, tree } from "../garden.ts"

const rise = 84
const base = 20
const summit = base + rise
const turn = (2.5 * tau) / rise
const radius = (t: number) => 19 + 1.15 * Math.sin(2 * t * turn) + 0.55 * Math.sin(3 * t * turn)
const ramp = (t: number, d: number, h: number) => polar(radius(t) + d, base + t + h, t * turn)

const towerFills: Fills = {
  ...fills,
  ...glazing,
  deck: {
    name: "瞭望盘与螺梯开口",
    preview: "pearl",
    apply({ local: [x, y, z], params: p }) {
      x -= 0.5
      z -= 0.5
      const r = Math.hypot(x, z),
        a = Math.atan2(x, z)
      // Reserve head room over the last stretch of the public ramp.
      if (p.top && r > 12.2 && mod(Math.PI - a, tau) < turn * 10) return
      const d = p.r - r
      if (y < (p.top ? summit : base) - 1) return d < 1.3 ? "champagne" : d < 3 ? "iron" : "bone"
      if (d < 1.5) return "pearl"
      if (d < 2.2 || Math.abs(r - 8) < 0.48 || Math.abs(r - 12) < 0.48) return "honey"
      if (Math.abs(Math.sin(a * 8)) * r < 3.5) return "bone"
      return r > 15 ? "elm" : "pearl"
    },
  },
  iris: {
    name: "八瓣天顶玻璃",
    preview: "lagoon",
    apply({ local: [x, y, z] }) {
      x -= 0.5
      z -= 0.5
      const a = Math.atan2(x, z),
        r = Math.hypot(x, z)
      if (r < 4.9) return
      if (Math.sin(a * 8) ** 2 < 0.19) return Math.floor(y) % 14 === 0 ? "lamp" : "pearl"
      return Math.cos(a * 8) < 0 ? "cobalt" : "lagoon"
    },
  },
}

// A strip connects the matching edges of adjacent radial sections. Individual
// one-block risers make this a real stair; a single helix would cut some treads.
function strip(c: Craft, id: string, a: Point, b: Point, d: Point, e: Point, fill: string) {
  c.add({ id, kind: "face", points: [a, b, d, e].map((p) => offset(p, 0.5, 0.5, 0.5)), fill })
}

function skyWalk(c: Craft) {
  for (let t = 0; t < rise; t++) {
    const g = c.group("step-" + t, "空中花径 · " + (t + 1))
    const p = (u: number, d: number, h: number) => polar(radius(t + u) + d, base + t + h, (t + u) * turn)
    const slab = (id: string, d0: number, d1: number, h: number, fill: string) =>
      strip(g, id, p(0, d0, h), p(0, d1, h), p(1, d1, h), p(1, d0, h), fill)
    slab("belly", -4.9, 5, -2, "bone")
    slab("tread", -4.9, 5, -1, t % 7 ? "elm" : "pinewood")
    for (const side of [-1, 1]) {
      const d = side * 5
      const row = (name: string, h: number, fill: string) => g.line(name + side, [p(0, d, h), p(1, d, h)], fill)
      row("edge-", -2, t % 7 === 0 ? "champagne" : "pearl")
      row("edgeTop-", -1, "pearl")
      row("wall-", 0, side === -1 ? "lagoon" : "pearl")
      row("glaze-", 1, side === -1 ? "pane" : "lagoon")
      row("cap-", 2, t % 7 ? "champagne" : "lamp")
    }
    slab("bed", 2.4, 4.4, 0, "moss")
    slab("buds", 2.4, 4.4, 1, "ivy")
    const blossom = [1, 3, 0, 1, 2][Math.floor(t / 4) % 5]
    if (t % 3) {
      g.bulb("azalea", p(0.4, 3.72, 2.2), [1.84, 1.12 + (t % 2) * 0.36, 1.73], "crown", { tone: blossom })
    }
    if (t % 4 === 1) {
      const from = p(0.42, 5.9, 2)
      g.line("trail", [p(0.42, 3, 2), from, offset(from, 0, -(t % 7) - 4, 0)], "ivy", 0, { tone: t % 5 })
      g.bulb("pocket", p(0.52, 5.82, 1.37), [1.78, 2.02, 1.76], "crown", { tone: blossom })
      g.line("trail2", [p(0.6, 4, 2), p(0.6, 6.1, 2), p(0.6, 6.1, -4)], "ivy")
    }
    if (t % 7 === 3) {
      const [x, , z] = p(0.45, 3.7, 1)
      tree(g, "bonsai", [Math.round(x), base + t + 1, Math.round(z)], 8 + (t % 3), t % 3, 0.48)
    }
    if (t % 4 === 2) {
      const h = base + t
      const a = (t + 0.5) * turn
      g.line("cantilever", [polar(6, h - 9, a), polar(11, h - 5, a), p(0.5, 3, -2)], "honey", 1.06)
      g.line("brace", [polar(6, h - 6, a + 0.45), polar(11, h - 5, a), p(0.5, 3, -2)], "pearl", 0.94)
      g.line("beam", [polar(6, h - 2, a), p(0.5, 3, -2)], "iron", 0.88)
    }
  }
  c.line(
    "heating",
    range(rise * 2 + 1, (j) => ramp(j / 2, 3.85, -3.3)),
    "honey",
    1.08,
  )
  c.line(
    "trace",
    range(rise * 2 + 1, (j) => ramp(j / 2, 4.58, -3.27)),
    "lamp",
  )
}

function dais(c: Craft) {
  c.disc("apron", [0, 5, 0], 23.55, 1, "tiles")
  c.disc("foot", [0, 6, 0], 10.5, 1, "iron")
  c.disc("basin", [0, 7, 0], 9.5, 1, "spring")
  for (let i = 0; i < 12; i++) {
    const a = ((i + 0.5) / 12) * tau
    const [x, , z] = polar(18, 0, a)
    c.disc("plinth-" + i, [x, 6, z], 2.65, 2, "honey")
    c.disc("column-" + i, [x, 8, z], 1.75, 7, "bone", 1.26)
    c.line("bifurcate-a-" + i, [[x, 14, z], polar(21, 18, a + 0.13)], "pearl", 1.18)
    c.line("bifurcate-b-" + i, [[x, 14, z], polar(21, 18, a - 0.13)], "pearl", 1.18)
    c.line("inlay-" + i, [polar(19, 8, a), polar(19, 13, a)], "lamp")
  }
  c.disc("floor", [0, base - 2, 0], 24.25, 2, "deck", { r: 24.25, top: 0 })
  c.arc("cornice", 23, 17, "pearl", 0.94)
  c.arc("fascia", 23, 16, "iron")
  c.arc("rail", 23.5, base, "fence", 0, 1.3, 5.17)
  c.arc("wall", 23.5, base, "lagoon", 0, 0.28, 0.56)
  for (const a of [1.8, 2.95, 4.1]) {
    const [x, , z] = polar(19, 0, a)
    const at: Point = [Math.round(x), base, Math.round(z)]
    c.disc("planter-" + a, at, 4.1, 2, "pot")
    tree(c, "arbor-" + a, offset(at, 0, 2, 0), 10, a < 2.9 ? 1 : 0)
  }

  // Ground access points south, the elevated heat corridor comes from the west.
  for (let t = 0; t < 14; t++) {
    const z = 38 - t
    c.box("steps-" + t, [-4, 6 + t, z], [4, 5 + t, z], t % 7 === 6 ? "champagne" : "pearl")
    for (const i of [-1, 1]) {
      c.box("stringer-" + i + "-" + t, [5 * i, 6, z], [5 * i, 6 + t, z], "bone")
      c.tile("handrail-" + i + "-" + t, [5 * i, 7 + t, z], t % 6 ? "honey" : "lamp")
    }
  }
  c.box("landing", [-5, 18, 23], [5, 19, 24], "pearl")
  for (const s of [-1, 1]) lantern(c, "post-" + s, [s * 5, 6, 39])
  c.box("airbridge", [-28, 18, 14], [-8, 19, 24], "bone")
  c.box("decking", [-28, 19, 15], [-8, 19, 23], "elm")
  c.box("lip", [-28, 20, 24], [-8, 20, 24], "fence")
  c.box("lip-n", [-28, 20, 14], [-19, 20, 14], "fence")
}

function mast(c: Craft) {
  c.disc("shaft", [0, 6, 0], 6.2, 97, "iris")
  c.disc("meter", [0, 6, 0], 2.6, 95, "indicator")
  for (let i = 0; i < 4; i++) {
    const angle = (i * tau) / 4
    c.line(
      "riser-" + i,
      range(41, (j) => polar(7.45, 7 + j * 2.3, angle + j * 0.126)),
      "pearl",
      1.45,
    )
    c.line(
      "pipe-" + i,
      range(41, (j) => polar(7.4, 7 + j * 2.3, angle + j * 0.126 + 0.26)),
      "honey",
      0.94,
    )
  }
  for (let y = 11; y < 95; y += 14) {
    c.arc("clasp-" + y, 7, y, "iron", 1.7)
    c.arc("joint-" + y, 8, y + 1, "champagne")
  }
}

function lanternDeck(c: Craft) {
  c.disc("head", [0, 92, 0], 8.5, 3, "iron", 12.6)
  c.disc("neck", [0, 95, 0], 12.8, 1, "champagne")
  c.band("skylight", [0, 96, 0], 10.8, 12.2, 6, "lagoon")
  c.band("ring", [0, 101, 0], 11, 13.3, 1, "milk")
  for (let j = 0; j < 20; j++) {
    const a = (tau * j) / 20
    c.line("strut-" + j, [polar(11, 95, a), polar(12, 101, a)], j % 2 ? "honey" : "pearl", 0.85)
    if (a > 1.2 && a < Math.PI + 0.1) continue
    c.line("rib-" + j, [polar(12, 95, a), polar(16, 98, a), polar(23.6, 102, a)], "pearl", 1.13)
    c.line("gold-" + j, [polar(12.3, 94, a), polar(16.5, 97, a), polar(24, 101, a)], "honey")
    c.line("light-" + j, [polar(19, 100, a), polar(23.6, 102, a)], "lamp", 0.82)
  }
  c.disc("deck", [0, summit - 2, 0], 25.25, 2, "deck", { r: 25.25, top: 1 })
  for (const [y, r, m] of [
    [101, 24, "iron"],
    [102, 25, "champagne"],
    [103, 25, "pearl"],
    [104, 24.7, "lagoon"],
    [105, 24.7, "fence"],
  ] as const)
    c.arc("edge-" + y, r, y, m, 0, Math.PI, tau + Math.PI - turn * 10)
  c.line("return", [polar(24.7, 104, Math.PI - turn * 10), polar(12.2, 104, Math.PI - turn * 10)], "fence")
  for (let j = 0; j < 10; j++) {
    const a = (tau * j) / 10
    if (a > 1.2 && a < Math.PI + 0.1) continue
    const [x, , z] = polar(22.8, 105, a)
    lantern(c, "marker-" + j, [Math.round(x), 104, Math.round(z)], j % 2 ? 5 : 4)
    c.arc("herbs-" + j, 22.65, 104, "ivy", 1, a - 0.12, a + 0.12)
    for (const d of [-1, 1]) {
      const at = polar(22.5, 105, a + d * 0.095)
      c.bulb("bloom-" + j + "-" + d, at, [1.9, 1.16, 1.74], "crown", { tone: j % 4 })
    }
    if (j === 4 || j === 6 || j === 9) {
      const point = polar(20, 104, a)
      c.disc("stand-" + j, point, 1.05, 2, "iron")
      c.line("glass-" + j, [polar(19.6, 106, a), polar(22.35, 107, a)], "honey", 0.94)
      c.bulb("optics-" + j, polar(22.65, 107, a), [1.15, 1.15, 1.15], "cobalt")
    }
  }
  bench(c, "view", [0, summit, 18])
  bench(c, "sunset", [-17, summit, -2], 5, -90)
  const glass = c.group("beacon", "穹灯观测舱")
  glasshouse(
    glass,
    summit,
    [
      [0, 11.9],
      [5, 11.9],
      [8, 10.7],
      [11, 8.2],
      [13, 5.3],
      [14, 2.7],
    ],
    12,
    false,
    true,
  )
  for (const s of [-1, 1]) glass.box("portal-" + s, [-2, 104, 10 * s], [2, 108, 14 * s], "air")
  station(c, "wind", [7, summit, 0], -90)
  station(c, "sky", [-7, summit, 0], 90)
  c.disc("eyepiece", [0, summit, 0], 2.3, 2, "shark")
  c.disc("mount", [0, summit + 2, 0], 1.15, 3, "honey")
  c.line(
    "scope",
    [
      [2, 107, -2],
      [-5, 112, 4],
    ],
    "iron",
    1.42,
  )
  c.line(
    "objective",
    [
      [-4, 111.4, 3],
      [-5, 112, 4],
    ],
    "champagne",
    1.82,
  )
  c.disc("cup", [0, 119, 0], 3.6, 2, "turquoise", 2.6)
  c.disc("lamp", [0, 121, 0], 2.15, 4, "lamp")
  c.disc("cap", [0, 125, 0], 3.25, 3, "champagne", 0.8)
  c.box("rod", [0, 127, 0], [0, 137, 0], "honey")
  c.tile("flash", [0, 138, 0], "milk")
  // The little swallow-shaped vane points to the surrounding meadow.
  c.line(
    "tail",
    [
      [4.11, 135, -2],
      [1, 134, 0],
      [-4, 134, 2],
      [-6, 135, 3],
    ],
    "saffron",
  )
  c.line(
    "wing",
    [
      [-3, 134, 2],
      [-1, 137, 4],
      [2, 137, 5],
    ],
    "pearl",
  )
  c.line(
    "wing-b",
    [
      [-3, 134, 2],
      [-3, 135, -2],
      [-2, 136, -4],
    ],
    "pearl",
  )
}

export default defineBuilding({
  name: "回燕塔 · 高空气象台",
  namespace: "firstspring-swallow",
  seed: 443,
  palette,
  fills: towerFills,
  cameras: gallery(
    [
      camera("spire", "回燕观测塔", [-97, 110, 164], [0, 68, 0], 45),
      camera("top", "晨光穹灯", [44, 137, 51], [0, 113, 0], 49),
      camera("walk", "半空花径", [4, 56.8, 19], [17, 60, 7], 79),
    ],
    0.49,
  ),
  build() {
    const c = new Craft()
    dais(c.group("base", "露台与入口"))
    mast(c.group("shaft", "螺旋导管"))
    lanternDeck(c.group("crown", "黄铜观测盘"))
    skyWalk(c.group("avenue", "八十四级空中花径"))
    return c.parts
  },
})
