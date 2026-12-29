import { defineBuilding, type Sample } from "astra-canvas"

// 君士坦丁岛-万圣节大厅 B1 局部 X=24–38、Y=51–71、Z=10–22，中心轴 X=31、Z=16
// Y=63 的四向木山尖伸至 X=26、36 和 Z=11、21。Y=69 地狱砖叠环的轴距收至三格，顶部两层又换成深色橡木。
const defaults = { radius: 5, wall: 6, curl: 0, tone: 0 }
const limit = (v: number, min: number, max: number) => Math.min(max, Math.max(min, Math.round(v)))
export function spirePlan(options: Partial<typeof defaults> = {}) {
  const p = { ...defaults, ...options },
    r = limit(p.radius, 5, 10),
    wall = limit(p.wall, 5, 13)
  const a = r - 2,
    base = r - 1,
    neck = Math.round(r * 0.42),
    peak = wall + 2 * a
  const rim = peak + 5,
    curl = p.curl ? r + 4 : 0,
    width = 2 * r + 1
  return {
    a,
    r,
    base,
    neck,
    wall,
    peak,
    rim,
    curl,
    tone: +!!p.tone,
    width,
    depth: width,
    height: rim + (curl ? curl + 3 : 3),
  }
}

function form({ local, params: p }: Sample) {
  const [x, y, z] = local.map(Math.floor)
  const { a, r, wall, neck, peak, base, rim, curl, tone } = p
  const d = Math.max(Math.abs(x), Math.abs(z)),
    side = Math.min(Math.abs(x), Math.abs(z))
  const brick = tone ? "white" : "brick",
    timber = tone ? "slate" : "frame",
    slope = tone ? "copper" : "oak"
  const eave = tone ? "eave" : "edge",
    bracket = tone ? "molding" : "shade",
    light = tone ? "pearl" : "glow",
    glass = tone ? "aqua" : "fire"
  // 最后几圈的圆心逐步偏移，尖刹随最后一圈一起落位。
  if (y >= rim) {
    if (!curl) {
      if (y === rim) return d <= neck + 1 && side < neck ? brick : undefined
      if (d <= neck && side < neck) return y === rim + 2 ? eave : slope
      return
    }
    const t = Math.min(1, (y - rim) / curl),
      shift = Math.round(0.55 * r * t * t)
    const rho = Math.hypot(x - shift, z),
      reach = Math.round((neck + 1) * (1 - t) ** 1.45)
    if (!reach && y <= rim + curl && !z && x === Math.round(0.55 * r * (t - 1 / curl) ** 2)) return slope
    if (rho > reach + 0.25) return
    if (y === rim + curl + 2) return "rod"
    if (y >= rim + curl) return "gold"
    if (y === rim || y === rim + 1) return rho >= reach - 0.7 ? "metal" : brick
    return y % 4 === 1 ? brick : slope
  }
  if (!y && d <= base && side < base) return brick
  if (y === 1 && d <= base) return side < base ? "joint" : undefined
  // 四个坡尖共用同一条阶梯剖面，外缘以半砖压住深色斜脊。
  const top = peak - 2 * side
  if (d >= a && side <= a) {
    if (y === top + 1) return d === r ? eave : slope
    if (y >= top - 1 && y <= top) return y === top - 1 && d === r ? bracket : slope
  }
  if (y <= wall + 2 && side >= a - 1 && d <= base && side < base) {
    if (y === wall + 2 && d === base) return "metal"
    if (y === wall + 1 && d === base && side === a) return "gold"
    if (y === wall + 1 || y === 3) return "joint"
    return brick
  }
  if (y <= peak && d <= a) {
    if (y > wall + 2 && d > neck) {
      if (y > top + 1) return
      if (y >= top - 1) return slope
    }
    if (d === a) {
      if (side >= a - 1 || y >= top - 2 || y === 2) return timber
      if (y === wall - 1 || (!side && a > 3)) return "metal"
      return glass
    }
    if (d === a - 1) return y > wall + 2 && side >= neck ? (y === peak ? "metal" : timber) : light
    return brick
  }
  if (y <= peak || d > neck) return
  if (y === peak + 1 || y === rim - 1) return brick
  if (d < neck) return light
  return side >= neck - 1 ? timber : glass
}
export default defineBuilding({
  name: "鸦阁 · 四尖拱塔冠",
  namespace: "shared-glade-spire",
  params: defaults,
  environment: "ink",
  cameras: [
    {
      id: "front",
      name: "正面",
      eye: [48, 33.5, 70],
      target: [0, 10.5, 0],
      ortho: 27,
      fov: 42,
      rect: [0, 0, 0.7, 1],
    },
    {
      id: "side",
      name: "侧面",
      eye: [-70, 79.5, -35],
      target: [0, 10.5, 0],
      ortho: 34,
      fov: 42,
      rect: [0.7, 0, 0.3, 1],
    },
  ],
  palette: {
    brick: { name: "烧砖", color: "#402434" },
    oak: { name: "深橡檐", color: "#714326" },
    edge: { name: "檐角", color: "#714326", shape: "slab" },
    shade: { name: "檐托", color: "#593526", shape: "slab" },
    frame: { name: "竖木", color: "#542f20" },
    joint: { name: "束环", color: "#996d53" },
    metal: { name: "铜扣", color: "#bc7752" },
    fire: { name: "琥珀", color: "#ff993d" },
    glow: { name: "烛芯", color: "#fbe5a6", glow: 0.5 },
    white: { name: "石灰墙", color: "#d8d4cb" },
    slate: { name: "灰柱", color: "#494b4f" },
    aqua: { name: "冰晶", color: "#8fe8f7" },
    copper: { name: "绿铜", color: "#4c9987" },
    pearl: { name: "冷芯", color: "#b7ffff", glow: 0.5 },
    molding: { name: "铜托", color: "#4d8676", shape: "slab" },
    eave: { name: "铜檐", color: "#559788", shape: "slab" },
    gold: { name: "流金", color: "#f9d448" },
    rod: { name: "金针", color: "#ebc15e" },
  },
  fills: { shape: { name: "四面尖拱、采光口和弯塔刹", preview: "brick", apply: form } },
  build({ params }) {
    const p = spirePlan(params),
      { width, height, depth } = p
    return [
      {
        id: "spire",
        kind: "box",
        params: p,
        fill: "shape",
        size: [width, height, depth],
        center: [0.5, height / 2, 0.5],
      },
    ]
  },
})
