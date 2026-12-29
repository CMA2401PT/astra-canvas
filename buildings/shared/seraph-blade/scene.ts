import { defineBuilding, type Sample } from "astra-canvas"

const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, Math.round(n)))

// WarAngelST160 从右拳到刃尖约 (47,−34,61)。绕握心计算正交的剑身、护手和刃脊。
const defaults = { length: 60, width: 9, lean: 24, yaw: 90, tone: 0 }
export function bladePlan(options: Partial<typeof defaults> = {}) {
  const p = { ...defaults, ...options }
  const length = clamp(p.length, 22, 115),
    r = clamp((p.width - 1) / 2, 2, Math.min(7, Math.floor(length / 9)))
  const lean = (clamp(p.lean, 0, 180) * Math.PI) / 180,
    yaw = (p.yaw * Math.PI) / 180
  const c = Math.cos(lean),
    s = Math.sin(lean),
    u = Math.sin(yaw),
    v = Math.cos(yaw)
  const tip = [u * s, c, v * s].map((x) => Math.round(x * length))
  const grip = 2 * r + 3,
    guard = 3 * r + 2
  return { length, r, c, s, u, v, tip, grip, guard, tone: clamp(p.tone, 0, 2) }
}
function blade({ local, params: p }: Sample) {
  const [x, y, z] = local.map(Math.floor)
  const { length, r, c, s, u, v, grip, guard } = p
  const q = x * u + z * v
  const t = q * s + y * c,
    a = Math.abs(x * v - z * u),
    b = Math.abs(q * c - y * s),
    d = Math.hypot(a, b)
  const jewel = ["aqua", "ember", "star"][p.tone],
    edge = ["silver", "gilt", "steel"][p.tone]
  const h = t - grip
  if (Math.hypot(t + grip, a, b) < r * 0.85 + 1) return d < r * 0.7 ? jewel : "gilt"
  if (Math.hypot(h, a, b) <= r + 1.55) return Math.abs(h) + a < r * 0.88 ? jewel : "gilt"
  if (a < guard && b <= 1.5 + r * 0.12) {
    const curl = h - (a / guard) ** 2 * r * 1.5
    if (Math.hypot(curl, b, Math.max(0, a - guard + 2)) < 2.3) {
      if (a > guard - 2) return jewel
      return Math.abs(curl) > 0.88 ? "gilt" : edge
    }
  }
  if (t < grip) return t >= -grip && d < 1 + r * 0.26 ? (Math.round(t) % 4 ? "leather" : "gilt") : undefined
  const k = h / (length - grip)
  if (k > 1) return
  const w = r * (1 - 0.32 * k) * Math.min(1, (1 - k) * 4)
  if (a <= Math.max(1.1, w) && b <= Math.max(1.24, r * 0.55 - a * 0.25)) {
    if (a > w - 0.9 || k > 0.94) return edge
    if (a < 0.82 && h > r) return jewel
    return k < 0.2 || a < 1.6 ? "gilt" : p.tone === 1 ? "ember" : "steel"
  }
}
export default defineBuilding({
  namespace: "shared-seraph-blade",
  name: "曙光 · 双锋仪剑",
  params: defaults,
  normalize(params) {
    const { length, r, tone } = bladePlan(params)
    return { length, width: 2 * r + 1, lean: clamp(params.lean, 0, 180), yaw: params.yaw, tone }
  },
  environment: "ink",
  palette: {
    aqua: { name: "天青", color: "#7dfff4", glow: 0.6, java: "minecraft:sea_lantern" },
    ember: { name: "焰心", color: "#ff9d38", glow: 0.8, java: "minecraft:shroomlight" },
    star: { name: "星蓝", color: "#389cb7", java: "minecraft:diamond_block" },
    silver: { name: "白钢", color: "#eeeeeb", java: "minecraft:iron_block" },
    gilt: { name: "金丝", color: "#fbd052", java: "minecraft:gold_block" },
    steel: { name: "玄钢", color: "#425466", java: "minecraft:polished_deepslate" },
    leather: { name: "柄缠", color: "#4d2822", java: "minecraft:dark_oak_wood" },
  },
  fills: { blade: { name: "刃与护手", preview: "silver", apply: blade } },
  build({ params }) {
    const { tip, ...p } = bladePlan(params)
    const margin = p.guard + p.r + 2
    return [
      {
        id: "sword",
        kind: "box",
        fill: "blade",
        params: p,
        center: [tip[0] / 2 + 0.5, tip[1] / 2 + 0.5, tip[2] / 2 + 0.5],
        size: [
          Math.abs(tip[0]) + 2 * margin + 1,
          Math.abs(tip[1]) + 2 * margin + 1,
          Math.abs(tip[2]) + 2 * margin + 1,
        ],
      },
    ]
  },
})
