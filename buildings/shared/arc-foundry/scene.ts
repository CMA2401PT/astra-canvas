import { defineBuilding, type Sample } from "astra-canvas"

// 四结构岛屿 B4。X=31 与 43 附近各有一管，前管用黄玻璃围出一圈热气。
// 让两座炉子一直通到屋顶，靠墙的一座带炉箍，临街的一座可见炉火。
const defaults = { bays: 5, height: 12, steam: 1, tone: 0 }
export function foundryPlan(options: Partial<typeof defaults> = {}) {
  const p = { ...defaults, ...options }
  const a = 3 * Math.min(6, Math.max(4, Math.round(p.bays))),
    b = a - 4,
    h = Math.min(21, Math.max(10, Math.round(p.height)))
  const hood = h + b + 10
  return {
    a,
    b,
    h,
    hood,
    steam: +!!p.steam,
    tone: +!!p.tone,
    width: 2 * a + 11,
    depth: 2 * b + 5,
    height: hood + (p.steam ? 10 : 3),
  }
}

function detail({ local, params: p }: Sample) {
  const [u, y, v] = local.map(Math.floor),
    { a, b, h, hood, steam, tone } = p
  const x = Math.abs(u),
    z = Math.abs(v),
    edge = Math.min(a - x, b - z)
  const tile = tone ? "tile" : "green",
    wall = tone ? "pale" : "clay",
    beam = tone ? "umber" : "wood"
  const left = u < 0,
    dx = u + (left ? 1 : -1) * Math.max(a - 8, 6),
    dz = v + (left ? -1 : 1) * (b - 5)
  const dist = Math.hypot(dx, dz),
    lip = hood + (left ? 0 : 2),
    neck = lip - y
  if (!y && edge >= -1) return edge < 0 ? "slate" : x <= 1 ? "track" : "brick"
  // 西侧悬臂、绞盘和一只吊篮。
  if (u < -a && z <= 1) {
    const arm = -a - u
    if (y === h - 1 && arm <= 7 && !z) return arm === 7 ? "gold" : beam
    if (y === h - 2 && !z && arm <= 3) return beam
    if (y === h - 3 && !z && arm === 1) return "iron"
    if (arm === 7 && !z && y >= h - 5 && y < h - 1) return "chain"
    if (arm >= 6 && y >= h - 7 && y <= h - 6) return y === h - 7 || (z && arm !== 7) ? "iron" : "crate"
  }
  if (y > lip) {
    if (!steam) return
    const k = y - lip,
      puff = Math.hypot(dx - Math.floor((k - 1) / 2), dz - Math.floor(k / 4))
    if (k <= 7 && puff <= (k === 1 ? 2.5 : k === 4 || k === 7 ? 1.3 : 2)) return k >= 5 ? "mist" : "soot"
    return
  }
  if (y > 0 && dist <= 4.45) {
    if (y < h - 1 && dist <= 3.5) {
      if (y <= 3 && dz >= 2 && Math.abs(dx) <= 1) return y === 3 ? "iron" : "fire"
      if (y === 1 || y === h - 2) return "iron"
      if (dist <= 2.1) return "fire"
      if (y === 4 || y % 4 === 0) return "brass"
      return "brick"
    }
    if (y >= h - 1) {
      if (left && neck >= 3 && neck <= 5 && dist > 3.4) return neck === 4 ? "amber" : "brass"
      if (dist <= 2.45) return neck <= 2 ? (steam ? "soot" : undefined) : "iron"
      if (neck === 0 || neck === 2 || neck === 8 || y === h) return dist <= 4 ? "iron" : undefined
      if (dist <= 3.5) return Math.abs(dx) === 2 ? "slate" : "pipe"
    }
  }
  // 起拱的铜瓦屋面，正脊下留一条彩窗。
  const roof = h + 2 + Math.floor(0.8 * (b + 2 - z))
  const dormer = h + 8 - x
  if (v >= 0 && x <= 6 && y >= h && y <= dormer && dormer >= roof) {
    if (y >= dormer - 1) return v === b + 2 ? "brass" : tile
    if (v === b + 1) return wall
    if (v === b + 2) {
      const d = Math.hypot(x, y - h - 3)
      if (d < 1) return "gold"
      if (d <= 1.5) return "iron"
      if (d <= 2.5 && x + Math.abs(y - h - 3) <= 3) return "brass"
    }
    if (v === b + 2 || x === 6) return beam
  }
  if (v === b + 1 && x === 3 && y === h - 3) return "fire"
  if (v === b + 1 && x === 3 && y === h - 4) return "iron"
  if (v === b + 1 && x <= 3 && y === h - 1) return "iron"
  if (y >= h) {
    if (edge < -2 || y > roof) return
    if (y >= roof - 1) return !z || x === a + 2 ? "cap" : tile
    if (y === h && edge === -1) return beam
    if (x === a) return z <= 3 && y > h + 1 && y < roof - 2 ? "glass" : wall
    if (y === h && x % 6 === 0 && z <= b) return beam
    return
  }
  const along = a - x <= b - z ? z : x,
    post = along % 6 === 0
  if (!edge) {
    if (v > 0 && x <= 2 && y <= h - 2 - (x === 2 ? 1 : 0)) return
    if (post || (x === a && z === b) || y === h - 1) return beam
    if (y <= 2) return "pale"
    if (y >= 4 && y <= h - 4 && along % 6 !== 1 && along % 6 !== 5) return y === 4 ? "amber" : "glass"
    return wall
  }
  if (edge === -1) {
    if (v > 0 && x <= 2 && y < h - 1) return
    if (y === 2 || y === h - 2) return "brass"
    if (y === 3 && post) return "iron"
    if (post && y < h - 2) return y === 1 ? "iron" : "pipe"
  }
  if (v === 1 - b && x <= 3 && y === 1) return "crate"
  if (v === 1 - b && x % 2 === 0 && x < 3 && y === 2) return "fire"
}

export default defineBuilding({
  namespace: "shared-arc-foundry",
  name: "炉湾 · 双烟囱工坊",
  environment: "ink",
  params: defaults,
  palette: {
    clay: { name: "红陶", color: "#be6943", java: "minecraft:terracotta" },
    pale: { name: "砂泥", color: "#e6c999", java: "minecraft:smooth_sandstone" },
    wood: { name: "榫架", color: "#9a6839", java: "minecraft:spruce_planks" },
    umber: { name: "胡桃", color: "#63341d", java: "minecraft:dark_oak_planks" },
    tile: { name: "砖瓦", color: "#995338", java: "minecraft:bricks" },
    green: { name: "孔雀瓦", color: "#276b64", java: "minecraft:dark_prismarine" },
    cap: { name: "包铜", color: "#866e53", java: "minecraft:waxed_exposed_cut_copper" },
    brick: { name: "耐火砖", color: "#733e39", java: "minecraft:mud_bricks" },
    iron: { name: "铸铁", color: "#404247", java: "minecraft:polished_deepslate" },
    slate: { name: "石板", color: "#6e6c74", java: "minecraft:polished_andesite" },
    pipe: { name: "炉管", color: "#445054", java: "minecraft:cyan_terracotta" },
    brass: { name: "管箍", color: "#d68446", java: "minecraft:waxed_cut_copper" },
    gold: { name: "绞轮", color: "#f3bb47", java: "minecraft:gold_block" },
    chain: { name: "铁链", color: "#3a3634", java: "minecraft:iron_bars", shape: "fence" },
    crate: { name: "吊篮", color: "#b57f42", java: "minecraft:barrel[facing=up]" },
    track: { name: "地轨", color: "#7d8584", java: "minecraft:stone_bricks" },
    glass: {
      name: "窗玻",
      color: "#94b5ba",
      java: "minecraft:light_blue_stained_glass",
      pattern: "glass",
      opacity: 0.64,
    },
    amber: {
      name: "炉窗",
      color: "#eeba41",
      java: "minecraft:yellow_stained_glass",
      pattern: "glass",
      opacity: 0.68,
    },
    fire: { name: "炉火", color: "#f79832", java: "minecraft:shroomlight", glow: 0.8 },
    mist: {
      name: "水汽",
      color: "#777d85",
      java: "minecraft:gray_stained_glass",
      pattern: "glass",
      opacity: 0.45,
    },
    soot: {
      name: "炉烟",
      color: "#282831",
      java: "minecraft:black_stained_glass",
      pattern: "glass",
      opacity: 0.6,
    },
  },
  fills: { detail: { name: "炉室、悬臂和铸铁风帽", preview: "clay", apply: detail } },
  build({ params }) {
    const p = foundryPlan(params)
    return [
      {
        id: "works",
        kind: "box",
        fill: "detail",
        size: [p.width, p.height, p.depth],
        center: [-2.5, p.height / 2, 0.5],
        params: p,
      },
    ]
  },
})
