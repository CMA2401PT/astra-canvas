import { defineBuilding, type Node, type Sample } from "astra-canvas"

// 《光与影的城堡》B1 门面沿 Z，中心 z=334，正反面以 x=65 对称。
// 改为沿 X 排布。门座雕刻随塔高缩放，单独调净跨只移动两侧门座、延长喙尖。
const defaults = { span: 43, height: 121, shadow: 0, pendant: 1 }
export function lumePlan(p: Partial<typeof defaults> = {}) {
  const height = Math.max(61, Math.min(181, Math.round(p.height ?? defaults.height)))
  const scale = (height - 1) / 120
  const gap = Math.max(8, Math.min(48, Math.round(((p.span ?? defaults.span) - 1) / 2)))
  const span = 2 * gap + 1
  const width = span + 2 * Math.round(45 * scale)
  return { span, height, width, depth: 2 * Math.round(10 * scale) + 1, gap, scale }
}

// 正八边形窗、圆玺与宝石共用一个削角半径。
function oct(a: number, b: number) {
  return Math.max(Math.abs(a), Math.abs(b), (Math.abs(a) + Math.abs(b)) * Math.SQRT1_2)
}
type Relief = readonly [depth: number, red?: boolean]
function plinth(u: number, y: number, flute: boolean): Relief | undefined {
  if (y < 23) {
    const d = oct(u - 23, y - 11)
    if (d < 10) return
    if (d < 14) return [d < 12 ? 8 : 7]
    if (y < 3) return [8, Math.floor(u / 2) % 2 === 0]
    const end = Math.min(u, 44 - u)
    if (y < 14 && end < 9)
      return [end < 1 ? 6 : 7, end > 1 && end < 7 && (Math.abs(end - 4) < 0.9 || Math.round(y) % 4 === 0)]
    return [y >= 20 ? 7 : Math.floor(y + end * 0.4) % 4 < 2 ? 6 : 5]
  }
  // 尖齿下垂的额枋，交错凹入的陶片在两面都可见。
  if (y < 35) {
    const tooth = Math.abs((u % 4) - 2),
      buttress = Math.abs(u - 22)
    if (buttress <= 2) return [9 - buttress * 0.5]
    if (y > 30 && y < 33) return [Math.abs(buttress - 7) < 2 ? 9 : 8]
    return [y >= 32 || tooth > 1 ? 8 : 7, y < 28 ? tooth < 1.1 : y >= 33 && flute]
  }
  if (y < 57) {
    if (u < 6 || u > 43) return
    if (y < 45) {
      const arch = oct(u - 33, y - 39)
      if (arch < 4.8) return
      if (arch < 6) return [8]
      if (u < 22 && y < 39) return [8, flute]
      const notch = oct(u - 17, y - 40)
      if (notch < 3) return [notch < 1 ? 6 : 4]
      return [notch < 5 ? 7 : 6]
    }
    // 外廊五颗玺由大到小，第一颗中心距内边 10 格，雕面从 7 格凸到 10 格。
    const n = Math.max(0, Math.min(4, Math.round((u - 10) / 7.5)))
    const r = 4 - n * 0.55,
      d = oct(u - 10 - n * 7.5, y - 50)
    if (d <= r) return [10 - n * 0.45, d < r * 0.5]
    if (y > 54) return [7, flute]
    if (y < 47) return [Math.round(u / 2) % 2 ? 8 : 7]
    return [d <= r + 1.4 ? 8 : 7]
  }
  if (y <= 73) {
    if (u > 39 && u < 43 && y < 62) return [62 - y + 2, y < 59]
    const d = oct(u - 17, y - 64)
    if (d <= 6) return [d < 4.6 ? 8 : 7, d >= 1.2 && d < 3.1]
    if (Math.abs(u - 17) > 9 + Math.max(0, y - 67)) return
    return [y < 59 || y > 70 ? 7 : 6 - Math.abs(u - 17) * 0.24]
  }
  if (y < 90) {
    const dx = Math.abs(u - 19)
    const fan = dx * 0.47 + Math.abs(y - 79)
    if (u < 2 || u > 35 - Math.max(0, y - 82) || fan > 12.5) return
    const relief = fan < 5.7 && y > 77 && flute
    return [fan < 7 ? 8 : fan < 9 ? 7 : Math.max(3, 16 - fan), relief]
  }
}

// 两道曲线限定回钩的内轮廓与拱背。脊线层层偏移，越向中心越薄。
function beak(x: number, u: number, y: number, start: number): Relief | undefined {
  const t = Math.max(0, (y - 94) / 26)
  const inside = start * Math.max(0, 1 - 1.25 * t ** 3.3) + Math.max(0, 94 - y) * 0.55
  const back = start + 14 + 5 * Math.max(0, 1 - Math.abs(y - 104) / 7) - Math.min(19, start + 9) * t ** 8
  if (x < inside || x > back) return
  const fold = y - 0.82 * Math.abs(u - 5)
  const rib = Math.abs((fold % 5) - 2.5) < 1
  const edge = Math.min(x - inside, back - x)
  const depth = Math.min(7, 1.5 + edge, 2.5 + (120 - y) * 1.3, 1 + x * 0.52)
  const inlay = y < 94 && Math.abs(fold - 85) < 1.1 && edge > 2.4
  return [Math.max(1, depth - (rib ? 0 : 1)), inlay || x < 1.5]
}

function stone({ local: [X, Y, Z], params: { scale, gap, shadow }, random }: Sample) {
  const x = Math.abs(Math.floor(X)),
    z = Math.abs(Math.floor(Z)),
    h = Math.floor(Y)
  const u = (x - gap - 1) / scale,
    y = h / scale
  const profile = y >= 84 ? beak(x / scale, u, y, (gap + 1) / scale) : undefined
  // 小门按实际格数重新排窗棂，不按比例抽样细条纹。
  const section = profile ?? (u >= 0 ? plinth(u, y, (x - gap) % 2 === 0) : undefined)
  if (!section) {
    // 侧窗十字铁栅与中心光点。
    if (!z && u >= 0 && oct(u - 23, y - 11) < 10) {
      const dx = x - gap - 1 - Math.round(23 * scale),
        dy = h - Math.round(11 * scale)
      if (!dx && !dy) return "glow"
      if (!dx || !dy) return "iron"
    }
    return
  }
  const [depth, red] = section
  const face = Math.round(depth * scale) - (red && depth > 3 ? 1 : 0)
  if (z > face) return
  if (red && z === face) return "clay"
  if (y > 115 && x === 2 && z === face) return "glow"
  if (!profile && y < 57) {
    // 门座的端面也切进竖槽，转角处的石带延续到侧面。
    const end = y < 35 ? Math.min(u, 44 - u) : Math.min(u - 6, 43 - u)
    if (end < 1.4 && Math.abs(z / scale - 3) < 1.1 && y % 11 > 3) return
    if (end < 2.5 && z <= scale && y % 11 > 4) return "clay"
  }
  if (shadow) {
    const p = random()
    return p < 0.27 ? "basalt" : p < 0.54 ? "slate" : p < 0.83 ? "crack" : "ash"
  }
  return z === face && depth >= 8 ? "pale" : "stone"
}

function pendant({ local: [X, Y, Z], params: { scale } }: Sample) {
  const x = Math.abs(Math.floor(X)),
    z = Math.abs(Math.floor(Z)),
    y = Math.floor(Y)
  const r = Math.max(3, Math.round(5 * scale))
  const d = Math.max(oct(x, z), 0.64 * (x + z) + 0.68 * Math.abs(y), 0.75 * Math.abs(y))
  if (d <= r + 0.5) {
    if (d > r - 0.65) return "blue"
    if (d >= r - 1.7) return "frost"
    if (d < r * 0.62 || (!x && !z)) return "glow"
    return
  }
  if (x || z) return
  if (y < 0) return "ice"
  return y % 8 ? "chain" : "ice"
}

export default defineBuilding({
  name: "辉影 · 悬晶鹰喙门",
  params: defaults,
  environment: "ink",
  cameras: [
    {
      id: "gate",
      name: "门楼",
      eye: [74, 115, 228],
      target: [0, 61, 0],
      ortho: 145,
      fov: 30,
      rect: [0, 0, 0.68, 1],
    },
    {
      id: "detail",
      name: "石刻",
      eye: [-60, 61, 180],
      target: [0, 36, 0],
      ortho: 86,
      fov: 30,
      rect: [0.68, 0, 0.32, 1],
    },
  ],
  palette: {
    pale: { name: "浅雕面", color: "#b6b6b4", pattern: "grain" },
    stone: { name: "安山岩", color: "#95999b", pattern: "grain" },
    clay: { name: "嵌红陶", color: "#9c3f31", pattern: "grain" },
    crack: { name: "裂纹深板岩", color: "#504e56", pattern: "brick" },
    ash: { name: "墨岩", color: "#353339", pattern: "grain" },
    glow: { name: "晶核", color: "#ffdd98", glow: 0.85 },
    frost: { name: "霜晶", color: "#c1e8ff", pattern: "glass", opacity: 0.55 },
    blue: { name: "冰晶", color: "#6cbdec", pattern: "glass", opacity: 0.52 },
    ice: { name: "晶锥", color: "#8ad2ed", shape: "fence" },
    chain: { name: "吊链", color: "#535766", shape: "fence" },
    iron: { name: "铁窗", color: "#858b90", shape: "fence" },
  },
  fills: {
    lightGate: { name: "明门石刻", preview: "stone", apply: stone },
    darkGate: { name: "影门石刻", preview: "ash", apply: stone },
    crystal: { name: "吊坠", preview: "blue", apply: pendant },
  },
  build({ params }) {
    const { width, depth, height, scale, gap } = lumePlan(params)
    const parts: Node[] = []
    const fill = params.shadow ? "darkGate" : "lightGate"
    const cut = Math.ceil(84 * scale)
    const data = { scale, gap, shadow: params.shadow }
    const wall = (width - 2 * gap - 1) / 2
    for (const s of [-1, 1])
      parts.push({
        id: s < 0 ? "west" : "east",
        kind: "box",
        fill,
        params: data,
        center: [0.5 + s * (gap + 0.5 + wall / 2), cut / 2, 0.5],
        size: [wall, cut, depth],
      })
    parts.push({
      id: "arch",
      kind: "box",
      fill,
      params: data,
      center: [0.5, (cut + height) / 2, 0.5],
      size: [width, height - cut, depth],
    })
    if (params.pendant) {
      const center = Math.round(51 * scale),
        radius = Math.max(3, Math.round(5 * scale)),
        bottom = -2 * radius
      const end = height - center - 1
      parts.push({
        id: "pendant",
        kind: "box",
        fill: "crystal",
        params: { scale },
        transform: { translate: [0, center, 0] },
        center: [0.5, (bottom + end) / 2, 0.5],
        size: [2 * radius + 1, end - bottom, 2 * radius + 1],
      })
    }
    return parts
  },
})
