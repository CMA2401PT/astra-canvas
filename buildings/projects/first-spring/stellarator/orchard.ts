import type { BuildContext, Fills, Point } from "astra-canvas"
import { Assembly, PI, TAU, sin, cos, arc, polar, plus, samples } from "./shapes.ts"
import { inner, outer } from "./floor.ts"
import { masts } from "./spires.ts"

type Species = "sakura" | "crimson" | "peachBloom" | "willow" | "lemon" | "limeTree" | "wisteria"
type Random = BuildContext["random"]

const shades: Record<Species, string[]> = {
  sakura: ["berry", "coral", "rose", "blush", "peach"],
  crimson: ["berry", "berry", "coral", "rose", "blush"],
  peachBloom: ["coral", "rose", "blush", "blush", "peach"],
  willow: ["laurel", "ivy", "green", "lime", "sage"],
  lemon: ["laurel", "green", "apricot", "daffodil", "peach"],
  limeTree: ["pine", "laurel", "ivy", "green", "lime"],
  wisteria: ["berry", "violet", "violet", "blush", "peach"],
}

export const vegetation: Fills = Object.fromEntries(
  (Object.keys(shades) as Species[]).map((species) => {
    const tones = shades[species]
    return [
      species,
      {
        name: {
          sakura: "春樱",
          crimson: "绯寒樱",
          peachBloom: "白桃",
          willow: "柳瀑",
          lemon: "金雀花",
          limeTree: "新绿",
          wisteria: "紫藤",
        }[species],
        preview: tones[2],
        apply({ uvw: [u, v, w], random, params: { shade = 0 }, local: [x, y, z] }) {
          const curve =
            0.2 * cos(x * 0.71 - z * 0.42) + 0.11 * sin(z * 1.2 + y * 0.72) + 0.13 * sin(1.1 * x + w + u)
          const level = 0.56 * v + 0.47 * random() + 0.57 * curve + shade
          if (level < 0.24 && random(4) < 0.15) return "laurel"
          return tones[level < 0.14 ? 0 : level < 0.36 ? 1 : level < 0.65 ? 2 : level < 0.87 ? 3 : 4]
        },
      } satisfies Fills[string],
    ]
  }),
)

function cherry(parent: Assembly, random: Random, name: string, base: Point, h: number, kind: Species, spread = 1) {
  const g = parent.group(name, kind === "willow" ? "垂柳" : "花树", { translate: base })
  const r = (key: string) => random(name + "-" + key)
  const willow = kind === "willow",
    leafy = willow || kind === "limeTree"
  const span = h * spread,
    stalk = Math.max(0.95, h * 0.085)
  const limbs = h > 18 ? 7 : h > 10 ? 6 : 4
  const turn = r("turn") * TAU
  const at = (v: number) => polar(turn + 0.65 * sin(PI * v), Math.sin(v * PI) * 0.109 * span, h * v)
  const wood = leafy ? "bark" : "wood"
  g.line("root", wood, [at(0.025), at(0.26), at(0.54)], stalk)
  g.line("trunk", wood, [at(0.46), at(0.66), at(0.89)], Math.max(0.97, stalk * 0.67))
  if (h > 12)
    for (let k = 0; k < 4; k++) {
      const a = turn + arc(k, 4)
      g.line("foot" + k, "bark", [at(0.25), polar(a, h * 0.11, 1), polar(a, span * 0.2, 0.48)], 0.97)
    }
  for (let k = 0; k <= limbs; k++) {
    const id = "limb" + k,
      high = k === limbs
    const theta = turn + arc(k, limbs) + 0.52 * (r(id + "turn") - 0.5)
    const extent = high ? 0.05 : 0.25 + 0.19 * r(id + "extent")
    const rise = high ? 0.92 : 0.51 + 0.31 * r(id + "height")
    const away = span * extent
    const start = at(high ? 0.7 : 0.19 + 0.23 * r(id + "height"))
    const stop = polar(theta, away, h * rise)
    const elbow = plus(start, stop)
    const mid: Point = [elbow[0] * 0.54, stop[1] * 0.77, elbow[2] * 0.54]
    g.line(id, wood, [start, mid, stop], Math.max(0.93, stalk * 0.71))
    const rad = span * (0.19 + 0.094 * r(id + "canopy"))
    const crownHeight = h * (willow ? 0.18 : 0.13) + 0.75
    const light = (high ? 0.13 : -0.03) + 0.16 * (r(id + "tone") - 0.5)
    g.oval(id + "-canopy", kind, stop, [rad, crownHeight, rad * 0.9]).params = { shade: light }
    if (high) continue
    const elbow2 = plus(stop, polar(theta + 0.96, rad * 0.71, -0.6))
    g.line(id + "-twig", wood, [mid, elbow2])
    g.oval(id + "-left", kind, elbow2, [rad * 0.72, crownHeight * 0.72, rad * 0.8]).params = { shade: light - 0.06 }
    g.oval(id + "-top", kind, plus(stop, polar(theta - 0.61, rad * 0.64, 1.5)), [
      rad * 0.79,
      crownHeight * 0.65,
      rad * 0.63,
    ]).params = { shade: light + 0.12 }
    if (leafy || r(id + "twig") > 0.24) {
      const pivot = plus(mid, polar(theta - 0.46, rad * 0.63, -0.4))
      g.oval(id + "-inner", leafy ? kind : "limeTree", pivot, [rad * 0.65, crownHeight * 0.66, rad * 0.62]).params =
        { shade: -0.18 }
    }
    const drapes = willow ? 9 : h > 15 ? 4 : 2
    for (let n = 0; n < drapes; n++) {
      const key = id + "-pendant" + n
      const bearing = theta + (n / (drapes - 1) - 0.5) * 2.8 + 0.25 * (r(key + "aim") - 0.5)
      const spread = rad * (0.73 + 0.21 * r(key + "span"))
      const length = willow
        ? stop[1] * (0.43 + 0.55 * r(key + "drop"))
        : Math.min(stop[1] - 1, h * (0.13 + 0.31 * r(key + "drop")))
      const at = (v: number) =>
        plus(
          stop,
          polar(
            bearing + 0.14 * sin(v * 4),
            spread * (0.64 + 0.44 * sin(v * 2.35)),
            length * -v + 0.54 * sin(v * 3.2),
          ),
        )
      const stalk = willow && n % 3 === 0 ? 1.19 : n % 3 === 0 ? 1.07 : 0
      g.line(key, kind, samples(4, at), stalk).params = { shade: light + 0.12 * (r(key + "hue") - 0.5) }
      if (stalk > 0 && h > 12)
        g.oval(key + "-bud", kind, at(0.64), [1.48, 1.87, 1.42]).params = { shade: light + 0.11 }
    }
  }
}

// 攀缘植物从花槽探出，越过栏杆后按各自的长度回落。叶脉比花稍长。
function trail(
  parent: Assembly,
  random: Random,
  id: string,
  top: Point,
  angle: number,
  w: number,
  h: number,
  kind: Species,
) {
  const g = parent.group(id, "悬垂花藤", { translate: top, rotate: (angle * 360) / TAU })
  const r = (key: string) => random(id + "-" + key)
  const body = kind === "willow" ? "limeTree" : "willow"
  g.oval("ivy", "limeTree", [0, 0.2, -0.54], [w, 1.65, 2.8])
  g.oval("hedge", kind, [w * 0.12, 0.82, 0.65], [w * 0.92, 1.71, 2.13]).params = { shade: 0.02 }
  const count = Math.round(w * 1.64)
  for (let j = 0; j < count; j++) {
    const key = "drape" + j,
      side = (2 * j) / (count - 1) - 1
    const length = h * (0.46 + 0.59 * r(key + "height")) * (1 - 0.39 * side * side)
    const dye = r(key + "dye") > 0.22 ? kind : body
    const x = side * w * 0.93
    const out = 1.26 + 1.26 * r(key + "out")
    const at = (v: number): Point => [x + 0.64 * sin(v * 4 + x), 0.62 - length * v, 1.43 + out * sin(v * 2.41)]
    const pad = r(key + "pad") > 0.44 ? 1.03 : 0
    g.line(key, dye, samples(4, at), pad).params = { shade: 0.18 * r(key + "light") - 0.19 }
    if (j % 3 === 1) g.oval(key + "-rose", kind, at(0.58), [1.71, 2.21, 1.43]).params = { shade: 0.07 }
  }
}

const nearMast = (a: number) => masts.some(({ bearing }) => cos(a - (bearing * TAU) / 360) > 0.984)
const nearPipe = (a: number) => Math.abs(cos(a)) < 0.103

export function gardens(random: Random) {
  const garden = new Assembly("orchard", "樱花发电厂")
  const roof = garden.group("roof", "磁环下的樱林")
  const courtyards = garden.group("courtyard", "柳岸")
  const meadows = garden.group("meadow", "厂外花丘")
  const walls = garden.group("vine", "紫藤与悬花")
  const dye: Species[] = [
    "sakura",
    "peachBloom",
    "crimson",
    "sakura",
    "limeTree",
    "sakura",
    "lemon",
    "crimson",
    "peachBloom",
  ]
  const pick = (name: string) => dye[Math.floor(random(name + "-hue") * dye.length)]

  for (let i = 0; i < 40; i++) {
    const id = "out" + i
    const a = arc(i + 0.46 + 0.36 * (random(id + "-angle") - 0.5), 40)
    if (nearMast(a) || nearPipe(a) || Math.abs(sin(a)) < (cos(a) > 0 ? 0.49 : 0.16)) continue
    const h = 11 + random(id + "-size") * 14
    cherry(roof, random, id, polar(a, outer(a) - 4.4, 20), h, pick(id))
  }
  for (let i = 0; i < 24; i++) {
    const id = "in" + i
    const a = arc(i + 0.37 + 0.24 * (random(id + "-angle") - 0.5), 24)
    if (
      nearPipe(a) ||
      Math.abs(sin(a)) < (cos(a) > 0 ? 0.38 : 0.16) ||
      cos(a - 2.58) > 0.978 ||
      cos(a - 4.27) > 0.978
    )
      continue
    const h = 10 + random(id + "-size") * 12.4
    cherry(roof, random, id, polar(a, inner(a) + 3.2, 20), h, pick(id), 0.87)
  }
  for (const [name, x, y, z, h, kind, spread] of [
    ["west", -46, 30, 117, 18, "sakura", 1],
    ["east", 53, 20, 116, 16, "crimson", 1.1],
    ["white", 63, 20, 107, 11, "peachBloom", 0.92],
    ["apricot", -40, 20, 130, 8, "lemon", 0.95],
    ["main", 0.5, 20, 122, 14, "sakura", 1],
    ["right", 32, 20, 118, 13, "sakura", 0.89],
    ["back", 18, 20, -119, 17, "peachBloom", 1],
    ["weeping", -47, 6, -9, 22, "willow", 1.13],
    ["bank", 41, 6, 27, 19, "willow", 1],
    ["red", -41, 6, 28, 11, "crimson", 1.17],
    ["gold", 44, 6, -19, 13, "lemon", 1.06],
    ["north", -18, 6, -45, 17, "willow", 1.1],
    ["plum", 38, 6, -29, 16, "peachBloom", 1],
    ["guest", 31, 6, 136, 10, "limeTree", 0.85],
    ["river", 1, 6, 143, 9, "peachBloom", 0.88],
  ] as [string, number, number, number, number, Species, number][]) {
    cherry(courtyards, random, name, [x, y, z], h, kind, spread)
  }
  for (let i = 0; i < 30; i++) {
    const id = "side" + i
    const a = arc(i + 0.37 + 0.46 * (random(id + "-a") - 0.5), 30)
    if (nearPipe(a) || Math.abs(sin(a)) < (cos(a) > 0 ? 0.52 : 0.19)) continue
    const h = 6 + random(id + "-h") * 4
    cherry(meadows, random, id, polar(a, 145, 6), h, pick(id), 0.8)
  }
  for (let i = 0; i < 59; i++) {
    const id = "beard" + i
    const a = arc(i + 0.41 + 0.42 * (random(id + "-rot") - 0.5), 59)
    if (nearMast(a) || nearPipe(a) || Math.abs(sin(a)) < (cos(a) > 0 ? 0.52 : 0.16) || random(id + "-leave") < 0.22)
      continue
    trail(
      walls,
      random,
      id,
      polar(a, outer(a) - 0.5, 20),
      a,
      3 + random(id + "-w") * 5,
      5 + random(id + "-drop") * 8,
      pick(id),
    )
  }
  for (let i = 0; i < 38; i++) {
    const id = "lace" + i
    const a = arc(i + 0.4 + 0.42 * (random(id + "-rot") - 0.5), 38)
    if (nearPipe(a) || Math.abs(sin(a)) < (cos(a) > 0 ? 0.36 : 0.2) || random(id + "-leave") < 0.34) continue
    trail(
      walls,
      random,
      id,
      polar(a, inner(a) + 0.5, 20),
      a + PI,
      3 + random(id + "-w") * 4,
      4 + random(id + "-drop") * 6,
      pick(id),
    )
  }
  for (const [i, [x, y, z, r]] of [
    [-46, 30, 117, 13],
    [-46, 20, 120, 18],
    [55, 20, 113, 19],
  ].entries()) {
    for (let n = 0; n < 8; n++) {
      const id = "sun" + i + "-" + n
      const a = arc(n + 0.5, 8)
      if (cos(a) < -0.32 || (i === 1 && cos(a) > 0.85)) continue
      const p = plus([x, y, z], polar(a, r, 0))
      if (Math.hypot(p[0], p[2]) > 147) continue
      trail(
        walls,
        random,
        id,
        p,
        a,
        4 + random(id + "-w") * 4,
        5 + random(id + "-h") * 6,
        n % 2 === 0 ? "sakura" : "crimson",
      )
    }
  }
  for (const [j, { bearing, radius, wings, deck }] of masts.entries()) {
    const a = (bearing * TAU) / 360
    for (let n = 0; n < 5; n++) {
      const id = "mast" + j + "-" + n,
        theta = a + arc(n, 5)
      trail(
        walls,
        random,
        id,
        plus(polar(a, radius, 20), polar(theta, wings === 1 ? 16 : 18, 0)),
        theta,
        4.4,
        6 + random(id + "-v") * 6,
        n % 2 === 0 ? "sakura" : "wisteria",
      )
    }
    if (j === 1 || j === 4)
      for (const k of [-1, 1]) {
        trail(
          walls,
          random,
          "deck" + j + "-" + k,
          polar(a, radius + 11, deck + 1, k * 4),
          a,
          3.1,
          7.4,
          k === 1 ? "sakura" : "willow",
        )
      }
  }
  for (const [j, [x, y, z, a]] of [
    [-30, 21, 136, -0.2],
    [-6, 21, 136, 0.2],
    [8, 21, 124, 0],
    [28, 21, 121, 0],
    [7, 15, 130, 0],
    [29, 15, 130, 0],
  ].entries())
    trail(walls, random, "gate" + j, [x, y, z], a, 3.4, 6.5, j % 2 === 0 ? "crimson" : "sakura")
  return garden.node
}
