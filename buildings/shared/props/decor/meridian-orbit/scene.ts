import { defineBuilding, type Node, type Sample } from "astra-canvas"

// 阿曼 B17 的长弧末端有一列由小至大的木星，星下垂珠。
// 把这一段弧缩到厅内，用倾斜的黄道和子午圈托起它。
const defaults = { radius: 12, tilt: 34, tone: 0, stars: 5 }
const clamp = (n: number, l: number, h: number) => Math.max(l, Math.min(h, Math.round(n)))
export function orbitPlan(options: Partial<typeof defaults> = {}) {
  const p = { ...defaults, ...options }
  const r = clamp(p.radius, 7, 20),
    tilt = clamp(p.tilt, 12, 50),
    stars = clamp(p.stars, 3, 7)
  const c = Math.cos((tilt * Math.PI) / 180),
    s = Math.sin((tilt * Math.PI) / 180),
    center = r + 5
  const planets = Array.from({ length: stars }, (_, i) => {
    const a = (2 * Math.PI * (i + 0.18)) / stars
    const x = Math.round(r * c * Math.cos(a)),
      y = center + Math.round(r * s * Math.cos(a)),
      z = Math.round(r * Math.sin(a))
    const size = clamp(r * (0.19 - (0.1 * i) / (stars - 1)), 1, 4)
    const drop = i % 2 === 0 ? Math.min(size + 3, y - size - 3) : 0
    return { x, y, z, size, drop, i }
  })
  return { r, c, s, center, planets, tone: +!!p.tone, height: center + r + 4 }
}

function dial({ local, params: p }: Sample) {
  const [x, y, z] = local.map(Math.floor)
  const { r, c, s, center } = p,
    h = y - center,
    d = Math.hypot(x, z)
  const iron = p.tone ? "wood" : "blue",
    gold = p.tone ? "bronze" : "gold"
  const u = x * c + h * s,
    v = h * c - x * s,
    orb = Math.hypot(x, z, h)
  if (orb <= r * 0.36 + 0.4) {
    if (Math.abs(v) < 0.65) return gold
    return orb < r * 0.36 - 0.8 || Math.abs(x) < 1 ? "sun" : "crystal"
  }
  if (y < 4 && d <= Math.round(0.45 * r) + 0.45 - (y % 2)) {
    if (y === 1) return iron
    return y === 3 || (y === 0 && d > r * 0.35) ? gold : "ivory"
  }
  if (!x && !z) return h > r ? "sun" : gold
  // 垂直子午圈、斜黄道与日轮共球心。用管截面保持斜边相连。
  if (!z && Math.abs(Math.hypot(x, h) - r) <= 1.05) {
    return Math.round((Math.atan2(h, x) * 18) / Math.PI) % 3 === 0 ? gold : iron
  }
  if (Math.hypot(v, Math.hypot(u, z) - r) < 1.12) return gold
  if (Math.hypot(u, z) < 1.02 && Math.abs(v) <= r * 0.72) return iron
  if (Math.abs(v) < 0.86 && Math.hypot(u, z) < r * 0.55) return gold
}
function planet({ local, params: p }: Sample) {
  const [x, y, z] = local.map(Math.floor)
  if (Math.hypot(x, y, z) <= p.size + 0.26) {
    if (p.size > 1 && !y) return p.tone ? "gold" : "ivory"
    return ["jade", "bronze", "blue", "pearl", "rust"][(p.i + p.tone) % 5]
  }
  if (!x && !z && y < 0) return y === -p.size - p.drop ? "pearl" : "chain"
}
export default defineBuilding({
  namespace: "shared-meridian-orbit",
  name: "子午 · 垂珠星轨仪",
  params: defaults,
  environment: "ink",
  palette: {
    gold: { name: "金轨", color: "#f4c460", pattern: "metal" },
    bronze: { name: "铜星", color: "#ca7c41", pattern: "metal" },
    blue: { name: "星蓝", color: "#224261" },
    ivory: { name: "象牙", color: "#fcf0cd" },
    wood: { name: "栗木", color: "#76382b" },
    crystal: { name: "晶罩", color: "#fff8c5", opacity: 0.58, pattern: "glass" },
    sun: { name: "日轮", color: "#fff0a1", glow: 0.65 },
    jade: { name: "翠星", color: "#4d9b8b" },
    pearl: { name: "星辉", color: "#daffff", glow: 0.65 },
    rust: { name: "赤星", color: "#c13a28" },
    chain: { name: "垂链", color: "#354452", shape: "fence" },
  },
  fills: {
    dial: { name: "子午圈与黄道", preview: "gold", apply: dial },
    planet: { name: "垂珠行星", preview: "jade", apply: planet },
  },
  build({ params }) {
    const { planets, height, ...p } = orbitPlan(params),
      w = 2 * p.r + 3
    const nodes: Node[] = [
      {
        id: "orbit",
        kind: "box",
        fill: "dial",
        size: [w, height, w],
        center: [0.5, height / 2, 0.5],
        params: p,
      },
    ]
    for (const { x, y, z, size, drop, i } of planets) {
      const d = 2 * size + 1
      nodes.push({
        id: "star-" + i,
        kind: "box",
        fill: "planet",
        size: [d, d + drop, d],
        center: [0.5, (1 - drop) / 2, 0.5],
        params: { i, size, drop, tone: p.tone },
        transform: { translate: [x, y, z] },
      })
    }
    return nodes
  },
})
