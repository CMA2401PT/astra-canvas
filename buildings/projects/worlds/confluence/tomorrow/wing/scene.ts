import { defineBuilding, type Point } from "astra-canvas"
import { paint, ceramic, garden, indigo, library, lights } from "../paints.ts"
import { Frame, eye, gallery, profile, radial, steps, tau } from "../shape.ts"
import { cascade, lamp, reading, trim } from "../reading.ts"
import { stair, treads } from "./stair.ts"
import { plant } from "../tree/scene.ts"

// 一翼从前廊外侧的窄根生出。内缘和外缘错开，阳光能够从金肋之间照进阅览室。
function shell(g: Frame, height: number, reverse: number) {
  const reach = profile([29, 34, 53, 70, 77, 74, 64, 48, 25])
  const bow = profile([34, 34, 30, 26, 20, 14, 8, 3, -1])
  const spread = profile([14, 22, 29, 40, 48, 43, 32, 19, 0.3])
  const flare = profile([4, 8, 12, 15, 12, 10, 7, 5, 0.12])
  const at = (u: number, t: number, lift = 0): Point => {
    const sweep = Math.sin(u * Math.PI * 0.88)
    const x = reach(t) + flare(t) * sweep + Math.sin(t * Math.PI) * reverse * 1.3
    const y = t * height + (2.6 + 11 * t) * Math.sin(t * Math.PI) * u
    const z = bow(t) - spread(t) * u
    const normal =
      (reach(Math.min(t + 0.03, 1)) - reach(Math.max(0, t - 0.03))) / height / (t > 0.03 && t < 0.97 ? 0.06 : 0.03)
    const d = lift / Math.hypot(normal, 1)
    return [x + d, y - normal * d, z]
  }
  const edge = g.group("blade", "羽片与金嵌线")
  for (let j = 0; j < 4; j++) {
    const panel = (s: number, t: number) => at((j + s) / 4, t, 1.32 * Math.sin(s * Math.PI))
    edge.skin("blade-" + j, j % 2 ? "frost" : "white", 5, 32, panel)
    for (const v of [0.22, 0.48, 0.74]) {
      edge.line(
        "grain-" + j + "-" + Math.round(v * 10),
        v === 0.48 ? "ivory" : "white",
        steps(28, (t) => panel(v, t)),
        0.94,
      )
    }
    const a = (t: number, lift: number) => at(j / 4, t, lift)
    edge.line(
      "copper-" + j,
      "brass",
      steps(32, (t) => a(t, -0.8)),
      1.24,
    )
    edge.line(
      "vein-" + j,
      "gold",
      steps(32, (t) => a(t, 0.6)),
      0.96,
    )
  }
  for (const k of [0, 1]) {
    edge.line(
      "arch-" + k,
      "ivory",
      steps(34, (t) => at(k, t, -0.5)),
      2.45,
    )
    edge.line(
      "arch-rim-" + k,
      "gold",
      steps(34, (t) => at(k, t, -3)),
      1.16,
    )
    edge.line(
      "brass-" + k,
      "brass",
      steps(34, (t) => at(k, t, -3.76)),
      0.87,
    )
  }
  edge.line(
    "lip",
    "shell",
    steps(32, (t) => at(0, t, -1)),
    1.38,
  )
  edge.line(
    "lip-light",
    "white",
    steps(32, (t) => {
      const [x, y, z] = at(0, t, -1)
      return [x, y, z + 1.08]
    }),
    1.33,
  )

  // 自下而上的分叉花格在两个楼层之间留出窗洞。
  const ribs = g.group("tracery", "托檐的金枝")
  for (const [i, [x, y, z, end]] of [
    [42, 0, 23, 0.36],
    [53, 24, 14, 0.49],
    [55, 46, 8, 0.64],
    [52, 66, 3, 0.78],
    [51, 85, -5, 0.91],
    [37, 101, -11, 0.98],
  ].entries()) {
    const start = [x, y, z] as Point
    for (let j = 0; j < 3; j++) {
      const [a, b, c] = at(0.08 * j, end - j * 0.038, -2)
      ribs.line(
        "fork-" + i + "-" + j,
        "gold",
        steps(9, (t) => [
          x + (a - x) * t ** (1.78 + j * 0.32),
          y + (b - y) * (1 - (1 - t) ** 1.42),
          z + (c - z) * t,
        ]),
        j === 1 ? 1.18 : 0.83,
      )
    }
    ribs.disc("ferrule-" + i, "rim", start, 1.43, 3, 1.06)
  }
  // 翼梢由几根间断的金肋向内回卷。
  for (let k = 0; k < 3; k++) {
    const path = steps(14, (t) => [
      18 + 5 * k + 10 * Math.sin(t * Math.PI * 0.95) + t * 1.2,
      71 + t * (27 + 5 * k),
      -25 - 3 * k + 9 * t,
    ])
    g.line("winglet-" + k, k === 0 ? "gold" : "ivory", path, k === 0 ? 1 : 1.76)
  }
  g.bulb("point", "honey", at(0, 1), [1.68, 1.37, 1.61])
}

const terraces = [
  // 轴线 X，楼面 Y，轴线 Z，半径，层高
  [36, 0, 4, 24, 24],
  [37, 24, 0, 23, 22],
  [40, 46, -4, 21, 20],
  [41, 66, -9, 18, 19],
  [43, 85, -14, 14, 16],
  [44, 101, -19, 11, 8],
] as const

export default defineBuilding({
  name: "候鸟书城 · 展翼书库",
  namespace: "rookery-wing",
  params: { height: 133, west: 0 },
  normalize: (p) => ({ height: Math.round(Math.max(128, Math.min(145, p.height))), west: +(p.west > 0) }),
  seed: 7801,
  environment: "coast",
  palette: { ...paint(ceramic, indigo, library, lights, garden, "clear glass"), ...treads },
  fills: {
    ...trim,
    prism: {
      name: "靛瓦与窄窗",
      preview: "night",
      apply({ uvw: [u, , v], local: [, y], random }) {
        const edge = Math.min(u, 1 - u, v, 1 - v)
        if (edge > 0.22) return
        if (Math.min(u, 1 - u) < 0.18 && Math.min(v, 1 - v) < 0.18) return y % 23 < 2 ? "brass" : "iris"
        if (y % 17 < 2) return "seam"
        if (random() < 0.04) return "honey"
        return u + v > 0.8 ? "night" : "dusk"
      },
    },
  },
  cameras: gallery(
    eye("arch", "白瓷翼", [-35, 54, 205], [39, 55, 0], 49),
    eye("garden", "高层露台", [2, 74, 73], [40, 70, 1], 60),
    eye("shelf", "书窗", [19, 5, 37], [25, 5, 17], 59),
  ),
  build({ params: { height, west }, random, seedFor }) {
    const hall = new Frame()
    const spires = hall.group("pipes", "靛青色的藏书柱")
    for (let i = 0; i < 9; i++) {
      const x = 17 + i * 5,
        z = -20 - Math.round(5 * Math.sin(i * 0.7 + west))
      const h = Math.round(63 + 42 * Math.sin(((i + 0.2) / 9) * Math.PI) + random("spire-" + i) * 12)
      const w = 3 + (i % 2 === 0 ? 1 : 0)
      spires.box("reed-" + i, "prism", [x - w, -23, z - 6], [x + w, h, z + 5])
      spires.box("lid-" + i, "night", [x - w, h, z - 6], [x + w, h, z + 5])
      spires.box("vein-" + i, "rim", [x - w, 0, z + 6], [x - w, h, z + 6])
      spires.box("fen-" + i, "iris", [x + 1, 2, z + 6], [x + 1, h, z + 6])
      spires.box("cap-" + i, "gold", [x - 1, h + 1, z - 4], [x + 1, h + 1, z + 3])
      spires.bulb("shrub-" + i, "vines", [x, h + 2, z], [3.4, 2.52, 3.8])
      spires.box("lamp-" + i, "lamp", [x, h + 2, z + 4])
    }

    for (const [i, [x, y, z, r, h]] of terraces.entries()) {
      const g = hall.group("stage-" + i, "藏书廊 · " + (i + 1), [x, y, z])
      if (!i) {
        // 书库底架抬起，让泉水和步行者能穿过。
        for (let q = 0; q < 10; q++) {
          const p = radial([0, -23, 0], r - 4, (q * tau) / 10)
          g.disc("basalt-" + q, "stone", p, 2.7, 20, 2.1)
          g.disc("bell-" + q, "shell", [p[0], -10, p[2]], 2.1, 7, 6)
        }
      }
      g.disc("skirt", "shade", [0, -5, 0], r - 4, 2, r - 1)
      g.disc("gilt", "rim", [0, -3, 0], r + 0.1)
      g.disc("platform", "ivory", [0, -2, 0], r + 0.72, 2)
      g.disc("inlay", "pavement", [0, -1, 0], r - 1)
      if (i !== 5) {
        const next = terraces[i + 1]
        for (let j = 0; j < 8; j++) {
          const a = ((j + 0.5) * tau) / 8,
            dx = Math.sin(a) * (next[3] - 3),
            dz = Math.cos(a) * (next[3] - 3)
          if (dz > 0 && dx < 0) continue
          const bx = dx + next[0] - x,
            bz = dz + next[2] - z
          g.disc("base-" + j, "rim", [bx, 0, bz], 1.56, 2)
          g.disc("post-" + j, "shell", [bx, 1, bz], 1.42, h - 4, 1.05)
          g.disc("cap-" + j, "brass", [bx, h - 8, bz], 1.64, 1)
          g.disc("fan-" + j, "ivory", [bx, h - 7, bz], 1.42, 4, 5)
        }
      }
      if (i < 4) {
        const size = i === 0 ? 7 : i === 1 ? 8 : 6
        reading(g.group("room", "有拱门的阅览室", [i === 0 ? -11 : -6, 0, r - 8]), size, i < 2 ? 8 : 5, 7)
        lamp(g.group("light", "阅览灯"), [8, 0, r - 6], 5)
      }
      const start = i === 0 ? 0.05 : -1.88
      cascade(g.group("ivy", "流苏花台"), random, [0, 0, 0], r + 0.36, start, 1.75, 13)
      if (i) cascade(g.group("curl", "凉荫"), random, [0, 0, 0], r - 1.43, -1.65, 1.55, 4)
      const places =
        i === 5
          ? [
              [-2, 1],
              [3, -2],
            ]
          : [
              [-r + 3, 3],
              [4, r - 5],
              [r - 6, 4],
            ]
      if (i === 0) places.shift()
      for (const [j, [tx, tz]] of places.entries()) {
        const id = "plum-" + i + "-" + j
        const high = i === 5 ? 9 : 10 + Math.round(random(id) * 4)
        const color = (j + i + west) % 4
        g.add(plant(id, seedFor(id), [tx, 0, tz], high, high + 1, color < 2 ? 1 : color === 2 ? 2 : 0))
      }
    }
    shell(hall, height, west)
    hall.box("side-door", "air", [30, 0, 15], [36, 4, 17])
    hall.box("side-header", "rim", [32, 5, 15], [32, 5, 17])
    stair(
      hall.group("stair", "层间光井", [43, 0, -13]),
      terraces.map((t) => t[1]),
      west === 1,
    )
    return hall.parts
  },
})
