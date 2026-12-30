import type { Fills, Point } from "astra-canvas"
import { Frame, radial, shift, steps, tau } from "./shape.ts"

export const trim: Fills = {
  shelf: {
    name: "窗下的半卷草稿",
    preview: "ochre",
    apply({ local, random, params: { radius, spring } }) {
      const [x, y] = local.map(Math.floor),
        d = Math.hypot(x, Math.max(0, y - spring))
      if (radius && d > radius + 0.45) return
      if (y % 4 === 0 || x % 6 === 0 || (radius && d > radius - 0.55)) return "walnut"
      if (y % 4 === 3) return random() > 0.6 ? "lamp" : "ochre"
      const u = random(5)
      return u < 0.28
        ? "pages"
        : u < 0.45
          ? "foil"
          : u < 0.59
            ? "leather"
            : u < 0.74
              ? "silk"
              : u < 0.86
                ? "beam"
                : "sea"
    },
  },
  vines: {
    name: "滴绿",
    preview: "fern",
    apply({ random, uvw: [, v] }) {
      const q = random() + 0.38 * v
      return q < 0.44 ? "leaf" : q < 1.02 ? "fern" : "newLeaf"
    },
  },
  blossom: {
    name: "枝梢花束",
    preview: "blush",
    apply({ random, uvw: [, v], params: { tone } }) {
      const c = random()
      if (v < 0.3 || (v < 0.71 && c < 0.26)) return c < 0.29 ? "leaf" : "fern"
      if (tone === 1) return c < 0.61 ? "violet" : "lilac"
      if (tone === 2) return c < 0.6 ? "newLeaf" : "fern"
      return c < 0.62 ? "blush" : "dawn"
    },
  },
  gardenBed: {
    name: "灯下鲜花",
    preview: "newLeaf",
    apply({ local: [, y], random, params: { tone } }) {
      if (y < 1) return random() < 0.5 ? "moss" : "grass"
      if (random() < 0.18) return
      if (random(5) < 0.4) return random(9) < 0.64 ? "fern" : "leaf"
      return random(7) < 0.27 ? "daisy" : tone === 2 ? "sun" : tone === 1 ? "aster" : "tulip"
    },
  },
  pavement: {
    name: "镶边石庭",
    preview: "ivory",
    apply({ local: [x, , z], random }) {
      const a = Math.abs(Math.floor(x)),
        b = Math.abs(Math.floor(z))
      const border = (a + b) % 18 === 9 || Math.abs(a - b) % 18 === 9
      if (border) return (a - b) % 9 === 0 || ((a + b) % 9 === 0 && Math.max(a, b) % 9 === 0) ? "rim" : "tile"
      return random() < 0.42 ? "white" : "ivory"
    },
  },
}

// 开敞式阅览室。z=0 是门槛，书架后退 depth 格。保留过道和可以走到的阅览桌。
export function reading(g: Frame, r: number, h: number, depth: number) {
  g.box("books", "shelf", [-r, 0, -depth], [r, h + r, -depth], { radius: r, spring: h })
  for (const s of [-1, 1]) {
    const side = s === 1 ? "r" : "l"
    g.box("cheek-" + side, "beam", [r * s, 0, -depth], [r * s, h, -1])
    g.box("post-" + side, "ivory", [r * s, 0, -1], [(r + 2) * s, h, 0])
    g.box("gold-" + side, "gold", [r * s, 0, 1], [r * s, h, 1])
    g.box("foot-" + side, "brass", [r * s, 0, 1], [(r + 2) * s, 0, 1])
    g.box("spring-" + side, "rim", [r * s, h - 1, 1], [(r + 2) * s, h, 1])
    if (h >= 5) {
      const x = s * (r - 2)
      g.box("chain-" + side, "cane", [x, h, -1], [x, h + Math.round(Math.sqrt((r + 0.5) ** 2 - x * x)), -1])
      g.box("light-" + side, "lamp", [x, h - 1, -1])
    }
  }
  const arch = (radius: number, z: number) =>
    steps(2 * r + 4, (t) => [radius * Math.cos(Math.PI * t), h + radius * Math.sin(Math.PI * t), z])
  for (const z of [0, -depth]) {
    g.line("arch" + z, "ivory", arch(r + 1, z), 1.62)
    g.line("arch-trim" + z, "gold", arch(r, z + 1))
  }
  g.skin("roof", "shell", 2 * r, 1, (t, v) => [
    (r + 0.5) * Math.cos(Math.PI * t),
    h + (r + 0.5) * Math.sin(Math.PI * t),
    -depth * v,
  ])
  for (let z = -depth + 3; z < 0; z += 3) g.line("rib" + z, "ochre", arch(r + 0.5, z))
  g.box("key", "rim", [-1, h + r, 1], [1, h + r + 2, 1])
  g.box("dash", "lamp", [0, h + r, 2], [0, h + r + 1, 2])
  if (depth >= 5) desk(g.group("desk", "摊开的书", [0, 0, -2]), Math.min(4, r - 3))
}

export function desk(g: Frame, width = 2) {
  g.box("table", "maple", [-width, 1, 0], [width, 1, 0])
  for (const s of [-1, 1]) {
    g.box("leg" + s, "beam", [s * width, 0, 0])
    g.box("seat" + s, "stool", [s, 0, 2])
    g.box("back" + s, "beam", [s, 0, 3], [s, 1, 3])
  }
  g.box("page", "silk", [0, 2, 0])
  g.box("spine", "leather", [1, 2, 0])
  g.box("light", "honey", [-width, 2, 0])
}

export function lamp(g: Frame, p: Point, height = 5) {
  g.disc("foot", "rim", p, 1.36, 2, 0.58)
  g.line("shaft", "cane", [shift(p, 0, 1), shift(p, 0, height - 2)])
  g.box("cup", "brass", shift(p, 0, height - 1))
  g.box("light", "lamp", shift(p, 0, height))
  g.box("lid", "gold", shift(p, 0, height + 1))
}

export function flowerBed(g: Frame, at: Point, half: number, tone = 0) {
  g.box("rim", "shell", shift(at, -half - 1, 0, -1), shift(at, half + 1, 0, 1))
  g.box("bed", "gardenBed", shift(at, -half), shift(at, half, 1), { tone })
}

// 叶缘互相覆盖形成连续绿檐，离枝的细藤只落到下一层窗楣上方。
export function cascade(
  g: Frame,
  random: (key: string) => number,
  c: Point,
  r: number,
  start: number,
  end: number,
  drop: number,
) {
  const n = Math.max(2, Math.ceil(((end - start) * r) / 2.32))
  for (let i = 0; i < n; i++) {
    const a = start + (end - start) * ((i + 0.5) / n)
    const base = radial(c, r, a)
    const seed = g.prefix + i
    const d = random(seed + "-girth")
    g.bulb("eave-" + i, i % 5 === 0 ? "newLeaf" : "vines", base, [1.6 + d, 1.1 + d * 0.8, 1.68 + d])
    if (i % 4 === 1 || d > 0.89) continue
    const tip = radial(c, r + 1.38, a)
    const fall = 2 + Math.round(random(seed + "-ivy") ** 2 * drop)
    g.line("ivy-" + i, "vines", [tip, shift(tip, 0, -fall)], i % 3 === 0 ? 0.93 : 0)
    if (i % 5 === 2)
      g.bulb("flowers-" + i, "blossom", shift(base, 0, 1.35), [2, 1.23, 1.86], {
        tone: Math.round(random(seed + "-color")),
      })
  }
}

export function rose(g: Frame, r: number, y: number) {
  g.arc("band", "rim", [0, y, 0], r)
  for (let i = 0; i < 6; i++) {
    const a = (i * tau) / 6
    g.arc("petal" + i, "gold", radial([0, y, 0], r * 0.5, a), r * 0.5, a - tau * 0.42, a + tau * 0.42)
  }
  g.disc("medal", "lamp", [0, y, 0], 1.48)
}
