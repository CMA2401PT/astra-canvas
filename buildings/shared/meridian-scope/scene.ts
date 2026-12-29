import { defineBuilding, type Sample } from "astra-canvas"

// 行星宝库 B2，剖面 x=41，镜筒朝 +Z 仰起。前段按套筒放大，镜口嵌一层浅色透镜。
const defaults = { length: 35, angle: 42, radius: 7, tone: 0 }
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Math.round(n)))
export function scopePlan(options: Partial<typeof defaults> = {}) {
  const p = { ...defaults, ...options }
  const length = clamp(p.length, 17, 59),
    angle = clamp(p.angle, 12, 72)
  const r = clamp(p.radius, 3, Math.floor(length / 4)),
    back = Math.floor(length * 0.43),
    front = length - back
  const s = Math.sin((angle * Math.PI) / 180),
    c = Math.cos((angle * Math.PI) / 180)
  const pivot = Math.ceil(back * s + r * 0.55 * c) + 5
  const base = r + 3
  const north = -Math.max(base, Math.ceil(back * c + r * s)),
    south = Math.max(base, Math.ceil(front * c + (r + 1) * s))
  return {
    r,
    base,
    pivot,
    length,
    back,
    front,
    angle,
    c,
    s,
    north,
    south,
    tone: +!!p.tone,
    width: base * 2 + 1,
    depth: south - north + 1,
    height: pivot + Math.ceil(front * s + (r + 1) * c) + 2,
  }
}

function brasswork({ local, params: p }: Sample) {
  const [X, y, z] = local.map(Math.floor)
  const x = Math.abs(X),
    { r, pivot, c, s, front, back, length, base } = p
  const h = y - pivot,
    d = Math.hypot(x, z),
    pin = Math.hypot(h, z)
  const brass = p.tone ? "rim" : "brass",
    body = p.tone ? "wood" : "barrel"
  // 镜轴与垂直截面在同一局部坐标里采样。两只耳轴跟随镜架，镜筒绕它们转。
  const u = h * s + z * c,
    v = h * c - z * s,
    t = (u + back) / length
  const rho = Math.hypot(x, v)
  if (t >= 0 && t <= 1) {
    const barrel = r * (0.34 + 0.66 * Math.min(1, t / 0.8))
    const gap =
      Math.min(Math.abs(t - 0.12), Math.abs(t - 0.31), Math.abs(t - 0.55), Math.abs(t - 0.77)) * length
    const band = gap < 0.85
    const rim = t > 0.99 - 1.8 / length || u + back < 1.5
    // 铜箍倒角。倾斜放置时，箍沿也要和相邻筒壁共面接触。
    const skin =
      barrel +
      Math.max(0, 1 - 0.55 * Math.min(gap, Math.max(0, front - u - 1.5), Math.max(0, u + back - 1.5)))
    if (rho <= skin + 0.35) {
      if (rho > skin - 1.15) {
        if (band || rim) return rho < barrel + 0.12 ? "gold" : brass
        if (x === 0 || Math.abs(v) < 0.55) return "stud"
        return body
      }
      if (t > 0.98 - 1.4 / length || t < 0.06) {
        if (rho > Math.max(0.8, barrel - 1.6)) return "iron"
        return u > front - 1.25 ? (X < 0 && v > 0 ? "frost" : "lens") : "frost"
      }
      if (t > 0.9 || t < 0.11) return "light"
      if (rho >= barrel - 2.4) return "iron"
    }
  }
  if (pin <= 1.5 && x <= base) return x === base ? "gold" : "iron"
  if (x === r + 2 && pin <= 3) return pin < 2 ? "stud" : brass
  if (
    x >= r &&
    x <= r + 1 &&
    h <= 1 &&
    y >= 3 &&
    Math.abs(z) <= Math.max(1, Math.round(3 * (1 - y / pivot)))
  ) {
    if (y === 3 || h === -2) return brass
    return Math.abs(z) === 0 ? "wood" : "iron"
  }
  if (y > 4) return
  const ring = Math.round(d)
  if (ring > base) return
  if (y === 0) return ring === base ? "iron" : "stone"
  if (y <= 2) {
    if (y === 2) return ring === base ? "rim" : ring === base - 1 ? brass : "wood"
    if (ring === base) return Math.round((12 * Math.atan2(z, x)) / Math.PI) % 2 ? "stud" : brass
    return "stone"
  }
  if (ring <= 3) return ring === 3 ? "iron" : "wood"
  if (y === 3 && Math.abs(z) < 2) return "iron"
}

export default defineBuilding({
  namespace: "shared-meridian-scope",
  name: "子午 · 仰角望远镜",
  params: defaults,
  environment: "ink",
  palette: {
    barrel: { name: "青灰镜管", color: "#536570", pattern: "metal" },
    brass: { name: "黄铜箍", color: "#d08845", pattern: "metal" },
    gold: { name: "镀金", color: "#fbc666", pattern: "metal" },
    iron: { name: "铸铁", color: "#2f343d", pattern: "metal" },
    stud: { name: "铆钉", color: "#ad6940", pattern: "metal" },
    wood: { name: "栗木", color: "#7e4e30", pattern: "plank" },
    stone: { name: "石座", color: "#666872", pattern: "brick" },
    rim: { name: "银环", color: "#bbc6c8", pattern: "metal" },
    light: { name: "镜底", color: "#c9fefc", glow: 0.4 },
    lens: { name: "天青透镜", color: "#62bed3", pattern: "glass", opacity: 0.72 },
    frost: { name: "透镜高光", color: "#eeffff", pattern: "glass", opacity: 0.6 },
  },
  fills: { scope: { name: "套镜与耳轴", preview: "barrel", apply: brasswork } },
  build({ params }) {
    const p = scopePlan(params)
    return [
      {
        id: "tube",
        kind: "box",
        fill: "scope",
        params: p,
        size: [p.width, p.height, p.depth],
        center: [0.5, p.height / 2, (p.south + p.north + 1) / 2],
      },
    ]
  },
})
