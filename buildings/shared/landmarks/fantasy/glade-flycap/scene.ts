import { defineBuilding, type Sample } from "astra-canvas"

// 神秘蘑菇地 B7 全件 49×42×40，取 Z=17、26 的菌柄与伞缘剖面
// 主伞沿在 Y=33–35，顶点到 Y=41。右侧另有较小的伞，从 Y=26 收到 32。桦木柄弯向一侧，红陶与蘑菇方块交叠，黏土斑点成簇。
const defaults = { radius: 16, stalk: 21, bud: 1, tone: 0 }
const limit = (v: number, l: number, h: number) => Math.max(l, Math.min(h, Math.round(v)))
export function flycapPlan(options: Partial<typeof defaults> = {}) {
  const p = { ...defaults, ...options },
    r = limit(p.radius, 7, 23),
    stalk = limit(p.stalk, 11, 36)
  const bud = p.bud ? Math.min(Math.round(r * 0.55), Math.floor((stalk - 3) / 2)) : 0,
    cx = -Math.floor(bud / 2)
  const west = cx - r,
    east = cx + r + bud
  return {
    r,
    bud,
    cx,
    west,
    east,
    stalk,
    tone: limit(p.tone, 0, 2),
    width: east - west + 1,
    depth: 2 * r + 1,
    height: stalk + Math.round(r * 0.44) + 1,
  }
}

function cap(x: number, y: number, z: number, r: number, tone: number, phase: number) {
  const angle = Math.atan2(z, x)
  // 四个主轴上保留完整直径，斜向收成不规则花瓣。
  const radial = Math.hypot(x, z) / r
  if (radial > 1) return
  const d = radial * (1 + 0.085 * Math.sin(2 * angle) ** 2 * (1 + 0.7 * Math.sin(5 * angle + phase)))
  if (d > 1) return
  const top = Math.round(r * 0.44 * (1 - d * d)),
    gill = Math.cos(14 * angle) > 0.51
  const bottom = -Math.round(1 + Math.min(3, r * 0.22) * (1 - d)) - (gill && d < 0.88 ? 1 : 0)
  if (y < bottom) {
    const reach = Math.round(r * 0.7)
    if (r >= 7 && ((!x && Math.abs(z) === reach) || (!z && Math.abs(x) === reach))) {
      const drop = bottom - 2 - Number(x > 0 || z < 0)
      if (y >= drop) return y === drop ? "bell" : "chain"
    }
    return
  }
  if (y > top) return
  if (y === bottom) return gill && d < 0.88 ? "spore" : "gill"
  if (y < 0 && d < 0.9) return "rim"
  const outer = d > 0.52,
    count = outer ? 10 : 5
  const a = angle + (outer ? phase : -phase)
  const slot = Math.round((a * count) / (2 * Math.PI)),
    theta = (slot * 2 * Math.PI) / count
  const center = outer ? 0.74 : 0.33
  const radius = 0.128 + 0.035 * Math.sin(3 * theta + phase)
  const dist = Math.hypot(d * Math.sin(a - theta), d * Math.cos(a - theta) - center)
  if (dist < radius && y >= top - 1) return y === top ? "spot" : "rim"
  return y === top && Math.sin(7 * angle + radial * 28 + phase) > 0.45
    ? ["red", "plum", "turquoise"][tone]
    : ["scarlet", "purple", "jade"][tone]
}

function form({ local, params: p }: Sample) {
  const [x, y, z] = local.map(Math.floor)
  const { r, cx, bud, stalk, phase, tone } = p
  const main = cap(x - cx, y - stalk, z, r, tone, phase)
  if (main) return main
  if (y > stalk) return
  const branch = (t: number) => cx * t + Math.sin(2 * Math.PI * t) * r * 0.095
  const t = y / stalk,
    u = x - branch(t)
  const width = Math.max(1.8, r * (0.146 + 0.123 * (1 - t) ** 3 + 0.04 * Math.cos(3 * t * Math.PI)))
  const d = Math.hypot(u, z)
  if (d <= width) {
    if (y < 2 && d > width - 1.5) return "foot"
    return Math.cos(Math.atan2(z, u) * 5 + t * 4) > 0.46 ? "birch" : "core"
  }
  if (!bud) return
  const bx = cx + r,
    bz = Math.round(r * 0.23),
    by = Math.round(stalk * 0.61)
  const small = cap(x - bx, y - by, z - bz, bud, tone, phase + 1)
  if (small) return small
  // 以到分枝轴线的距离取样，矮柄宽伞也能连回主干。
  const y0 = Math.round(stalk * 0.26),
    x0 = branch(y0 / stalk)
  const dx = bx - x0,
    dy = by - y0
  const k = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy + z * bz) / (dx * dx + dy * dy + bz * bz)))
  if (Math.hypot(x - x0 - k * dx, y - y0 - k * dy, z - k * bz) < Math.max(1.35, bud * 0.21)) return "core"
}
export default defineBuilding({
  name: "菌灯 · 双冠伞塔",
  namespace: "shared-glade-flycap",
  params: defaults,
  environment: "ink",
  cameras: [
    {
      id: "front",
      name: "正面",
      eye: [28, 40, 70],
      target: [0, 14, 0],
      ortho: 40,
      fov: 42,
      rect: [0, 0, 0.7, 1],
    },
    {
      id: "side",
      name: "侧面",
      eye: [-70, 92, -35],
      target: [0, 14, 0],
      ortho: 50,
      fov: 42,
      rect: [0.7, 0, 0.3, 1],
    },
  ],
  palette: {
    scarlet: { name: "赤陶", color: "#a53f30" },
    red: { name: "绯菇", color: "#d8332c" },
    purple: { name: "紫陶", color: "#6d4563" },
    plum: { name: "紫绒", color: "#914db5" },
    jade: { name: "蓝陶", color: "#237879" },
    turquoise: { name: "青苔", color: "#41ac99" },
    spot: { name: "白斑", color: "#e9e6d9" },
    rim: { name: "粉边", color: "#d4b29c" },
    gill: { name: "菌褶", color: "#dac390" },
    spore: { name: "荧粉", color: "#fff1cc", glow: 0.5 },
    core: { name: "菌柄", color: "#f3e6d4" },
    birch: { name: "斑皮", color: "#e9e2d3" },
    foot: { name: "菌脚", color: "#d6c496" },
    chain: { name: "细铜链", color: "#b97458", shape: "fence" },
    bell: { name: "下垂灯", color: "#ffaf45", glow: 0.5 },
  },
  fills: { shape: { name: "卷边菌伞与垂灯", preview: "scarlet", apply: form } },
  build({ params, random }) {
    const p = flycapPlan(params),
      { width, depth, height, west, east } = p
    return [
      {
        id: "tower",
        kind: "box",
        params: { ...p, phase: random("spots") * Math.PI * 2 },
        fill: "shape",
        size: [width, height, depth],
        center: [(west + east + 1) / 2, height / 2, 0.5],
      },
    ]
  },
})
