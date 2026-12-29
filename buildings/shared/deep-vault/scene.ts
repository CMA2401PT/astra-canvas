import { defineBuilding, type Node, type Point, type Sample } from "astra-canvas"

const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, Math.round(n)))

// WardenNP68，取 Y=22、29 的口缘 X=28、45。两侧各三根卷须，角从眼窝上方分岔。
const defaults = { width: 17, depth: 25, horns: 3, gate: 0, tone: 0 }
export function vaultPlan(options: Partial<typeof defaults> = {}) {
  const p = { ...defaults, ...options }
  const r = clamp((p.width + 1) / 2, 6, 16),
    d = clamp((p.depth - 1) / 2, 7, 26)
  return {
    r,
    d,
    clear: 2 * r - 3,
    horns: clamp(p.horns, 1, 4),
    gate: +!!p.gate,
    tone: +!!p.tone,
    front: d + r,
  }
}
function skull({ local, params: p, random }: Sample) {
  const [X, y, Z] = local.map(Math.floor)
  const x = Math.abs(X),
    z = Math.abs(Z),
    { r, d } = p
  const u = x / r,
    h = y / r,
    front = Z > 0
  const skin = p.tone ? "sand" : "slate",
    dark = p.tone ? "umber" : "night",
    rim = p.tone ? "bronze" : "teal",
    eye = p.tone ? "fire" : "soul"
  const arch = Math.hypot(x, Math.max(0, y - r * 1.6)) - r
  const hall = Math.max(0, z - d + 1)
  const outer = Math.hypot(u, h * 0.64, hall / r)
  if (!y) {
    if (x > 2.42 * r || z > d + r * 0.83 || outer > 2.51) return
    if (x >= r) return x % 5 === 0 ? rim : dark
    return x === r - 1 ? rim : (x + z) % 6 === 0 ? skin : "floor"
  }
  if (arch < 0) {
    if (p.gate && Z === 0) {
      if (x % 3 === 0 || y === 2 || y === r || Math.round(arch) === -1) return y % 5 === 0 ? eye : "grate"
    }
    if (front && z >= d + 1 && z <= d + 4 && x % 4 < 2) {
      const cut = Math.sqrt(r * r - x * x)
      const point =
        Math.floor(1.6 * r + cut) - Math.round((x < r * 0.5 ? 0.42 : 0.51) * r) + (x % 4 === 1 ? 2 : 0)
      if (y >= point) return "ivory"
      if (x > r * 0.56 && y < 0.36 * r) return "ivory"
    }
    return
  }
  if (y < r * 0.37 && x > r && x < r * 2.32 && z <= d + r * 0.55) return y === 2 ? rim : skin
  // 凹眼眶，鼻梁和门洞前凸的齿龈分别向外多伸一层。
  if (front && z >= d) {
    const orbit = Math.hypot((u - 0.99) * 1.15, h - 3.01 - 0.39 * (u - 0.99))
    if (orbit < 0.51 && Z < d + r * (0.78 - 0.36 * orbit)) {
      if (orbit > 0.35) return skin
      if (orbit > 0.23) return "black"
      return Math.abs(u - 0.99) < 0.069 ? "black" : eye
    }
    if (u + Math.abs(h - 3.48) < 0.34 && z <= d + r * 0.95) return u + Math.abs(h - 3.48) < 0.2 ? eye : rim
    if (u < 0.51 && h > 2.65 && h < 3.67 && z < d + r * (0.98 - u * 0.82)) {
      return h < 2.92 && u > 0.19 ? "black" : u < 0.13 ? rim : skin
    }
    if (arch < 0.56 * r && z <= d + Math.floor(r * 0.72)) {
      if (arch < 1.5) return h > 2.3 ? "ivory" : rim
      if (arch < 0.36 * r) return dark
      return (x + y) % 6 === 0 ? rim : skin
    }
    const brow = h - 3.48 - 0.54 * (u - 0.62)
    if (u > 0.23 && u < 1.85 && Math.abs(brow) < 0.22 && z <= d + r * 0.68) return brow > 0.1 ? rim : dark
  }
  if (z > d && outer > 2.36) return
  if (z > d + r * 0.31 || (outer > 2.28 && Math.hypot(u * 0.76, (h - 1.81) * 0.71) > 1.65)) return
  if (outer > 2.65 || h >= 4.23) return
  if (arch < 1.1) return z % 6 === 0 ? rim : dark
  if (arch < 2.3 && z % 6 === 0) return eye
  if (x + z === d && y > r * 3) return rim
  return random(2) < 0.15 ? skin : random(4) < 0.14 ? rim : dark
}
function antler({ part, params: p, distance, along }: Sample) {
  const t = along / p.length
  if (distance > Math.max(1.18, p.start * (1 - t * 0.82))) return
  if (t > 0.85) return p.tone ? "bronze" : "ivory"
  if (t > 0.68 && t < 0.755) return p.tone ? "fire" : "soul"
  if (Math.round(along / 2) % 4 === 0) return p.tone ? "umber" : "night"
  return p.tone ? "sand" : "slate"
}
export default defineBuilding({
  name: "渊牙 · 守门兽窟",
  namespace: "shared-deep-vault",
  params: defaults,
  environment: "ink",
  palette: {
    night: { name: "夜石", color: "#171827", java: "minecraft:polished_blackstone_bricks" },
    black: { name: "墨", color: "#110e1c", java: "minecraft:black_concrete" },
    slate: { name: "乌岩", color: "#46414a", java: "minecraft:polished_deepslate" },
    teal: { name: "幽匿", color: "#13454d", java: "minecraft:sculk" },
    soul: { name: "魂灯", color: "#98fffa", glow: 0.8, java: "minecraft:sea_lantern" },
    fire: { name: "焰瞳", color: "#ffbf48", glow: 0.8, java: "minecraft:shroomlight" },
    ivory: { name: "獠牙", color: "#e6dec3", java: "minecraft:bone_block" },
    sand: { name: "化石", color: "#c8b393", java: "minecraft:cut_sandstone" },
    umber: { name: "棕岩", color: "#8b6755", java: "minecraft:brown_terracotta" },
    bronze: { name: "铜饰", color: "#c27148", java: "minecraft:waxed_cut_copper" },
    floor: { name: "石阶", color: "#74747b", java: "minecraft:stone_bricks" },
    grate: { name: "铁网", color: "#757983", shape: "fence", java: "minecraft:iron_bars" },
    vine: { name: "垂苔", color: "#557437", pattern: "leaf", java: "minecraft:oak_leaves[persistent=true]" },
  },
  fills: {
    skull: { name: "眼窝、齿列与脊拱", preview: "slate", apply: skull },
    antler: { name: "卷须与角", preview: "teal", apply: antler },
  },
  build({ params }) {
    const p = vaultPlan(params),
      { r, d, horns, tone } = p
    const nodes: Node[] = [
      {
        kind: "box",
        id: "skull",
        size: [6 * r + 1, 5 * r, 2 * (d + r) + 1],
        center: [0.5, r * 2.5, 0.5],
        params: p,
        fill: "skull",
      },
    ]
    for (const side of [-1, 1]) {
      const x = side * r
      const path = (id: string, radius: number, q: Point[]) => {
        const a = q.map(([u, v, z]) => [x * u + 0.5, v * r + 0.5, z + 0.5] as Point)
        let length = 0
        for (let i = 1; i < a.length; i++)
          length += Math.hypot(a[i][0] - a[i - 1][0], a[i][1] - a[i - 1][1], a[i][2] - a[i - 1][2])
        nodes.push({
          kind: "line",
          id: id + side,
          points: a,
          fill: "antler",
          params: { length, tone, start: radius },
          radius,
        })
      }
      path("horn", r * 0.7, [
        [1.09, 3.27, d * 0.48],
        [1.98, 4.08, d * 0.67],
        [2.67, 5.04, d * 0.38],
        [2.73, 5.73, 0],
        [2.45, 6.36, -d * 0.26],
      ])
      path("ear", r * 0.36, [
        [1.6, 3.62, d * 0.46],
        [2.5, 4, d * 0.58],
        [3, 4.78, d * 0.69],
      ])
      for (let i = 0; i < horns; i++) {
        const y = 1.6 + 0.61 * i,
          tip = 3.88 + 0.29 * i
        path("rib-" + i + "-", r * 0.39, [
          [1.65, y, d * 0.34],
          [2.77, y - 0.51, d * 0.51],
          [tip - 0.51, y - 0.48, d * 0.29],
          [tip, y + 0.45, 0],
        ])
        for (let n = 0; n < 3; n++) {
          const x0 = (2.61 + n * 0.33) * x,
            z = d * (0.51 - n * 0.075)
          const drop = 0.34 + 0.22 * ((n + i) % 3)
          nodes.push({
            kind: "line",
            id: "moss-" + i + "-" + n + "-" + side,
            points: [
              [x0, (y - 0.45) * r, z],
              [x0, (y - 0.46 - drop) * r, z],
            ],
            radius: 0.94,
            fill: "vine",
          })
        }
      }
    }
    return nodes
  },
})
