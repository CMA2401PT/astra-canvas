import { defineBuilding, type Sample } from "astra-canvas"

const limit = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.round(v)))

// 终极学院 B9。轴心 x=z=32，y=50 的浅色采光环包住紫蓝色穹顶。
// 以支座平面为 y=0，圆环向外悬挑，中心留给室内采光。
const defaults = { radius: 17, hub: 8, rays: 8, tone: 0 }
export function haloPlan(options: Partial<typeof defaults> = {}) {
  const p = { ...defaults, ...options }
  const r = limit(p.radius, 10, 33),
    hub = limit(p.hub, 4, Math.min(16, r - 6))
  const rise = Math.round(hub * 0.68)
  return {
    r,
    hub,
    rise,
    rays: limit(p.rays, 4, 24),
    tone: limit(p.tone, 0, 2),
    diameter: 2 * r + 1,
    height: rise + 6,
  }
}
const panes = [
  ["lilac", "indigo", "water", "blue"],
  ["ruby", "wine", "pink", "rose"],
  ["sun", "brass", "amber", "copper"],
]

function dome({ local, params: { r, hub, rise, rays, tone } }: Sample) {
  const [u, y, v] = local.map(Math.floor),
    x = Math.abs(u),
    z = Math.abs(v)
  const d = Math.hypot(x, z),
    ring = Math.round(d),
    b = Math.min(x, z)
  if (ring > r) return
  const [tile, frame, glass, inlay] = panes[tone]
  const phase = Math.atan2(u, v) * rays * 0.5
  const rib = (Math.abs(Math.sin(phase)) * 2 * d) / rays
  if (ring <= hub) {
    if (y < 3) {
      if (ring < hub - 1) return
      if (!y) return !b ? "lamp" : "steel"
      if (ring === hub) return y === 1 ? "shell" : inlay
      return y === 1 ? frame : glass
    }
    const top = 3 + Math.round(rise * (1 - Math.pow(Math.min(1, d / hub), 1.6)))
    if (y > top) {
      if (ring === 0 && y === top + 2) return "beacon"
      if (ring <= 1 && y === top + 1) return inlay
      return
    }
    if (y < top - 2) return
    if (!ring) return "lamp"
    if (ring === hub || rib < 0.56) return y === top ? tile : frame
    if (ring === hub - 1 || ring === 2) return tile
    return glass
  }
  // 两道石英弧带在四轴留断口，由低一层的连续玻璃花瓣相接。
  if (!y) return
  const rim = r - ring
  if (rim <= 1) {
    if (b < Math.max(1, Math.round(r / 8))) return
    if (y === 2) return rim === 1 ? "steel" : undefined
    if (y === 3) return rib < 0.8 ? inlay : "shell"
    if (y === 4 && rim === 0) return rib < 0.8 ? inlay : "half"
    return
  }
  if (y === 1 && rib < 0.75) return rim === 2 ? "lamp" : frame
  if (y === 2) {
    if (rim === 2) return "shell"
    if (rib < 0.65) return "steel"
    if (ring === hub + 1) return "lamp"
    return glass
  }
  if (y === 3) {
    if (rim === 2 || ring === hub + 1) return rib < 0.6 ? "shell" : inlay
    if (rib < 0.65) return "half"
    const center = (r + hub - 1) / 2
    return Math.abs(d - center) < 0.7 + 0.35 * Math.cos(phase * 2) ? "clear" : glass
  }
}
export default defineBuilding({
  namespace: "shared-metro-halo",
  name: "水镜 · 悬环采光顶",
  environment: "ink",
  params: defaults,
  palette: {
    lilac: { name: "浅紫肋", color: "#766479", java: "minecraft:light_blue_terracotta" },
    indigo: { name: "靛蓝", color: "#392e57", java: "minecraft:blue_terracotta" },
    water: {
      name: "水镜",
      color: "#6cbeea",
      java: "minecraft:light_blue_stained_glass",
      pattern: "glass",
      opacity: 0.52,
    },
    blue: { name: "孔雀蓝", color: "#1798bc", java: "minecraft:cyan_concrete" },
    ruby: { name: "绯红", color: "#b42e34", java: "minecraft:red_concrete" },
    wine: { name: "酱色", color: "#8d4f43", java: "minecraft:brown_terracotta" },
    pink: {
      name: "粉晶",
      color: "#db8e99",
      java: "minecraft:pink_stained_glass",
      pattern: "glass",
      opacity: 0.52,
    },
    rose: { name: "蔷薇", color: "#dd8899", java: "minecraft:pink_terracotta" },
    sun: { name: "暖日", color: "#e7b245", java: "minecraft:yellow_concrete" },
    brass: { name: "黄铜", color: "#b9762e", java: "minecraft:yellow_terracotta" },
    amber: {
      name: "琥珀",
      color: "#e09c4c",
      java: "minecraft:orange_stained_glass",
      pattern: "glass",
      opacity: 0.52,
    },
    copper: { name: "赤铜", color: "#d2906e", java: "minecraft:waxed_cut_copper" },
    clear: {
      name: "水晶",
      color: "#e7eef1",
      java: "minecraft:white_stained_glass",
      pattern: "glass",
      opacity: 0.52,
    },
    lamp: { name: "海灯", color: "#ccfff6", java: "minecraft:sea_lantern", glow: 0.8 },
    beacon: { name: "塔尖", color: "#a2ffff", java: "minecraft:beacon", glow: 0.8 },
    steel: { name: "基座", color: "#8d9192", java: "minecraft:smooth_stone" },
    shell: { name: "弧带", color: "#eeece4", java: "minecraft:quartz_block" },
    half: { name: "石英肋", color: "#eae8e0", java: "minecraft:quartz_slab", shape: "slab" },
  },
  cameras: [
    {
      id: "front",
      name: "悬环与采光顶",
      eye: [-33, 42, 64],
      target: [0.5, 4, 0.5],
      ortho: 32,
      fov: 42,
      rect: [0, 0, 1, 1],
    },
  ],
  fills: { dome: { name: "悬环与采光顶", preview: "water", apply: dome } },
  build({ params }) {
    const p = haloPlan(params)
    return [
      {
        id: "skylight",
        kind: "box",
        fill: "dome",
        params: p,
        size: [p.diameter, p.height, p.diameter],
        center: [0.5, p.height / 2, 0.5],
      },
    ]
  },
})
