import type { Fills, Palette } from "astra-canvas"
import { Craft, fills, palette, radial } from "./craft.ts"
import { glazing } from "./garden.ts"

type Path = [number, ...[number, number][]]
const walks: Path[] = [
  [4.5, [20, 90], [20, 71], [15, 58], [15, 44]],
  [3.5, [-100, 40], [-12, 40], [0, 44], [15, 53], [30, 49], [45, 49], [45, 43]],
  [3, [30, 31], [30, 51]],
  [3, [15, 65], [25, 70], [37, 69], [45, 63], [45, 50]],
  [2.7, [-14, 64], [15, 64]],
  [2.7, [-32, 44], [-32, 29]],
  [2.45, [-74, 40], [-74, 29]],
  [2.45, [-74, 1], [-72, -11], [-72, -38]],
  [2.45, [-32, 1], [-26, -11], [-15, -9], [-6, -9]],
  [2.45, [-26, -11], [-37, -17], [-55, -16], [-72, -11]],
  [2.7, [45, 56], [61, 60], [77, 55], [84, 45], [84, 32]],
  [2.4, [30, -46], [30, -64], [41, -72], [56, -70], [69, -52], [68, -36], [65, -29]],
  [2.1, [30, -63], [11, -72], [-3, -68], [-21, -55]],
  [2.3, [-74, 40], [-63, 50], [-63, 71], [-54, 79], [-43, 81]],
  [2.4, [-92, 40], [-92, 17], [-86, 15]],
]
const routes = walks.flatMap(([width, ...ps]) =>
  ps.slice(1).map(([ex, ez], i) => {
    const [x, z] = ps[i],
      dx = ex - x,
      dz = ez - z
    return { width, x, z, dx, dz, inverse: 1 / (dx * dx + dz * dz) }
  }),
)

function pathAt(x: number, z: number) {
  let d = 1000
  for (const p of routes) {
    const u = x - p.x,
      v = z - p.z
    const t = Math.max(0, Math.min(1, (u * p.dx + v * p.dz) * p.inverse))
    const a = u - p.dx * t,
      b = v - p.dz * t
    const dist = Math.sqrt(a * a + b * b) - p.width
    if (dist < d) d = dist
  }
  return d
}

function occupied(x: number, z: number) {
  return (
    (x >= 54 && x <= 74 && z >= 38 && z <= 58) ||
    (x >= 34 && x <= 54 && z >= -65 && z <= -55) ||
    (x >= 14 && x <= 26 && z >= -88 && z <= -72) ||
    Math.hypot(x - 30, z - 59) < 9.5 ||
    Math.hypot(x - 30, z + 9) < 43.5 ||
    Math.hypot(x + 26, z + 49) < 24 ||
    Math.hypot(x + 72, z + 53) < 22.5 ||
    Math.hypot(x + 32, z - 64) < 21 ||
    Math.hypot(Math.max(0, Math.abs(x + 53) - 21), z - 15) < 17.4 ||
    (x > 70 && x < 98 && z > -66 && z < 36) ||
    (x <= -50 && z > -36 && z < -7) ||
    (x < -20 && x > -32 && z > -29 && z < -9) ||
    (x > 8 && x < 52 && z > 22 && z < 51)
  )
}

// A low bank and continuous bed hold every water block in the exported map.
function shoreline(x: number, z: number) {
  const inlet = Math.hypot((x + 79) * 0.73, z - 61) - 12.3
  const backwater = Math.hypot((x + 66) * 0.81, z - 65) - 7
  const willow = Math.hypot((x - 65) * 0.59, z - 74) - 10.3
  const cove = Math.hypot((x - 82) * 0.87, z - 66) - 6.7
  const creek = Math.hypot(Math.max(0, Math.abs(x - 42) - 9) * 0.53, z - 59 - 0.57 * (x - 30)) - 2.46
  const pool = Math.hypot((x - 11) * 0.72, z + 58) - 7.5
  const d = Math.min(inlet, backwater, willow, cove, creek, pool)
  return (
    d + 0.75 * Math.cos(x * 0.5 + z * 0.23) + 0.9 * Math.sin(x * 0.19 - z * 0.47) + 0.38 * Math.cos(x * 1.6 + z)
  )
}

export const landscape: Palette = {
  ...palette,
  lake: { name: "暖水池", color: "#28c3bb", opacity: 0.81, pattern: "water" },
  deep: { name: "回水潭", color: "#0e9ba6", opacity: 0.85, pattern: "water" },
  shallows: { name: "芦苇滩", color: "#85ebda", opacity: 0.86, pattern: "water" },
  bank: { name: "卵石", color: "#aeb29a", texture: 0.46 },
  earth: { name: "水岸", color: "#735e44", texture: 0.6 },
  lawn: { name: "苔草", color: "#538c44", pattern: "leaf", texture: 0.38 },
  clover: { name: "苜蓿", color: "#8cb33d", pattern: "leaf", texture: 0.33 },
  tide: { name: "水柱", color: "#32bacc", opacity: 0.78, pattern: "water" },
  foam: { name: "水花", color: "#c4fff2", glow: 0.2 },
  jet: { name: "水帘", color: "#78e6e4", opacity: 0.78, pattern: "water" },
  pitch: { name: "玄色", color: "#172531" },
}

export const campusFills: Fills = {
  ...fills,
  ...glazing,
  field: {
    name: "花田、曲径与暖泉广场",
    preview: "moss",
    apply({ local, random, params }) {
      const [x, y, z] = local.map(Math.floor)
      if (Math.abs(x) + Math.abs(z) > 166) return
      const water = shoreline(x, z)
      if (y === 4) {
        if (water < 2.5) return water < -1 ? "glint" : "bank"
        return
      }
      const path = pathAt(x, z)
      if (path <= 0) {
        if (y !== 5) return
        if (water < 1.3) return (x + z) % 6 === 0 ? "coffee" : "pinewood"
        if (path > -0.9) return "bone"
        if (path > -1.5 && (x + z) % 5 === 0) return "honey"
        return (x + z) % 8 === 0 ? "bone" : "elm"
      }
      if (water < 0) {
        if (y === 5) return water < -6 + random() ? "deep" : water > -1.6 - random() ? "shallows" : "lake"
        return
      }
      if (water < 1.2) {
        if (y === 5) return random() < 0.28 ? "earth" : "bank"
        return random() < 0.26 ? "grove" : undefined
      }
      const phase =
        Math.sin(z / 6 + Math.sin(x * 0.14)) + Math.sin(x * 0.25 - z * 0.21) * 0.46 + Math.cos(0.1 * x - 0.3 * z)
      if (y === 5) {
        const shade =
          Math.sin(0.19 * x + Math.sin(0.15 * z)) + 0.35 * Math.sin(0.34 * z - x * 0.11) + random() * 0.46
        return shade > 0.95 ? "clover" : shade < -0.45 ? "lawn" : "moss"
      }
      if (path < 0.5 || occupied(x, z)) return
      const b = Math.sin(x * 0.14 + Math.sin(z * 0.29)) + Math.cos(0.22 * z)
      if (random() > params.bloom * (0.16 + Math.max(0, phase) * 0.28)) return
      if (random(2) < 0.39) return random(3) < 0.5 ? "fern" : "grove"
      if (random(1) < 0.38) return b < -0.7 ? "clematis" : b < 0.27 ? "sakura" : b < 1.1 ? "rose" : "nasturtium"
      return b < -0.66 ? "bluebell" : b < -0.11 ? "daisy" : b < 0.83 ? "tulip" : "dandelion"
    },
  },
}

export function paths(c: Craft, bloom: number) {
  c.box("grounds", [-100, 4, -89], [99, 6, 89], "field", { bloom })
}

export function bridges(c: Craft) {
  const a = Math.atan2(56, 40)
  const b = radial(c, "tower", "观测台连桥", a, [-26, 0, -49])
  b.box("deck", [-4, 18, 16], [4, 19, 34], "pearl")
  b.box("paving", [-3, 19, 16], [3, 19, 34], "elm")
  for (const d of [-1, 1]) {
    b.box("lip-" + d, [d * 4, 20, 22], [d * 4, 20, 28], "lagoon")
    b.box("handrail-" + d, [d * 4, 21, 22], [d * 4, 21, 28], "honey")
    b.box("soffit-" + d, [d * 4, 17, 22], [d * 4, 17, 28], "champagne")
    b.line(
      "truss-" + d,
      [
        [d * 4, 12, 18],
        [d * 4, 17, 25],
        [d * 4, 14, 30],
      ],
      "bone",
      1.08,
    )
  }
  c.box("lodge", [64, 18, -13], [77, 19, -5], "pearl")
  c.box("lodge-paving", [66, 19, -12], [77, 19, -6], "elm")
  c.box("lodge-access", [64, 5, -12], [77, 5, -6], "tiles")
  for (const z of [-13, -5]) c.box("lodge-rail-" + z, [67, 20, z], [73, 20, z], "fence")
}
