import { loft, regular, seedFor, type Fills, type Point } from "astra-canvas"
import { Craft, offset, polar, range, tau } from "./craft.ts"

export const glazing: Fills = {
  glasswork: {
    name: "采光带",
    preview: "pane",
    apply({ uvw: [, v], local: [x, , z], params: p }) {
      const a = Math.atan2(x, z),
        r = Math.hypot(x, z)
      const u = (a / tau) * p.n
      const edge = (((0.5 - Math.abs(u - Math.round(u))) * tau) / p.n) * r
      if (v < 0.033) return "honey"
      if (edge < 0.55) return "pearl"
      if (v > 0.97 || v < 0.105) return "lagoon"
      if (p.tint && v < 0.25) return "sun"
      return Math.sin(tau * (v * 2.4 + 0.16 * Math.cos(a * 3))) > 0.9 ? "lagoon" : "pane"
    },
  },
  bezels: {
    name: "铜榫弓架",
    preview: "pearl",
    apply({ along: s }) {
      const u = s % 14
      return u < 1.1 ? "honey" : u < 2 ? "champagne" : "pearl"
    },
  },
  pot: {
    name: "暖床",
    preview: "bone",
    apply({ local: [x, , z], part, uvw: [, v] }) {
      if (part.kind !== "cylinder") return
      const d = part.radius - Math.hypot(x - part.center[0], z - part.center[2])
      return d >= 1 ? "moss" : v < 0.5 ? "honey" : "bone"
    },
  },
}

// Each section is [height above springing, radius]. Projecting the same sections
// onto two sets of meridians keeps the ribs registered with the glass skin.
export function glasshouse(c: Craft, y: number, rings: [number, number][], n: number, heavy = false, tint = false) {
  const turn = 180 / n
  const shell = loft(
    rings.map(([h, r]) => ({ y: y + h + 0.02, profile: regular(n, r, turn) })),
    { solid: false },
  )
  c.add({
    id: "skin",
    ...shell,
    transform: { translate: [0.5, 0, 0.5] },
    fill: "glasswork",
    params: { n, tint: +tint },
  })
  const [rise, top] = rings.at(-1)!
  const r0 = rings[0][1]
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * tau
    const path = (d: number) => rings.map(([h, r]) => polar(r + d, y + h, a))
    c.line("rib-" + i, path(heavy ? 0.5 : 0.15), heavy ? "bezels" : "pearl", heavy ? 1.04 : 0.78)
    if (heavy) {
      c.line("rail-" + i, path(-1.1), "honey")
      if (i % 4 === 1) c.line("edge-" + i, path(1.4), "champagne")
      c.line("flute-" + i, [polar(r0 + 1.2, y, a), polar(r0 + 1.2, y + 5, a)], "pearl", 1.4)
      c.line("wedge-" + i, [polar(r0 + 2.3, y + 1, a), polar(r0 + 2.3, y + 4, a)], "lamp")
    }
  }
  for (let i = 0; i < rings.length - 1; i++) {
    const [h, r] = rings[i]
    if (i % 2 && h > 6 && i !== rings.length - 2) continue
    const fill = i === 0 ? "pearl" : i % 3 ? "mist" : "honey"
    c.line(
      "girth-" + i,
      range(n + 1, (j) => polar(r + 0.1, y + h, ((j + 0.5) * tau) / n)),
      fill,
      i === 0 ? 1.25 : 0,
    )
  }
  c.disc("crown", [0, y + rise, 0], top + 0.85, 1, "pane")
  c.band("keystone", [0, y + rise, 0], Math.max(0.9, top - 1), top + 1.32, 1, "honey")
}

// Layered whorls with separate wood and blossom silhouettes, even on the small trees.
export function tree(c: Craft, id: string, at: Point, h: number, tone = 1, spread = 0.43) {
  const b = c.group(id, ["青枫", "山樱", "金合欢", "紫藤"][tone], at)
  const rand = (i: number) => seedFor(h * 173 + tone, id + i) / 4294967296
  const n = h > 14 ? 8 : h > 8 ? 5 : 3
  const crown = h * spread
  const start = rand(0) * tau
  const lean = polar(crown * 0.22, h * 0.5, start)
  const trunk = h < 10 ? 0 : h * 0.084
  b.line(
    "bole",
    [[0, 0, 0], polar(crown * 0.1, h * 0.36, start), lean, [-lean[0], h * 0.78, -lean[2]]],
    "bark",
    trunk,
  )
  for (let j = 0; j < n; j++) {
    const a = start + j * 2.39996
    const t = j / n
    const end = polar(
      (0.47 + 0.23 * rand(j + 1)) * crown * (1 - t * 0.55),
      (0.51 + 0.34 * t + rand(j + 80) * 0.09) * h,
      a,
    )
    const r = Math.max(1.6, (0.36 + 0.18 * rand(j + 16)) * crown)
    const joint = polar(crown * 0.27, (0.48 + 0.23 * t) * h, a)
    b.line("twig-" + j, [t > 0.6 ? [0, h * 0.65, 0] : lean, joint, end], "bark", h >= 14 ? 0.85 : 0)
    b.bulb("petal-" + j, end, [r, Math.max(1.4, r * 0.81), r], "crown", { tone })
    if (h > 9 && j % 2 === 0) {
      const from = offset(end, Math.sin(a) * r * 0.5, 0, Math.cos(a) * r * 0.5)
      b.line("weeping-" + j, [from, offset(from, 0, -h * 0.3, 0)], "ivy", 0, { tone: tone === 1 ? 4 : tone })
    }
  }
  b.bulb("bud", [-lean[0], h * 0.86, -lean[2]], [crown * 0.55, crown * 0.45, crown * 0.55], "crown", { tone })
}

export function bench(c: Craft, id: string, at: Point, width = 5, rotate = 0) {
  const b = c.group(id, "背靠长椅", at, rotate)
  const w = Math.floor(width / 2)
  b.box("seat", [-w, 0, 0], [w, 0, 0], "pad")
  b.box("back", [-w, 0, -1], [w, 0, -1], "pinewood")
  b.box("rest", [-w, 1, -1], [w, 1, -1], "pad")
  b.tile("arm-l", [-w - 1, 0, 0], "coffee")
  b.tile("arm-r", [w + 1, 0, 0], "coffee")
}

export function lantern(c: Craft, id: string, [x, y, z]: Point, h = 5) {
  c.tile(id + "-shoe", [x, y, z], "honey")
  c.box(id + "-stand", [x, y + 1, z], [x, y + h - 3, z], "fence")
  c.box(id + "-frost", [x, y + h - 2, z], [x, y + h - 1, z], "lamp")
  c.tile(id + "-cap", [x, y + h, z], "turquoise")
}

export function pendant(c: Craft, id: string, [x, y, z]: Point, h = 4) {
  c.box(id + "-chain", [x, y, z], [x, y - h + 2, z], "fence")
  c.tile(id + "-cap", [x, y - h + 1, z], "honey")
  c.tile(id + "-bulb", [x, y - h, z], "milk")
}

export function station(c: Craft, id: string, at: Point, rotate = 0) {
  const g = c.group(id, "植物感测工作台", at, rotate)
  g.box("table", [-3, 0, 0], [3, 0, 1], "desk")
  g.box("top", [-3, 1, 0], [3, 1, 1], "mist")
  g.box("panel", [-2, 2, 0], [0, 3, 0], "cobalt")
  g.box("data", [-2, 2, 0], [-1, 2, 0], "indicator")
  g.tile("chassis", [3, 2, 0], "iron")
  g.box("vial", [3, 3, 0], [3, 4, 0], "sun")
  g.tile("tray", [2, 2, 1], "turquoise")
  g.tile("stool", [-1, 0, 3], "linen")
  g.tile("rest", [-1, 1, 4], "pad")
  g.tile("back", [-1, 0, 4], "coffee")
}
