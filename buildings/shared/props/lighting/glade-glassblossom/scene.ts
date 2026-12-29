import { defineBuilding, type Sample, type Node } from "astra-canvas"

// 天空之境BYmccaca B24 全件 15×19×14，取 Z=7 枝干纵剖
// X=8、Z=7 的五格桦木座从 Y=0 起，细橡木栅过渡到金合欢树枝。粉白两色玻璃分布在 Y=11–18，形成透光花冠。
const defaults = { stem: 11, petal: 3, reach: 5, full: 0, tone: 0 }
const limit = (v: number, min: number, max: number) => Math.max(min, Math.min(max, Math.round(v)))
export function blossomPlan(options: Partial<typeof defaults> = {}) {
  const p = { ...defaults, ...options }
  const stem = limit(p.stem, 6, 20),
    petal = limit(p.petal, 2, 5)
  const reach = limit(p.reach, petal + 1, 13),
    width = 2 * (reach + petal) + 1
  const crown = stem + petal + 1
  return {
    stem,
    petal,
    reach,
    width,
    depth: width,
    height: crown + Math.floor(petal * 0.65) + 1,
    crown,
    tone: limit(p.tone, 0, 2),
    full: +!!p.full,
  }
}

function form({ local, params: p }: Sample) {
  const [x, y, z] = local.map(Math.floor)
  const { stem, crown, tone } = p
  if (!p.flower) {
    const d = Math.abs(x) + Math.abs(z),
      outer = Math.max(Math.abs(x), Math.abs(z))
    if (y === 0 && d <= 3) return "foot"
    if (y === 1 && outer < 2) return "plank"
    if (y === 2 && d <= 3) return outer === 2 || d > 1 ? "bronze" : "plank"
    if (!d && y < crown) return y === Math.floor(stem * 0.55) ? "bronze" : "trunk"
    if (y === 3 && d === 1) return "leaf"
    return
  }
  // 每条小枝止于灯芯。末端花瓣上扬，白边紧贴彩色玻璃。
  const { dx, dz, dy, start, r } = p
  const u = Math.abs(x - dx),
    v = Math.abs(z - dz),
    h = y - start - dy
  const radial = Math.hypot(u, v)
  if (radial < r + 0.2 && Math.min(u, v) <= r * 0.55) {
    const top = Math.floor(Math.max(u, v) * 0.65)
    if (!u && !v && h === 0) return tone === 1 ? "pearl" : "bud"
    if (radial <= 1 && h === 1) return "stamen"
    if (h === top || h === top - 1) {
      if (h < 0 && radial <= 1) return "leaf"
      if (Math.max(u, v) === r || (h < top && Math.min(u, v) > 0)) return "white"
      return ["pink", "aqua", "amber"][tone]
    }
  }
  if ((dx === 0 || dz === 0) && (dx || dz) && !u && !v && h < -1 && h >= -4)
    return h === -4 ? "drop" : "chain"
  if (y < start) return
  const q = Math.max(0, Math.min(1, (x * dx + (y - start) * dy + z * dz) / (dx * dx + dy * dy + dz * dz)))
  if (Math.hypot(x - dx * q, y - start - dy * q, z - dz * q) < 0.95) return q < 0.52 ? "trunk" : "tip"
}
export default defineBuilding({
  name: "云樱 · 琉璃花灯",
  namespace: "shared-glade-glassblossom",
  params: defaults,
  normalize(params) {
    const { stem, petal, reach, full, tone } = blossomPlan(params)
    return { stem, petal, reach, full, tone }
  },
  environment: "ink",
  cameras: [
    {
      id: "front",
      name: "正面",
      eye: [32, 48, 70],
      target: [0, 9, 0],
      ortho: 28,
      fov: 42,
      rect: [0, 0, 0.7, 1],
    },
    {
      id: "side",
      name: "侧面",
      eye: [-70, 126, -35],
      target: [0, 9, 0],
      ortho: 35,
      fov: 42,
      rect: [0.7, 0, 0.3, 1],
    },
  ],
  palette: {
    trunk: { name: "金合欢", color: "#ea7842" },
    plank: { name: "桦木花器", color: "#e3ca88" },
    bronze: { name: "铜环", color: "#bf6840" },
    foot: { name: "底圈", color: "#574032" },
    tip: { name: "嫩枝", color: "#764c34", shape: "fence" },
    bud: { name: "花心", color: "#fff6cf", glow: 0.5 },
    stamen: { name: "灯蕊", color: "#f5bd42" },
    white: { name: "白玻璃", color: "#efedee" },
    pink: { name: "粉玻璃", color: "#f483aa" },
    pearl: { name: "珍珠", color: "#f8e9dd", glow: 0.5 },
    aqua: { name: "蓝玻璃", color: "#51bedc" },
    amber: { name: "橘玻璃", color: "#f79832" },
    leaf: { name: "花萼", color: "#7cb76b", pattern: "leaf" },
    drop: { name: "明珠", color: "#ffbb61", glow: 0.5 },
    chain: { name: "坠链", color: "#a96b44", shape: "fence" },
  },
  fills: { shape: { name: "花器、枝梢与玻璃瓣", preview: "trunk", apply: form } },
  build({ params }) {
    const p = blossomPlan(params),
      { stem, reach, petal, crown } = p
    const nodes: Node[] = [
      {
        id: "base",
        kind: "box",
        fill: "shape",
        params: p,
        center: [0.5, crown / 2, 0.5],
        size: [5, crown, 5],
      },
    ]
    function flower(id: string, dx: number, dz: number, top: number, r: number) {
      const start = stem - 3,
        dy = top - start
      const low = Math.min(start, top - 4),
        h = top + Math.floor(r * 0.65) + 1 - low
      nodes.push({
        id,
        kind: "box",
        fill: "shape",
        params: { ...p, flower: 1, start, dx, dz, dy, r },
        size: [Math.abs(dx) + 2 * r + 1, h, Math.abs(dz) + 2 * r + 1],
        center: [(dx + 1) / 2, low + h / 2, (dz + 1) / 2],
      })
    }
    flower("main", 0, 0, crown, petal)
    for (const side of [-1, 1]) {
      flower("x" + side, side * reach, 0, stem + 1, petal)
      flower("z" + side, 0, side * reach, stem, petal)
      if (p.full) {
        const diag = Math.round(reach * 0.76)
        for (const k of [-1, 1])
          flower("t" + side + "-" + k, side * diag, k * diag, stem - 1, Math.max(2, petal - 1))
      }
    }
    return nodes
  },
})
