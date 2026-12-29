import { defineBuilding, type Node, type Sample } from "astra-canvas"

// 熔火之镜 B21。红柱轴 8×16，银边歇山顶 27×35。各间共用一排柱，屋脊贯穿。
const defaults = { bays: 2, span: 8, height: 18, tone: 0, lanterns: 1 }
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, Math.round(n)))
export function wayhousePlan(options: Partial<typeof defaults> = {}) {
  const p = { ...defaults, ...options }
  const bays = clamp(p.bays, 1, 5),
    a = clamp(p.span / 2, 4, 10),
    b = 8 * bays,
    h = clamp(p.height, 12, 32)
  const reach = a + 9,
    crown = h + 6 + Math.ceil(0.91 * reach)
  return {
    a,
    b,
    h,
    reach,
    crown,
    tone: +!!p.tone,
    bays,
    lanterns: +!!p.lanterns,
    width: reach * 2 + 1,
    depth: b * 2 + 19,
  }
}
function gallery({ local, params: p }: Sample) {
  const [X, y, Z] = local.map(Math.floor)
  const x = Math.abs(X),
    z = Math.abs(Z),
    { a, b, h } = p
  const col = Math.abs(x - a),
    beam = Math.abs(((Z + b + 24) % 16) - 8)
  const post = Math.max(col, beam)
  const red = p.tone ? "teal" : "red",
    stain = p.tone ? "indigo" : "brown"
  if (!y && x <= a + 2 && z <= b + 2) {
    if (x === a + 2 || z === b + 2) return "slate"
    return x === a - 2 ? "gold" : Math.abs(x - beam) === 0 ? "silver" : "paving"
  }
  if (post <= 1 && z <= b + 1) {
    if (y < 3) return y === 1 ? "slate" : "silver"
    if (y === 4 || y === h - 5 || y === h - 3) return "gold"
    if (y < h - 3) return col && beam ? stain : red
    if (y < h + 5) return stain
  }
  if (y < h - 4) {
    if (z <= b && col === 0 && y <= 2) return y === 2 ? stain : "rail"
    if (z <= b && col === 0 && y === 3 && beam === 4) return "light"
    return
  }
  if (y >= h - 3 && y < h + 4 && z <= b + 5 && x <= a + 5) {
    if (y === h + 3) return "beam"
    if ((col <= 1 && z <= b + 2) || (beam <= 1 && x <= a + 2 && z <= b + 1)) {
      if (post <= (y - h + 5) * 0.85 || y >= h) return y === h || y === h + 2 ? "gold" : red
    }
    if (post <= 4 && z <= b + 4 && y >= h - 2) {
      const arm = y - h + 3
      if ((beam < 2 && col <= arm) || (col < 2 && beam <= arm)) return y % 2 ? stain : "beam"
    }
  }
}
function roof({ local, params: p }: Sample) {
  const [X, Y, Z] = local.map(Math.floor)
  const x = Math.abs(X),
    z = Math.abs(Z),
    { reach, b, h, crown } = p
  const i = reach - x,
    j = b + 9 - z
  const depth = Math.min(i, j),
    ridge = crown - h - 6
  const sweep = Math.max(0, 5 - Math.max(i, j)),
    curl = Math.round((sweep * sweep) / 6)
  const pitch = (d: number) => Math.round(((2 * ridge * d) / reach) * (0.42 + (0.58 * d) / reach))
  // 四角的下段沿斜戗脊汇合，山面在退进六格处改为竖直封板。
  const side = j >= 6 || i < 6
  const run = side ? i : depth
  const top = pitch(run) + 2 * curl
  const tile = p.tone ? "blue" : "tile",
    y = Y * 2
  if (i >= 3 && j >= 3 && Y === -2) return "beam"
  if (i >= 3 && j >= 3 && Y >= -1 && y < top - 4 && (i === 4 || j === 4 || (z === b && i === j)))
    return "brown"
  if (j < 6 && i > 6 && Y > 4) return
  if (!x && j >= 6 && Y >= ridge) {
    const end = j - 6
    if (end < 2 && Y <= ridge + 5 - end) return Y === ridge + 5 - end ? "gold" : "silver"
    if (Y === ridge + 1) return z % 3 === 0 ? "silver" : "gold"
    if (Y === ridge + 2) return "silver"
  }
  if (i > 6 && j === 6 && Y >= -1 && y <= top) {
    if (y >= top - 3 || !x) return "silver"
    return !Y || Y === 2 || x % 4 === 0 ? "beam" : "paper"
  }
  if (y > top || y < top - 4) return
  if (!i || !j || (i === j && i <= 6) || (j === 6 && i > 6) || !x) return top === y ? "snow" : "silver"
  if (y === top) return tile + "Half"
  return tile
}

function pendant({ local }: Sample) {
  const [x, y, z] = local.map(Math.floor)
  const d = Math.abs(x) + Math.abs(z)
  if (y > 5) return d === 0 ? "rail" : undefined
  if (y < 2) return d === 0 ? "gold" : undefined
  if (y === 2 || y === 5) return d <= 1 ? "beam" : undefined
  return d < 2 ? "light" : d === 2 && (!x || !z) ? "gold" : undefined
}

export default defineBuilding({
  name: "飞烬 · 银脊桥亭",
  namespace: "shared-pyre-wayhouse",
  environment: "ink",
  params: defaults,
  palette: {
    red: { name: "朱漆", color: "#993c32", java: "minecraft:red_terracotta" },
    brown: { name: "栗木", color: "#59311e", java: "minecraft:mangrove_wood" },
    teal: { name: "铜绿", color: "#429789", java: "minecraft:waxed_oxidized_cut_copper" },
    indigo: { name: "青石", color: "#194645", java: "minecraft:dark_prismarine" },
    gold: { name: "赭金", color: "#e49f52", java: "minecraft:cut_sandstone" },
    silver: { name: "白脊", color: "#faf5e8", java: "minecraft:smooth_quartz" },
    snow: { name: "白檐", color: "#eee8dd", shape: "slab", java: "minecraft:smooth_quartz_slab" },
    tile: { name: "灰瓦", color: "#797377", java: "minecraft:stone_bricks" },
    tileHalf: { name: "瓦口", color: "#7f7c7b", shape: "slab", java: "minecraft:stone_brick_slab" },
    blue: { name: "青瓦", color: "#38877d", java: "minecraft:prismarine_bricks" },
    blueHalf: { name: "青瓦口", color: "#439280", shape: "slab", java: "minecraft:prismarine_brick_slab" },
    slate: { name: "台沿", color: "#504951", java: "minecraft:polished_deepslate" },
    paving: { name: "地砖", color: "#acaa9f", java: "minecraft:polished_andesite" },
    beam: { name: "檀梁", color: "#57381f", java: "minecraft:dark_oak_wood" },
    light: { name: "明火", color: "#fff589", glow: 0.7, java: "minecraft:ochre_froglight" },
    paper: { name: "粉壁", color: "#ffedda", java: "minecraft:calcite" },
    rail: { name: "木棂", color: "#5b381a", shape: "fence", java: "minecraft:dark_oak_fence" },
  },
  fills: {
    gallery: { name: "柱网与栈道", preview: "red", apply: gallery },
    roof: { name: "银边灰瓦", preview: "tile", apply: roof },
    lantern: { name: "焰灯", preview: "light", apply: pendant },
  },
  build({ params }) {
    const p = wayhousePlan(params),
      { h, crown, width, depth, a, b } = p
    const rh = crown - h + 4
    const nodes: Node[] = [
      {
        id: "hall",
        kind: "box",
        size: [width, h + 4, depth],
        center: [0.5, (h + 4) / 2, 0.5],
        params: p,
        fill: "gallery",
      },
      {
        id: "roof",
        kind: "box",
        size: [width, rh, depth],
        center: [0.5, rh / 2 - 2, 0.5],
        params: p,
        fill: "roof",
        transform: { translate: [0, h + 6, 0] },
      },
    ]
    if (p.lanterns)
      for (const side of [-1, 1])
        for (let i = 0; i <= p.bays; i++) {
          nodes.push({
            id: "light-" + side + "-" + i,
            kind: "box",
            size: [5, 10, 5],
            center: [0.5, 5, 0.5],
            fill: "lantern",
            transform: { translate: [side * (a + 5), h - 6, i * 16 - b] },
          })
        }
    return nodes
  },
})
