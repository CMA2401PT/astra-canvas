import { defineBuilding, type Sample, type Node } from "astra-canvas"
import angel from "@/shared/landmarks/fantasy/seraph-vigil"
import prism from "@/shared/props/lighting/metro-prism"
import censer from "@/shared/props/lighting/metro-censer"
import crystal from "@/shared/props/lighting/arc-crystal"

// 手绘八角门殿。石像面朝南阶，正下方的吊炉、灯盘与顶上的星冠共用中轴。
function sanctuary({ local, params: { night } }: Sample) {
  const [X, y, Z] = local.map(Math.floor)
  const x = Math.abs(X),
    z = Math.abs(Z),
    m = Math.max(x, z),
    n = Math.min(x, z)
  const d = Math.max(m, Math.round((x + z) / Math.SQRT2))
  const r = Math.round(Math.hypot(x, z)),
    sun = Math.min(n, Math.abs(x - z) * 0.707)
  const stone = night ? "dark" : "pearl",
    trim = night ? "copper" : "jade"
  if (z > 50 && x <= 17) {
    const t = 62 - z
    if (t < 0 || y * 2 > t) return
    if (y * 2 === t) return "step"
    return x === 14 ? "gold" : x > 14 ? trim : stone
  }
  if (y <= 6) {
    if (d > 50) return
    if (y < 6) {
      if (y === 1 || y === 4) return "gold"
      return y === 5 || y === 0 ? stone : trim
    }
    if (r < 14) return r === 13 ? "gold" : "blue"
    if ((r === 18 || r === 29 || d === 45) && sun > 1) return "gold"
    if (sun < 1.6) return r % 7 === 0 ? "light" : "jade"
    if (sun < 2.5 || d === 50) return "gold"
    return d >= 47 ? "blue" : (x + z) % 7 ? "paving" : "pearl"
  }
  if (y >= 48) {
    if (d > 46) return
    if (y === 48 && d < 32) {
      if (sun < 1 || r % 8 === 0) return r % 11 === 0 ? "light" : "gold"
      return r < 18 ? "blue" : trim
    }
    if (d > 44 && y === 50) return (n + y) % 5 === 0 ? "light" : "gold"
    return y === 49 ? trim : stone
  }
  const lip = Math.hypot(n, Math.max(0, y - 25)) - 11
  if (m >= 28 && lip < 0) return
  if (d >= 29 && d <= 43 && lip < 5) return lip < 1 || lip > 4 ? "gold" : lip < 2 ? "light" : trim
  const pier = Math.round(Math.hypot(m - 33, n - 16))
  if (pier < 5) {
    if (y < 10 || y > 43) return y === 8 || y === 45 ? "gold" : stone
    if (pier === 4) return n === 16 || m === 33 ? trim : undefined
    return y === 12 || y === 41 ? "gold" : stone
  }
  if (d > 43 || d < 29) return
  if (y < 10 || y >= 44) return y === 9 || y === 44 ? "gold" : y === 46 ? trim : stone
  // 斜面圆头采光窗。向内退一格镶铜棂，留出柱间画廊。
  const diagonal = Math.abs(x - z) * 0.707
  const arch = Math.hypot(diagonal, Math.max(0, y - 30))
  if (arch < 5.5 && y >= 14) {
    if (d !== 39) return
    if (diagonal < 0.7 || y === 30 || y === 18) return "gold"
    return "glass"
  }
  if (d >= 35 && d <= 41) {
    if (arch < 7 && y >= 12) return d === 41 ? "gold" : trim
    if (n === 0 && y >= 37 && y <= 41) return "light"
    return y === 13 || y === 42 ? trim : stone
  }
}

function corona({ local }: Sample) {
  const [x, y, z] = local.map(Math.floor)
  const r = Math.hypot(x, y),
    a = Math.atan2(y, x)
  const beam = (Math.abs(Math.sin(a * 16)) * r) / 16
  const star = (Math.abs(Math.sin(a * 4)) * r) / 4
  if (Math.abs(z) > 1) return
  if (Math.abs(r - 36) < 1.2 || Math.abs(r - 31) < 0.9) return "gold"
  if (r >= 30 && r < 48 && beam < 0.88) {
    if (r < 40 || star < 1) return r > 44 ? "light" : "gold"
  }
  if (!z && r > 31 && r < 36 && star < 2.5) return "light"
}

export default defineBuilding({
  name: "暮星门",
  environment: "ink",
  params: { night: 0, reach: 100 },
  cameras: [
    {
      id: "main",
      name: "叩关",
      eye: [100, 203, 431],
      target: [0, 112, 0],
      fov: 35,
      ortho: 266,
      fitAspect: 1.2,
      rect: [0, 0, 0.63, 1],
    },
    { id: "hall", name: "门内", eye: [-6, 17, 32], target: [0, 26, -3], fov: 75, rect: [0.63, 0, 0.37, 1] },
  ],
  palette: {
    pearl: { name: "月白石", color: "#ece4d9", java: "minecraft:smooth_quartz" },
    paving: { name: "铺石", color: "#aaaab2", java: "minecraft:polished_diorite" },
    dark: { name: "青黑", color: "#303040", java: "minecraft:polished_blackstone_bricks" },
    step: { name: "玉阶", color: "#efe6d9", shape: "slab", java: "minecraft:smooth_quartz_slab" },
    gold: { name: "鎏金", color: "#f3b83f", java: "minecraft:gold_block" },
    jade: { name: "绿铜", color: "#459882", java: "minecraft:waxed_oxidized_cut_copper" },
    copper: { name: "红铜", color: "#af664e", java: "minecraft:waxed_cut_copper" },
    blue: { name: "孔雀青", color: "#215254", java: "minecraft:dark_prismarine" },
    light: { name: "天星", color: "#fdf6cc", java: "minecraft:ochre_froglight", glow: 0.85 },
    glass: {
      name: "冰窗",
      color: "#64a6d3",
      opacity: 0.65,
      pattern: "glass",
      java: "minecraft:light_blue_stained_glass",
    },
  },
  fills: {
    hall: { name: "八角门殿", preview: "pearl", apply: sanctuary },
    sun: { name: "三十二芒日轮", preview: "gold", apply: corona },
  },
  build({ params, place }) {
    const night = +!!params.night
    const nodes: Node[] = [
      {
        id: "hall",
        kind: "box",
        fill: "hall",
        params: { night },
        size: [101, 53, 125],
        center: [0.5, 26.5, 0.5],
      },
      {
        id: "halo",
        kind: "box",
        fill: "sun",
        size: [99, 99, 3],
        center: [0.5, 0.5, 0.5],
        transform: { translate: [0, 180, -17] },
      },
      {
        id: "clasp",
        kind: "line",
        points: [
          [0.5, 144.5, -16.5],
          [0.5, 157.5, -4.5],
        ],
        radius: 1.9,
        fill: "gold",
      },
      place("guardian", angel, {
        params: {
          pose: night ? 3 : 2,
          tone: night ? 2 : 0,
          reach: params.reach,
          fold: night ? 1 : 0,
          rise: 0,
          sweep: -9,
          length: 77,
        },
        transform: { translate: [0, 53, 0] },
      }),
      place("censer", censer, {
        params: { links: 2, radius: 6, tone: night ? 0 : 1 },
        transform: { translate: [0, 48, 0] },
      }),
      place("dais", prism, {
        params: { diameter: 21, stem: 1, tone: night ? 2 : 1 },
        transform: { translate: [0, 7, 0] },
      }),
    ]
    for (const side of [-1, 1])
      for (const end of [-1, 1]) {
        nodes.push(
          place("altar-" + side + "-" + end, crystal, {
            params: { radius: 5, height: 22, tone: 1 - night },
            transform: { translate: [side * 23, 7, end * 40] },
          }),
        )
      }
    return nodes
  },
})
