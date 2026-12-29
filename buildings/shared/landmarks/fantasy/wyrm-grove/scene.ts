import { defineBuilding, type Point, type Node, type Sample } from "astra-canvas"
import head from "../../../parts/special/wyrm-mouth/scene.ts"
import { path, clamp, carving, horn, scales, taper } from "../../../parts/special/wyrm-mouth/carving.ts"

// ForestDragon128 的弓背托起树冠，尾部回到爪前。颈线上部挑出树枝和小灯，爪间留一口浅盘。
const defaults = { radius: 10, height: 72, season: 0, branches: 6 }
export function grovePlan(options: Partial<typeof defaults> = {}) {
  const p = { ...defaults, ...options }
  const r = clamp(p.radius, 7, 14),
    h = clamp(p.height, 5 * r, 10 * r),
    season = clamp(p.season, 0, 2)
  const step = r * 0.37,
    branches = clamp(p.branches, 3, 10)
  const spine: Point[] = [
    [0, h, 0],
    [0, h, -1.6 * r],
    [-0.57 * r, 0.84 * h, -2.65 * r],
    [-0.92 * r, 0.63 * h, -1.43 * r],
    [-0.53 * r, 0.41 * h, 0.37 * r],
    [0, 1.32 * r, 0.1 * r],
    [0.9 * r, r, -1.36 * r],
    [2.22 * r, 2.2 * r, -2.69 * r],
    [3 * r, 2.36 * r, -2.32 * r],
    [3.5 * r, 1.05 * r, -r],
    [3.34 * r, 0.63 * r, 0.8 * r],
    [2.29 * r, 0.53 * r, 2.1 * r],
    [0.69 * r, 0.43 * r, 2.85 * r],
    [-1.17 * r, 0.38 * r, 2.92 * r],
    [-2.55 * r, 0.42 * r, 2.13 * r],
    [-2.8 * r, 0.97 * r, 1.16 * r],
  ]
  const line = path(
    spine.map(([x, y, z]) => [x + 0.5, y + 0.5, z + 0.5]),
    step,
  )
  return { line, r, h, season, branches, step }
}

function crown({ local, params: p, random }: Sample) {
  const [x, y, z] = local.map(Math.floor)
  const a = Math.atan2(x, z),
    u = Math.hypot(x, z)
  const d = u / (p.w * (0.935 + 0.093 * Math.sin(5 * a + p.i)))
  if (d > 1) return
  const top = Math.ceil(p.h * (1 - d * d))
  if (y > top || y < Math.floor(-p.h * 0.45 * (1 - d * d))) return
  if (y === top) {
    if (p.season === 2) return "snow"
    if (random(1) < 0.19) return p.season === 1 ? "plum" : "green"
    return p.season === 1 ? "blush" : "leaf"
  }
  return random(2) < 0.14 ? "leaf" : p.season === 1 ? "plum" : "shade"
}
function base({ local, params: p, random }: Sample) {
  const [X, y, Z] = local.map(Math.floor)
  const x = X / p.r,
    z = Z / p.r
  const d = Math.hypot((x - 0.36) / 3.86, z / 3.19)
  if (d > 1) return
  if (!y) return "slate"
  const pool = Math.hypot(x, z - 1.71)
  if (pool <= 1) return pool <= 0.84 ? (y === 1 ? "pond" : undefined) : y === 1 ? "amber" : "gold"
  if (d > 0.97) return "stone"
  if (y === 1) return random(1) < 0.4 ? "green" : "leaf"
  if (d > 0.8 && random(2) < 0.29) return p.season === 1 ? "plum" : "shade"
}
export default defineBuilding({
  name: "苔庭 · 托松木龙",
  namespace: "shared-wyrm-grove",
  environment: "ink",
  params: defaults,
  seed: 5,
  palette: {
    ...carving,
    shade: {
      name: "林荫",
      color: "#25462c",
      java: "minecraft:dark_oak_leaves[persistent=true]",
      pattern: "leaf",
    },
    leaf: { name: "苔衣", color: "#536932", java: "minecraft:moss_block" },
    green: {
      name: "春绿",
      color: "#829f3f",
      java: "minecraft:azalea_leaves[persistent=true]",
      pattern: "leaf",
    },
    plum: {
      name: "胭脂",
      color: "#cf7790",
      java: "minecraft:flowering_azalea_leaves[persistent=true]",
      pattern: "leaf",
    },
    blush: {
      name: "樱云",
      color: "#ffb6c4",
      java: "minecraft:cherry_leaves[persistent=true]",
      pattern: "leaf",
    },
    snow: { name: "积雪", color: "#edf4ee", java: "minecraft:snow_block" },
    pond: { name: "池镜", color: "#4ea79e", java: "minecraft:prismarine_bricks" },
  },
  fills: {
    taper,
    scales: { name: "木纹与腹鳞", preview: "bark", apply: scales },
    pine: { name: "松冠", preview: "green", apply: crown },
    rock: { name: "卧石", preview: "stone", apply: base },
  },
  build({ params, place, random }) {
    const { line, h, r, season, branches, step } = grovePlan(params)
    const nodes: Node[] = [
      {
        kind: "box",
        id: "base",
        size: [r * 9 + 1, 3, r * 7 + 1],
        center: [0.5, 1.5, 0.5],
        fill: "rock",
        params: { r, season },
      },
      { kind: "line", id: "spine", points: line, radius: r, fill: "scales", params: { step, r, tone: 2 } },
      place("head", head, {
        params: { radius: r, gape: Math.round(r * 0.67), tone: 2, pearl: 0 },
        transform: { translate: [0, h, 0] },
      }),
    ]
    for (const sign of [-1, 1]) {
      const a = sign * r
      nodes.push(
        horn(
          "limb-" + sign,
          [
            [0, 1.63 * r, 0],
            [a * 1.44, r, -0.34 * r],
            [a * 1.54, r * 0.46, 1.17 * r],
          ],
          r * 0.57,
          2,
          3,
        ),
      )
      for (let n = -1; n < 2; n++) {
        nodes.push(
          horn(
            "paw-" + sign + "-" + n,
            [
              [a * 1.54, r * 0.46, 1.17 * r],
              [a * (1.54 + n * 0.32), r * 0.57, 1.54 * r],
              [a * (1.54 + n * 0.41), 2, 1.88 * r],
            ],
            r * 0.24,
            2,
          ),
        )
      }
    }
    for (let i = 0; i < branches; i++) {
      const t = i % 2 === 0 ? -1 : 1,
        layer = i / branches,
        id = "pine-" + i
      const x = Math.round(t * r * (1.48 + 2 * layer + random(id) * 0.73) - 0.44 * r)
      const z = Math.round(-r * (1.57 + random("z" + i) * 2.5))
      const y = Math.round(h + r * (1.48 - 2.74 * layer + random("y" + i) * 0.52))
      const w = Math.ceil(r * (1.05 + 0.62 * (1 - layer))),
        roof = Math.ceil(w * 0.49)
      nodes.push({
        kind: "line",
        id: id + "-branch",
        points: [
          [0.5, h * 0.86 + 0.5, 0.5 - 2.15 * r],
          [x * 0.52 + 0.5, y - r * 0.5 + 0.5, z + 0.5],
          [x + 0.5, y + 0.5, z + 0.5],
        ],
        radius: Math.max(r * 0.17, 1.28),
        fill: "trunk",
      })
      nodes.push({
        kind: "box",
        id,
        fill: "pine",
        params: { w, h: roof, i, season },
        center: [0.5, 0.5, 0.5],
        size: [w * 2 + 3, roof * 2 + 1, w * 2 + 3],
        transform: { translate: [x, y, z] },
      })
      if (i % 2 === 1) {
        const c = y - 0.88 * w
        nodes.push({
          kind: "line",
          id: id + "-chain",
          points: [
            [x + 0.5, y + 0.5, z + 0.5],
            [x + 0.5, c, z + 0.5],
          ],
          radius: 0.6,
          fill: "amber",
        })
        nodes.push({
          kind: "point",
          id: id + "-light",
          center: [x + 0.5, c, z + 0.5],
          radius: 1.8,
          fill: "sun",
        })
      }
    }
    return nodes
  },
})
