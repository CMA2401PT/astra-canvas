import { defineBuilding, type Node, type Sample } from "astra-canvas"

// AngelSTv7 的高扬长羽、STv18 的扇形飞羽和翼门向前弯的覆羽。原点是两肩间的榫心。
// 每一行是单根羽片的起点、尖端、弓高、半宽。翼展和收翼时的前掠分别在 X、Z 上控制。
type Quill = [number, number, number, number, number, number]
const primary: Quill[][] = [
  [
    [27, 14, 69, 56, 11, 5],
    [29, 14, 79, 50, 10, 5],
    [30, 13, 83, 40, 9, 5],
    [30, 10, 83, 30, 8, 5],
    [29, 9, 80, 19, 6, 5],
    [26, 8, 74, 8, 3, 5],
    [29, 7, 70, -12, -2, 6],
    [29, 5, 65, -26, -4, 6],
    [33, 4, 59, -39, -4, 6],
    [29, 3, 50, -53, -5, 7],
    [26, 4, 41, -43, -5, 5],
    [20, 3, 31, -31, -4, 5],
    [17, 4, 21, -20, -2, 5],
  ],
  [
    [23, 14, 49, 52, 4, 5],
    [26, 13, 65, 48, 6, 6],
    [25, 10, 74, 38, 3, 6],
    [26, 9, 80, 26, 2, 6],
    [26, 9, 82, 14, 0, 6],
    [27, 8, 81, 2, -1, 6],
    [28, 5, 79, -11, -1, 6],
    [30, 3, 74, -24, -2, 6],
    [32, 0, 70, -37, -3, 6],
    [33, -2, 62, -48, -3, 6],
    [30, -3, 52, -58, -2, 7],
    [27, 0, 42, -46, -2, 6],
    [26, 0, 35, -29, -3, 6],
    [18, 1, 24, -19, -3, 6],
  ],
  [
    [21, 14, 45, 26, 0, 6],
    [21, 12, 53, 19, -5, 6],
    [20, 11, 58, 7, -8, 6],
    [21, 10, 62, -8, -10, 6],
    [23, 9, 63, -24, -12, 6],
    [22, 9, 62, -37, -13, 7],
    [19, 9, 56, -49, -11, 8],
    [18, 8, 47, -53, -10, 7],
    [18, 7, 36, -44, -8, 6],
    [15, 5, 25, -30, -5, 6],
    [14, 4, 17, -20, -2, 5],
  ],
]
const defaults = { reach: 80, fold: 0, sweep: 0, tone: 0, side: 0 }
export const clamp = (n: number, l: number, h: number) => Math.max(l, Math.min(h, Math.round(n)))
export function wingPlan(options: Partial<typeof defaults> = {}) {
  const p = { ...defaults, ...options }
  const reach = clamp(p.reach, 24, 115),
    fold = clamp(p.fold, 0, 2)
  const limit = Math.floor(reach * 0.42),
    sweep = clamp(p.sweep, -limit, limit),
    tone = clamp(p.tone, 0, 3)
  return { fold, reach, sweep, tone, side: Math.sign(p.side), scale: reach / (fold === 2 ? 64 : 82) }
}

function quill({ local, params: p }: Sample) {
  const x = Math.floor(local[0]) * p.sign - p.x,
    y = Math.floor(local[1]) - p.y
  const axial = x * p.c + y * p.s
  const u = Math.min(1, Math.max(0, axial / p.len))
  const cap = axial - u * p.len
  if (Math.abs(cap) > 1.5) return
  const along = u * (1 - u) * 4
  const v = -x * p.s + y * p.c + p.bow * along
  const width = p.w * (0.26 + 0.74 * Math.sqrt(1 - u * u)) * (0.7 + 0.3 * along)
  const d = Math.floor(local[2]) - p.z - u * p.dz
  const core = Math.max(1.27, width)
  const thick = Math.max(1.28, width * 0.56)
  const edge = (v / core) ** 2 + (d / thick) ** 2 + (cap * cap) / 2.25
  if (edge > 1.12) return
  if (p.gilt && (u > 0.88 || (u < 0.85 && Math.abs(v) < 0.6 && d > 0.35 * thick))) return "gilt"
  const shade = Math.abs(v) > core * 0.81 ? 0 : Math.abs(v) < core * 0.23 ? 2 : 1
  return "feather" + p.tone + shade
}

export default defineBuilding({
  namespace: "shared-seraph-wings",
  name: "霜翎 · 层羽长翼",
  environment: "ink",
  params: defaults,
  normalize(params) {
    const { reach, fold, sweep, tone, side } = wingPlan(params)
    return { reach, fold, sweep, tone, side }
  },
  palette: {
    feather00: { name: "冷影", color: "#929093", java: "minecraft:andesite" },
    feather01: { name: "银翎", color: "#c5c3bf", java: "minecraft:polished_diorite" },
    feather02: { name: "雪羽", color: "#f6f6ee", java: "minecraft:smooth_quartz" },
    feather10: { name: "翠影", color: "#1c4945", java: "minecraft:dark_prismarine" },
    feather11: { name: "绿羽", color: "#449b88", java: "minecraft:waxed_oxidized_copper" },
    feather12: { name: "孔雀蓝", color: "#8bd5c7", java: "minecraft:prismarine_bricks" },
    feather20: { name: "玄影", color: "#221c31", java: "minecraft:obsidian" },
    feather21: { name: "鸦羽", color: "#3e354b", java: "minecraft:polished_blackstone" },
    feather22: { name: "墨银", color: "#7b7787", java: "minecraft:polished_deepslate" },
    feather30: { name: "绛影", color: "#6f2333", java: "minecraft:nether_wart_block" },
    feather31: { name: "朱羽", color: "#ba4033", java: "minecraft:red_terracotta" },
    feather32: { name: "赤霞", color: "#d78551", java: "minecraft:waxed_cut_copper" },
    gilt: { name: "描金", color: "#ffca54", java: "minecraft:gold_block" },
  },
  fills: { pinion: { name: "羽轴、羽枝与金缘", preview: "feather01", apply: quill } },
  build({ params }) {
    const { scale: k, sweep, fold, side, tone } = wingPlan(params)
    const nodes: Node[] = []
    function feather(id: string, q: Quill, z0: number, z1: number, gilt = false) {
      const [a, b, m, n, bend, w0] = q
      const x = a * k,
        y = b * k,
        z = z0 * k,
        dx = (m - a) * k,
        dy = (n - b) * k
      const len = Math.hypot(dx, dy),
        c = dx / len,
        s = dy / len,
        bow = bend * k
      const w = Math.max(1.7, k * w0),
        dz = (z1 - z0) * k + (sweep * m) / 82
      const width = 2 * Math.ceil(Math.abs(dx) / 2 + Math.abs(bow * s) + w + 1) + 1
      const height = 2 * Math.ceil(Math.abs(dy) / 2 + Math.abs(bow * c) + w + 1) + 1
      const depth = 2 * Math.ceil(Math.abs(dz) / 2 + w + 1) + 1
      for (const sign of side ? [side] : [-1, 1]) {
        nodes.push({
          kind: "box",
          id: (sign > 0 ? "east-" : "west-") + id,
          fill: "pinion",
          params: { tone, gilt: +gilt, x, y, z, sign, len, c, s, bow, w, dz },
          center: [
            Math.round((x + dx / 2) * sign) + 0.5,
            Math.round(y + dy / 2) + 0.5,
            Math.round(z + dz / 2) + 0.5,
          ],
          size: [width, height, depth],
        })
      }
    }
    const fan = primary[fold]
    fan.forEach((q, i) => feather("primary-" + i, q, 0, (fold === 2 ? 25 : -12) + i * 0.85, i % 4 === 0))
    // 覆羽错开一半羽距，贴着外层主羽铺第二层。肩部用较短的扇形小羽盖住羽根。
    fan.slice(1).forEach((q, i) => {
      const prev = fan[i]
      feather(
        "cover-" + i,
        [17, 7, 9 + (q[2] + prev[2]) * 0.32, 4 + (q[3] + prev[3]) * 0.31, q[4] * 0.62, 5.8],
        0,
        fold === 2 ? 20 : -2 + i * 0.65,
        i % 5 === 1,
      )
    })
    feather("shoulder", [0, 0, 37, 12, 2, 10], 0, 1)
    for (let i = 0; i < 9; i++) {
      const t = 1.05 - i * 0.34
      feather(
        "down-" + i,
        [10, 4, 17 + 24 * Math.cos(t), 7 + 20 * Math.sin(t), -1, 5],
        1,
        6,
        i === 1 || i === 6,
      )
    }
    return nodes
  },
})
