import { defineBuilding, type Sample } from "astra-canvas"

// 万圣风格pvp B41 全件 15×33×15，取 X=7 正中纵剖
// 白玻璃系绳从 Y=0 延至 14，红玻璃球腹在 Y=23–27 宽 15 格，向上很快收成五格顶，向下逐层变细。
const defaults = { radius: 7, tether: 13, drift: 7, bunch: 0, tone: 0 }
const limit = (v: number, l: number, h: number) => Math.max(l, Math.min(h, Math.round(v)))
export function balloonPlan(options: Partial<typeof defaults> = {}) {
  const p = { ...defaults, ...options }
  const r = limit(p.radius, 4, 12),
    tether = limit(p.tether, 6, 29)
  const sub = p.bunch ? Math.max(3, Math.round(r * 0.7)) : 0
  const dx = limit(p.drift, -tether, tether),
    extent = sub ? r + 2 * sub : r
  const west = Math.min(-3, dx - extent),
    east = Math.max(3, dx + extent)
  const depth = 2 * Math.max(r, sub + Math.floor(sub * 0.65)) + 1
  return {
    r,
    sub,
    dx,
    tether,
    tone: limit(p.tone, 0, 3),
    west,
    east,
    width: east - west + 1,
    depth,
    height: 4 + tether + Math.round(r * 1.5) + r,
  }
}

function ball(
  x: number,
  y: number,
  z: number,
  r: number,
  knot: number,
  dx: number,
  dz: number,
  tone: number,
) {
  const h = y - knot
  if (h === 0 && Math.hypot(x - dx, z - dz) <= 1) return "brass"
  if (h <= 0) {
    // 逐层接上前一格，再沿两个轴依次转弯。斜拉的绳也不留对角缝。
    const along = (t: number) => Math.max(0, Math.min(1, (t - 3) / (knot - 3)))
    const wind = (t: number) => Math.round(dx * (0.5 - 0.5 * Math.cos(Math.PI * along(t))))
    const x0 = wind(y - 1),
      x1 = wind(y)
    const z0 = Math.round(dz * along(y - 1)),
      z1 = Math.round(dz * along(y))
    if ((z === z0 && (x - x0) * (x - x1) <= 0) || (x === x1 && (z - z0) * (z - z1) <= 0)) return "cloud"
    return
  }
  const u = x - dx,
    v = z - dz,
    d = Math.hypot(u, v)
  const middle = Math.round(r * 1.5),
    upper = (h - middle) / r
  if (upper > 1) return
  const profile = (level: number) =>
    level < middle
      ? 1 + (r - 1) * Math.sin((level * Math.PI) / 2 / middle) ** 1.45
      : Math.max(Math.round(0.28 * r), Math.sqrt(Math.max(0, r * r - (level - middle) ** 2)))
  const rad = profile(h)
  if (d > rad + 0.1) return
  if (!d && h <= 3) return "glow"
  if (h > 2 && h < middle + r - 1 && d < Math.min(rad - 1.45, profile(h + 1) - 1, profile(h - 1) - 1)) return
  const theta = Math.atan2(v, u)
  const image = ["rose", "amber", "blue", "violet"][tone],
    tint = ["ruby", "lemon", "sky", "lavender"][tone]
  const band = Math.abs(h - middle)
  if (band <= 2 && Math.cos(8 * theta) > band * 0.45) return band <= 1 ? "cloud" : tint
  if (Math.sin(5 * theta - h * 0.21) > 0.83 || upper > 0.8) return tint
  return image
}

function form({ local, params: p }: Sample) {
  const [x, y, z] = local.map(Math.floor)
  const { r, sub, tether, dx, tone } = p
  if (y <= 3) {
    const radius = Math.max(Math.abs(x), Math.abs(z))
    if (radius > 3) return
    if (!y) return radius <= 2 ? "trim" : undefined
    if (radius === 3 && y < 3) return
    if (!x || !z) return y === 3 ? "brass" : "bow"
    return tone < 2 ? "box" : "jade"
  }
  const main = ball(x, y, z, r, 3 + tether, dx, 0, tone)
  if (main || !sub) return main
  for (const side of [-1, 1]) {
    const knot = 3 + tether + Math.floor(side < 0 ? -Math.min(r * 0.6, tether * 0.5) : r * 0.5)
    const balloon = ball(
      x,
      y,
      z,
      sub,
      knot,
      dx + side * (r + sub),
      side * Math.floor(sub * 0.65),
      (tone + side + 4) % 4,
    )
    if (balloon) return balloon
  }
}
export default defineBuilding({
  name: "灯会 · 系礼彩球",
  namespace: "shared-glade-balloon",
  params: defaults,
  normalize(params) {
    const { r, sub, dx, tether, tone } = balloonPlan(params)
    return { radius: r, bunch: Number(sub > 0), drift: dx, tether, tone }
  },
  environment: "ink",
  cameras: [
    {
      id: "front",
      name: "正面",
      eye: [33, 32, 70],
      target: [0, 17, 0],
      ortho: 41,
      fov: 42,
      rect: [0, 0, 0.7, 1],
    },
    {
      id: "side",
      name: "侧面",
      eye: [-70, 62, -35],
      target: [0, 17, 0],
      ortho: 51,
      fov: 42,
      rect: [0.7, 0, 0.3, 1],
    },
  ],
  palette: {
    rose: { name: "绯红", color: "#9d232a" },
    ruby: { name: "玫瑰", color: "#f67b9c" },
    amber: { name: "金橘", color: "#d66d13" },
    lemon: { name: "亮金", color: "#ffe656" },
    blue: { name: "海蓝", color: "#29419b" },
    sky: { name: "浅蓝", color: "#47bbd8" },
    violet: { name: "堇色", color: "#913fb1" },
    lavender: { name: "淡紫", color: "#e169cc" },
    cloud: { name: "丝带", color: "#f3e9dc" },
    glow: { name: "暖芯", color: "#f6f3bf", glow: 0.5 },
    brass: { name: "金扣", color: "#f6be47" },
    box: { name: "礼纸", color: "#b72b2b" },
    jade: { name: "彩纸", color: "#1c7987" },
    bow: { name: "缎带", color: "#f6c733" },
    trim: { name: "盒沿", color: "#61412a", shape: "slab" },
  },
  fills: { shape: { name: "风绳、彩球和礼盒", preview: "rose", apply: form } },
  build({ params }) {
    const p = balloonPlan(params),
      { width, height, depth } = p
    return [
      {
        id: "balloon",
        kind: "box",
        params: p,
        fill: "shape",
        size: [width, height, depth],
        center: [(p.west + p.east + 1) / 2, height / 2, 0.5],
      },
    ]
  },
})
