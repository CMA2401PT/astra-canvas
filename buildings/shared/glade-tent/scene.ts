import { defineBuilding, type Sample } from "astra-canvas"

// natural-studio-2022-森林-RPGC B1 全件 11×9×9，取 X=5 脊线和 Y=2、5 横剖
// 两根云杉栅杆在 X=5、Z=2 和 7。帐面用了红、棕、灰羊毛各 54、50、39 格，斜边还压着九段激活铁轨，门边摆着花盆与锅。
const defaults = { width: 11, bays: 1, rise: 8, tone: 0, porch: 0 }
const limit = (v: number, l: number, h: number) => Math.max(l, Math.min(h, Math.round(v)))
export function tentPlan(options: Partial<typeof defaults> = {}) {
  const p = { ...defaults, ...options },
    a = limit((p.width - 1) / 2, 5, 11)
  const b = limit(p.bays, 1, 5) * 3,
    rise = limit(p.rise, 7, 16)
  const front = b + (p.porch ? 5 : 1)
  return {
    a,
    b,
    rise,
    tone: limit(p.tone, 0, 2),
    front,
    width: 2 * a + 5,
    depth: b + front + 2,
    height: rise + 1,
  }
}

function form({ local, params: p }: Sample) {
  const [u, y, z] = local.map(Math.floor),
    x = Math.abs(u)
  const { a, b, front, rise, tone } = p
  const cloth = ["red", "green", "white"][tone],
    patch = ["brown", "dark", "blue"][tone]
  const seam = tone === 2 ? "blue" : "gray",
    stripe = tone === 0 ? "gold" : "white"
  if (!y) {
    if (x <= a && z >= -b && z <= b) return x === a ? "bar" : x === 1 ? "rug" : "oak"
    if (z > b && x <= 3) return x === 3 ? "trim" : "oak"
    if (x > a && Math.abs(z) <= b && (z + b) % 6 === 0) return "plate"
    return
  }
  if (z > b) {
    if (z === b + 1 && !x && y === rise) return "tip"
    if (z === b + 1 && x === 2 && (y === 3 || y === 4)) return y === 4 ? "bar" : "light"
    if (z === b + 1 && x === 3 && y === 1) return u > 0 ? "crate" : "pot"
    if (z === b + 1 && u === 3 && y === 2) return "herb"
    if (front > b + 1) {
      if (z === front && x === 3 && y <= 4) return "pole"
      if (z === front && x === 2 && y === 4) return "light"
      if (x <= 3 && y === 5) return z === front ? "bar" : x === 2 ? stripe : cloth
      if (z === front && x <= 1 && y === 4) return x ? patch : stripe
    }
    return
  }
  if (z === -b - 1) return !x && y === rise ? "tip" : undefined
  const step = (z + b) % 6,
    sewn = !step
  if (x > a) {
    if (sewn && x === a + 1 && y === 1) return "cord"
    if (sewn && x === a + 2 && y <= 2) return "pole"
    return
  }
  // 帐杆之间收腰。用相邻两列的脊高包住斜边，布面没有漏格。
  const peak = rise - Number(step >= 2 && step <= 4)
  const height = (d: number) => 1 + Math.round((peak - 1) * (1 - (d / a) ** 0.85))
  const top = height(x),
    low = height(Math.min(x + 1, a))
  if (y === top + 1 && sewn && x > 0 && top < rise && Math.abs(z) < b)
    return height(x - 1) > top ? (u > 0 ? "laceR" : "laceL") : "lace"
  if (y > top) return
  if (!x && y === top) return sewn ? "tip" : "bar"
  if (z === b && x === 2 && y < top) return "bar"
  if (y >= low) {
    if (sewn || x === a) return z === b && y < top ? (x === 1 ? patch : cloth) : seam
    if (Math.abs(step - 3) + Math.abs(x - Math.round(a * 0.5)) === 2) return stripe
    if (x === 1 || x === a - 1 || step === 3) return patch
    return cloth
  }
  if (z === -b) return !x ? "pole" : x % 3 ? cloth : patch
  if (z === b) {
    if (x > 2 || y >= 5) return y === 4 ? stripe : (x + y) % 4 ? patch : cloth
    if (y === 4) return "bar"
    return
  }
  if (sewn && x === 2) {
    if (y === 3) return "light"
    if (y > 3) return "pole"
  }
  if (x <= 1) return
  if (!sewn && x === 2 && y === 1) return step === 1 ? "pillow" : "sheet"
  if (sewn && x === 2 && y === 1) return "crate"
}
export default defineBuilding({
  name: "鹿径 · 拼布营帐",
  namespace: "shared-glade-tent",
  params: defaults,
  environment: "ink",
  cameras: [
    {
      id: "front",
      name: "正面",
      eye: [36, 33, 70],
      target: [0, 5, 0],
      ortho: 17,
      fov: 42,
      rect: [0, 0, 0.7, 1],
    },
    {
      id: "side",
      name: "侧面",
      eye: [-70, 89, -35],
      target: [0, 5, 0],
      ortho: 21,
      fov: 42,
      rect: [0.7, 0, 0.3, 1],
    },
  ],
  palette: {
    red: { name: "红呢", color: "#b82922" },
    brown: { name: "棕呢", color: "#754f31" },
    gray: { name: "灰呢", color: "#3e4146" },
    white: { name: "白缝", color: "#e8e4d8" },
    gold: { name: "金缝", color: "#f7bd42" },
    green: { name: "松绿", color: "#556f2e" },
    dark: { name: "深青", color: "#19424c" },
    blue: { name: "藏蓝", color: "#345fa1" },
    pole: { name: "云杉杆", color: "#755535", shape: "fence" },
    bar: { name: "横木", color: "#57402b" },
    tip: { name: "桩帽", color: "#ac7642" },
    oak: { name: "栈板", color: "#b98858" },
    trim: { name: "栈边", color: "#78593d", shape: "slab" },
    sheet: { name: "床单", color: "#756b56", shape: "slab" },
    pillow: { name: "枕头", color: "#edebdf", shape: "slab" },
    crate: { name: "储物箱", color: "#99653f" },
    pot: { name: "汤锅", color: "#524a44" },
    herb: { name: "野花", color: "#e389be", shape: "flower" },
    light: { name: "油灯", color: "#f6a339", glow: 0.5 },
    cord: { name: "拉索", color: "#b5ab96", shape: "fence" },
    rug: { name: "地垫", color: "#884e31" },
    plate: { name: "扣板", color: "#794826", shape: "slab" },
    laceL: { name: "斜扣左", color: "#b28755" },
    laceR: { name: "斜扣右", color: "#b28755" },
    lace: { name: "平扣", color: "#b28755" },
  },
  fills: { shape: { name: "布缝与门篷", preview: "red", apply: form } },
  build({ params }) {
    const p = tentPlan(params),
      { width, height, depth } = p
    return [
      {
        id: "tent",
        kind: "box",
        params: p,
        fill: "shape",
        size: [width, height, depth],
        center: [0.5, height / 2, (p.front - p.b) / 2],
      },
    ]
  },
})
