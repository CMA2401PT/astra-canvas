import { defineBuilding, type Sample } from "astra-canvas"

const limit = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.round(v)))

// 城市区块 B2。原作 y=26 的浅蓝尾环从 z=19 展到 44，沿脊用紫白色点亮青鳞。
// 盘绕半径确定脊宽和每圈净高，改圈数时龙首永远停在 +Z 一面。
const defaults = { radius: 7, turns: 1, tone: 0 }
export function coilPlan(options: Partial<typeof defaults> = {}) {
  const p = { ...defaults, ...options },
    r = limit(p.radius, 5, 12),
    turns = limit(p.turns, 1, 3)
  const t = Math.max(2, Math.round(0.31 * r)),
    jaw = t + 2,
    pitch = 4 * t + 6,
    head = 4 + (turns + 0.5) * pitch
  const base = r + t + 2,
    front = r + 2 * jaw + t
  return {
    r,
    turns,
    t,
    pitch,
    base,
    front,
    head,
    jaw,
    width: 2 * base + 1,
    height: head + 2 * jaw + 4,
    depth: front + base + 1,
    tone: limit(p.tone, 0, 2),
  }
}

const scales = [
  ["sky", "sea", "teal", "lilac"],
  ["fire", "ruby", "wine", "gold"],
  ["mint", "jade", "pine", "gold"],
]

function mask(x: number, h: number, z: number, w: number, tones: string[]) {
  const [pale, body, dark, fin] = tones
  // 分叉鹿角，耳侧两排向后扫的鬃片。
  const lift = h - w
  if (lift >= 0 && lift <= w + 3) {
    const segment = Math.min(lift, w + 2)
    const root = w - 1 + Math.floor(segment * 0.5)
    const inset = Math.abs(x - root) + Math.abs(z + 1 + Math.floor(segment * 0.4))
    if (inset <= (lift === w + 3 ? 0 : 1)) return lift === w + 3 ? "ivory" : "gold"
    if (lift >= 2 && lift <= w && x === w && z >= -2 && z <= 1) return "gold"
  }
  if (x >= w && x <= w + 2 && z >= -w && z <= 0) {
    const swept = Math.floor(-z * 0.6)
    if (Math.abs(h - swept) <= 1 || h === swept + 2) return x === w + 2 ? fin : pale
  }
  // 眼珠、眉弓和獠牙都跟随口鼻宽度。
  if (z >= 1 && z <= 2 && x >= w - 3 && x <= w) {
    if (h === 5 || (h === 4 && x === w - 3)) return dark
    if (h === 3 || h === 4) return h === 3 && x === w - 2 ? "ink" : "ivory"
  }
  if (z >= 2 && z <= 2 * w && x < w) {
    if (h === -2) return "ivory"
    if (h === -1 && x === w - 2 && z === 2 * w - 2) return "ivory"
    if (h >= 0 && h <= 2) {
      if (z === 2 * w && h === 1 && x === w - 2) return "ink"
      return h === 0 ? dark : h === 2 ? "ivory" : pale
    }
  }
  if (x <= w && z >= -w && z <= 2 && h >= -2 && h <= w + 1 && x + Math.abs(z + 1) <= w + 2) {
    if (!x && h >= 4) return fin
    if (h === w + 1 || (!x && h >= 3)) return "ivory"
    if (h === -2) return dark
    return h < 1 ? body : pale
  }
}

function dragon({ local, params: { r, t, base, turns, pitch, head, jaw, tone } }: Sample) {
  const [u, y, v] = local.map(Math.floor),
    x = Math.abs(u)
  const d = Math.hypot(x, v),
    a = Math.max(x, Math.abs(v)),
    b = Math.min(x, Math.abs(v))
  const [pale, body, dark, fin] = scales[tone]
  if (y <= 3) {
    if (Math.round(d) > base) return
    if (y === 3 && d > base - 1) return
    if (y === 2) return b === 0 || x === Math.abs(v) ? "gold" : dark
    if (y === 3) return Math.round(d) === r ? "gold" : "base"
    return !y ? "stone" : b === 0 ? "lamp" : "stone"
  }
  const h = y - head,
    z = v - r
  if (h >= -jaw) {
    if (Math.hypot(x, h + 2, z - 2 * jaw - 1) <= t - 1) return "lamp"
    if (z === 2 * jaw - 1 && x >= jaw - 1 && x <= 2 * jaw + 1) {
      const tip = Math.round(Math.sin((x - jaw) * 0.65) * 1.4)
      if (h === tip || h === tip + 1) return "gold"
    }
    const face = mask(x, h, z, jaw, scales[tone])
    if (face) return face
  }
  // 用最近一圈的角度求局部截面，腹部退成浅色，鳞带和脊鳍随螺旋连续上升。
  const angle = Math.atan2(u, v) / (2 * Math.PI)
  const phase = angle + 0.5 + Math.round((y - 4) / pitch - angle - 0.5)
  if (phase >= 0 && phase <= turns + 0.5) {
    const dy = (y - 4 - phase * pitch) / Math.hypot(1, pitch / (2 * Math.PI * r))
    const radius = Math.min(t + 0.2, 1 + phase * 9)
    const pulse = Math.cos(phase * 2 * Math.PI * (r + 2))
    if (Math.hypot(d - r, dy) <= radius) {
      if (dy < -0.45 * radius) return "ivory"
      if (pulse + 0.3 * dy > 0.52) return pale
      return pulse < -0.72 && dy > 0 ? dark : body
    }
    if (Math.abs(d - r) < 0.8 && phase > 0.14 && dy > 0 && dy <= radius + 1.8 + pulse)
      return pulse > 0 ? fin : dark
  }
  // 中柱透光，以深色竖肋和金箍收边。
  if (d <= r - t - 1 && h < jaw) {
    if (h === jaw - 1 || y === 4 || y % pitch === 0) return "gold"
    if (d < r - t - 2 || !a) return "lamp"
    return b === 0 ? dark : "glass"
  }
}
export default defineBuilding({
  namespace: "shared-metro-coil",
  name: "潮鳞 · 盘龙灯柱",
  environment: "ink",
  params: defaults,
  palette: {
    sky: { name: "浅蓝", color: "#67cee3", java: "minecraft:light_blue_concrete" },
    sea: { name: "水蓝", color: "#1889ac", java: "minecraft:cyan_concrete" },
    teal: { name: "深海", color: "#244e56", java: "minecraft:dark_prismarine" },
    lilac: { name: "紫鳍", color: "#ab3dac", java: "minecraft:magenta_concrete" },
    fire: { name: "橘红", color: "#e47f36", java: "minecraft:orange_concrete" },
    ruby: { name: "朱砂", color: "#c32b2e", java: "minecraft:red_concrete" },
    wine: { name: "栗色", color: "#8d3923", java: "minecraft:red_terracotta" },
    gold: { name: "金箍", color: "#f5c830", java: "minecraft:gold_block" },
    mint: { name: "青碧", color: "#6bc4ae", java: "minecraft:prismarine_bricks" },
    jade: { name: "松石", color: "#479d86", java: "minecraft:waxed_oxidized_copper" },
    pine: { name: "苍绿", color: "#1d5546", java: "minecraft:dark_prismarine" },
    ivory: { name: "白鳞", color: "#f3eee1", java: "minecraft:smooth_quartz" },
    ink: { name: "瞳", color: "#241e20", java: "minecraft:black_concrete" },
    lamp: { name: "明珠", color: "#dbfff7", java: "minecraft:sea_lantern", glow: 0.8 },
    stone: { name: "玄武岩", color: "#434549", java: "minecraft:polished_basalt" },
    base: { name: "墨玉", color: "#2b2633", java: "minecraft:polished_blackstone" },
    glass: {
      name: "水晶柱",
      color: "#dddfff",
      java: "minecraft:white_stained_glass",
      pattern: "glass",
      opacity: 0.52,
    },
  },
  cameras: [
    {
      id: "front",
      name: "螺旋与龙首",
      eye: [46, 32, 85],
      target: [0.5, 15, 1],
      ortho: 46,
      fov: 42,
      rect: [0, 0, 1, 1],
    },
  ],
  fills: { dragon: { name: "螺旋与龙首", preview: "sky", apply: dragon } },
  build({ params }) {
    const p = coilPlan(params)
    return [
      {
        id: "dragon",
        kind: "box",
        fill: "dragon",
        params: p,
        size: [p.width, p.height, p.depth],
        center: [0.5, p.height / 2, (p.front - p.base + 1) / 2],
      },
    ]
  },
})
