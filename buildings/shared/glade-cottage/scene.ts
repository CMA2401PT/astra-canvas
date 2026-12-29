import { defineBuilding, type Sample } from "astra-canvas"

// 原版生存区域1000x1000 B1 全件 9×7×7，取 Y=1–4 层木柱与门廊
// 四根原木落在 X=1、6 和 Z=1、5，首层从柱轴多挑两格。楼梯斜边包住 Y=4 平顶，窗下有工作台、炼药锅与红蘑菇盆。
const defaults = { width: 9, depth: 7, stilts: 2, pitch: 1, tone: 0 }
const limit = (v: number, a: number, b: number) => Math.max(a, Math.min(b, Math.round(v)))
export function cottagePlan(options: Partial<typeof defaults> = {}) {
  const p = { ...defaults, ...options }
  const a = limit((p.width - 1) / 2, 3, 8),
    b = limit((p.depth - 1) / 2, 2, 8)
  const stilts = limit(p.stilts, 1, 8),
    pitch = limit(p.pitch, 0, 2),
    roof = stilts + 4
  return {
    a,
    b,
    roof,
    stilts,
    pitch,
    front: b + 2,
    tone: +!!p.tone,
    width: 2 * a + 3,
    depth: 2 * b + 4,
    height: roof + pitch + 4,
  }
}

function form({ local, params: p }: Sample) {
  const [u, y, z] = local.map(Math.floor)
  const x = Math.abs(u),
    v = Math.abs(z)
  const { a, b, roof, front, pitch, tone, stilts } = p
  const edge = Math.min(a - x, b - v),
    h = y - stilts
  const post = (x === a && (v === b || (z === 0 && b > 4))) || (v === b && a > 5 && x === 3)
  const wall = tone ? "birch" : "plank"
  if (h < 0) {
    if (post || (x === a - 1 && z === front)) return !y ? "slate" : "post"
    if (h === -1 && x < a && (v === b || z === front)) return x >= a - 2 ? "beam" : "brace"
    return
  }
  if (!h && x <= a && z >= -b) return edge === 0 || z === front || x === a ? "beam" : "board"
  // 炉灶贯穿屋顶。矮墙上仍保留一格完整窗台。
  if (u === 1 - a && z === 1 - b && h > 0) return h === 1 ? "kiln" : y === p.height - 1 ? "cap" : "stack"
  if (y >= roof) {
    if (z > b + 1) return
    const d = edge + 1,
      top = roof + Math.min(d, pitch)
    if (y < top) return y === roof ? "beam" : wall
    if (y === top) return d <= pitch ? (tone ? "copper" : "trim") : "moss"
    if (y === top + 1 && d > pitch) {
      if ((x + v * 3 + Math.abs(u + z)) % 5 === 1) return "leaf"
      if ((x * 3 + v) % 4 === 0) return u < 0 ? "herb" : "bloom"
    }
    return
  }
  if (post) return "post"
  if (z === b && x <= 1) return h === 3 ? "beam" : undefined
  if (!edge) {
    if (h === 1 || h === 3) return wall
    if ((x === a && v % 4 === 2) || (v === b && x % 4 === 2)) return "post"
    if ((v === b && x === a - 1) || (x === a && v === b - 1)) return wall
    return "pane"
  }
  if (edge > 0) {
    if (z === 1 - b && u === 2 - a) return h === 1 ? "work" : h === 2 ? "pot" : undefined
    if (z === 1 - b && u === a - 1 && h === 1) return "boil"
    if (u === a - 1 && z < 1 && z !== 1 - b && h <= 2) return "shelf"
    return
  }
  if (z > b && x <= a) {
    if (x === a - 1) {
      if (h === 3) return "beam"
      if (z === front) return "fence"
      if (h === 2) return "light"
    }
    if (x === a && h === 1) return "crate"
    if (x === a && h === 2) return z === front ? "leaf" : "pot"
  }
  if (((x === a + 1 && v < b) || (z === -b - 1 && x < a)) && h === 1) return "sill"
  if (x === a + 1 && v < b && h === 2) {
    if (v === b - 1) return z < 0 ? "fern" : "leaf"
    if (z === 0) return "pot"
  }
  if (x === a + 1 && (v === b || z === 0) && h === 3) return "brace"
}
export default defineBuilding({
  name: "泽畔 · 药草小屋",
  namespace: "shared-glade-cottage",
  params: defaults,
  environment: "ink",
  cameras: [
    {
      id: "front",
      name: "正面",
      eye: [38, 43, 70],
      target: [0, 6, 0],
      ortho: 19,
      fov: 42,
      rect: [0, 0, 0.7, 1],
    },
    {
      id: "side",
      name: "侧面",
      eye: [-70, 117, -35],
      target: [0, 6, 0],
      ortho: 24,
      fov: 42,
      rect: [0.7, 0, 0.3, 1],
    },
  ],
  palette: {
    plank: { name: "云杉墙", color: "#88633f" },
    post: { name: "橡木柱", color: "#6c4c2f" },
    beam: { name: "深木梁", color: "#492b1b" },
    board: { name: "栈板", color: "#c69b5f" },
    sill: { name: "窗板", color: "#9d774d", shape: "slab" },
    fence: { name: "栏杆", color: "#a97c45", shape: "fence" },
    slate: { name: "石脚", color: "#777471" },
    light: { name: "舷灯", color: "#ffb25d", glow: 0.5 },
    trim: { name: "木檐", color: "#9a683e", shape: "slab" },
    copper: { name: "铜檐", color: "#438775", shape: "slab" },
    birch: { name: "桦木墙", color: "#ddca89" },
    pane: { name: "暖窗", color: "#ffd88f" },
    work: { name: "工作台", color: "#966839" },
    boil: { name: "铁锅", color: "#534f47" },
    pot: { name: "蘑菇盆", color: "#f24e42", shape: "flower" },
    shelf: { name: "草药柜", color: "#8a5930" },
    kiln: { name: "炉灶", color: "#686157" },
    stack: { name: "烟道", color: "#866646" },
    cap: { name: "烟帽", color: "#915a41", shape: "slab" },
    moss: { name: "苔床", color: "#729449" },
    leaf: { name: "杜鹃", color: "#688b38", pattern: "leaf" },
    herb: { name: "药花", color: "#e593ca", shape: "flower" },
    bloom: { name: "金盏花", color: "#ffc64e", shape: "flower" },
    fern: { name: "蕨苗", color: "#75a33a", shape: "flower" },
    brace: { name: "半木托", color: "#664224", shape: "slab" },
    crate: { name: "香草箱", color: "#c49059" },
  },
  fills: { shape: { name: "药圃木屋", preview: "plank", apply: form } },
  build({ params }) {
    const p = cottagePlan(params),
      { width, height, depth } = p
    return [
      {
        id: "cottage",
        kind: "box",
        params: p,
        fill: "shape",
        size: [width, height, depth],
        center: [0.5, height / 2, 1],
      },
    ]
  },
})
