import { defineBuilding, type Sample } from "astra-canvas"

const limit = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.round(v)))

// 尤里雕像(迫真) B1。兜帽从 21 格深收到头顶 4 格，白边围着单层金黄面盘。
// 背部厚度独立于脸宽，可以浅嵌在墙上，或保留完整披风。
const defaults = { width: 21, depth: 17, mood: 0, tone: 0 }
export function masquePlan(options: Partial<typeof defaults> = {}) {
  const p = { ...defaults, ...options }
  const r = limit((p.width - 1) / 2, 7, 18),
    d = limit((p.depth - 1) / 2, 3, 14)
  const h = Math.round(r * 2.5),
    f = Math.round(r * 0.66),
    cy = Math.round(h * 0.6)
  return {
    r,
    d,
    h,
    f,
    cy,
    width: 2 * r + 1,
    depth: 2 * d + 1,
    height: h + 1,
    tone: limit(p.tone, 0, 2),
    mood: limit(p.mood, 0, 2),
  }
}

const cloth = [
  ["iris", "berry", "ivory", "honey"],
  ["indigo", "aqua", "honey", "ivory"],
  ["claret", "ruby", "ivory", "honey"],
]
function expression(x: number, y: number, f: number, mood: number) {
  const eye = Math.round(f * 0.48),
    dx = Math.abs(x - eye)
  const gaze = Math.round(f * 0.17),
    rim = Math.floor(0.2 * f)
  if (mood === 1) {
    if (dx <= rim && y === gaze + Math.round(dx * 0.6)) return "ink"
  } else {
    const height = mood === 2 ? rim : Math.max(1, Math.floor(f * 0.14))
    if (dx <= rim && Math.abs(y - gaze) <= height) {
      if (!dx && y === gaze + 1) return "ivory"
      return dx >= rim && mood === 0 ? "ivory" : "ink"
    }
    if (dx <= rim && y === gaze + height + 2 - Math.round(dx * 0.6)) return "ink"
  }
  if (y === -Math.max(1, Math.round(0.15 * f)) && Math.abs(x - eye - 1) <= rim) return "blush"
  if (mood === 2) {
    const m = Math.hypot(x, y + Math.round(0.47 * f))
    if (m < 0.23 * f) return "ink"
  } else {
    const reach = Math.round((mood ? 0.3 : 0.65) * f)
    const lift = (mood ? 0.1 : 0.21) * (x / reach) ** 2
    const lip = -Math.round(f * ((mood ? 0.38 : 0.56) - lift))
    if (x <= reach && y === lip) return "ink"
  }
  if (Math.abs(y - Math.round(0.71 * f)) + x <= Math.floor(0.17 * f)) return "ruby"
}

function idol({ local, params: { r, d, h, f, cy, tone, mood } }: Sample) {
  const [u, y, z] = local.map(Math.floor),
    x = Math.abs(u)
  const [robe, fold, border, mask] = cloth[tone]
  if (y < 2) {
    const rim = Math.hypot(x / r, z / d)
    if (rim > 1.02) return
    return y === 1 && rim > 0.78 ? border : "stone"
  }
  const v = y - cy,
    radius = Math.hypot(x, v * 0.96)
  if (radius <= f + 1.4 && z >= Math.max(0, d - 3)) {
    if (radius > f + 0.15) return border
    if (z === d) return expression(x, v, f, mood)
    return mask
  }
  // 横截面随高度前移。披肩用另一道窄色带分开前襟，侧边织星纹。
  const t = (y - 2) / (h - 2),
    back = -d + Math.floor((2 * d - 2) * t ** 2)
  const w = Math.max(1, r * Math.sqrt(1 - t * t))
  const span = Math.sqrt(Math.max(0, 1 - (x / w) ** 2))
  const dz = (d - 1 - back) * 0.5,
    mid = back + dz
  if (x > w || Math.abs(z - mid) > dz * span + 0.53) return
  if (z >= mid && v < 0) {
    if (x + Math.abs(y - Math.round(0.16 * h)) <= Math.max(1, Math.round(0.08 * r))) return "gold"
    const gap = Math.abs(x - Math.round(y * 0.28))
    if (gap === 0) return border
    if (gap === 1) return fold
  }
  if (x >= r * 0.58 && y <= cy) {
    const star = Math.abs(z) + Math.abs(y - Math.round(h * 0.29))
    if (star < r * 0.19) return "gold"
    if (star < r * 0.32 || (!z && star < r * 0.47)) return fold
  }
  return (Math.abs(z - mid) < 0.8 || x % 5 === 1) && y < h * 0.25 ? fold : robe
}
export default defineBuilding({
  namespace: "shared-metro-masque",
  name: "月面 · 兜帽假面",
  environment: "ink",
  params: defaults,
  palette: {
    iris: { name: "紫绸", color: "#ae35bb", java: "minecraft:magenta_concrete" },
    berry: { name: "莓红", color: "#77465c", java: "minecraft:crimson_planks" },
    ivory: { name: "白釉", color: "#f9f3ed", java: "minecraft:smooth_quartz" },
    honey: { name: "金面", color: "#eaa921", java: "minecraft:yellow_concrete" },
    indigo: { name: "墨蓝", color: "#4446ac", java: "minecraft:blue_concrete" },
    aqua: { name: "孔雀青", color: "#0e817e", java: "minecraft:cyan_concrete" },
    claret: { name: "朱砂", color: "#ac2626", java: "minecraft:red_concrete" },
    ruby: { name: "红宝", color: "#a71815", java: "minecraft:red_nether_bricks" },
    ink: { name: "眼线", color: "#202027", java: "minecraft:black_concrete" },
    blush: { name: "腮红", color: "#ec9daa", java: "minecraft:pink_wool" },
    stone: { name: "底座", color: "#b1b5b7", java: "minecraft:polished_diorite" },
    gold: { name: "金扣", color: "#f9ca44", java: "minecraft:gold_block" },
  },
  cameras: [
    {
      id: "front",
      name: "披风与金面",
      eye: [-41, 29, 90],
      target: [0.5, 13, 0.5],
      ortho: 32,
      fov: 42,
      rect: [0, 0, 1, 1],
    },
  ],
  fills: { idol: { name: "披风与金面", preview: "iris", apply: idol } },
  build({ params }) {
    const p = masquePlan(params)
    return [
      {
        id: "hood",
        kind: "box",
        fill: "idol",
        params: p,
        size: [p.width, p.height, p.depth],
        center: [0.5, p.height / 2, 0.5],
      },
    ]
  },
})
