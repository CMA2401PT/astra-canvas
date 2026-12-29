import { defineBuilding, type Node, type Point, type Sample } from "astra-canvas"

// 熔火之镜 B6 的细高树干、错开的扁冠和垂丝。截取灯树的节奏，用枝杈从环形灯座向外挑灯。
const defaults = { height: 33, spread: 12, crowns: 5, tone: 0, drop: 1 }
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.round(v)))
export function canopyPlan(seed: number, options: Partial<typeof defaults> = {}) {
  const p = { ...defaults, ...options }
  const h = clamp(p.height, 16, 64),
    r = clamp(p.spread, 6, 20),
    n = clamp(p.crowns, 2, 9)
  const crown = Array.from({ length: n }, (_, i) => {
    const angle = i * 2.4 + seed * 0.35
    const d = i === 0 ? 0 : r * (0.62 + 0.2 * Math.cos(angle * 4))
    const y = h - Math.round((0.41 * h * i) / n)
    return {
      x: Math.round(Math.cos(angle) * d),
      z: Math.round(Math.sin(angle) * d),
      y,
      size: Math.round(r * (i === 0 ? 0.69 : 0.43 + 0.08 * Math.sin(angle))),
      base: Math.floor(y * (i === 0 ? 0.6 : 0.74)),
      drop: i === 0 || !p.drop ? 0 : Math.floor(y * (0.22 + 0.17 * Math.abs(Math.sin(angle)))),
    }
  })
  return { h, r, crown, tone: +!!p.tone }
}

function leaves({ local, params: p, random }: Sample) {
  const [x, y, z] = local.map(Math.floor)
  const t = Math.atan2(x, z)
  const r = Math.hypot(x, z)
  const rim = p.r * (0.92 + 0.09 * Math.cos(5 * t + p.i) + 0.055 * Math.sin(7 * t))
  const top = Math.round(p.h * (1 - (r / rim) ** 2))
  if (r > rim || y > top || y < Math.max(-1, top - 2)) return
  if (y === top && random(4) > 0.83) return p.tone ? "snow" : "bud"
  if (y === top) return p.tone ? "jade" : "red"
  return random(5) > 0.8 ? "light" : p.tone ? "green" : "ember"
}
function plinth({ local, params: p }: Sample) {
  const [x, y, z] = local.map(Math.floor),
    d = Math.round(Math.hypot(x, z))
  if (d > 4) return
  if (!y) return "stone"
  if (y === 1) return !x || !z ? "gold" : p.tone ? "green" : "ember"
  if (y === 2) return d >= 3 ? "dark" : "light"
  if (d <= 2) return d === 2 ? "gold" : "dark"
}
function drop({ local, params: { n } }: Sample) {
  const [x, y, z] = local.map(Math.floor)
  if (y === 1 || y === 2) return Math.abs(x) + Math.abs(z) <= 1 ? "light" : undefined
  if (!x && !z) return y === 0 || y === 3 || y === n - 1 ? "gold" : "cord"
}
export default defineBuilding({
  name: "烬树 · 流苏灯冠",
  namespace: "shared-pyre-canopy",
  environment: "ink",
  params: defaults,
  seed: 31,
  palette: {
    wood: { name: "焰枝", color: "#794032", java: "minecraft:stripped_mangrove_wood" },
    dark: { name: "树芯", color: "#3c2d32", java: "minecraft:dark_oak_wood" },
    stone: { name: "基岩", color: "#4d4845", java: "minecraft:polished_blackstone_bricks" },
    gold: { name: "扣环", color: "#c2783a", java: "minecraft:waxed_cut_copper" },
    cord: { name: "垂索", color: "#532a24", shape: "fence", java: "minecraft:nether_brick_fence" },
    light: { name: "琥珀", color: "#ffb854", glow: 0.8, java: "minecraft:shroomlight" },
    ember: { name: "熔核", color: "#b54626", java: "minecraft:magma_block" },
    red: { name: "红冠", color: "#c32f22", java: "minecraft:red_wool" },
    bud: { name: "花蕊", color: "#db6730", java: "minecraft:red_glazed_terracotta" },
    jade: { name: "浅翠", color: "#5ba797", java: "minecraft:waxed_oxidized_copper" },
    green: { name: "深碧", color: "#164f53", java: "minecraft:dark_prismarine" },
    snow: { name: "蓬雪", color: "#fffdeb", java: "minecraft:snow_block" },
  },
  fills: {
    crown: { name: "花瓣与枝影", preview: "red", apply: leaves },
    base: { name: "环灯", preview: "gold", apply: plinth },
    drop: { name: "灯穗", preview: "light", apply: drop },
  },
  build({ params, seed }) {
    const { crown, tone, h } = canopyPlan(seed, params)
    const nodes: Node[] = [
      { id: "base", kind: "box", center: [0.5, 2, 0.5], size: [9, 4, 9], params: { tone }, fill: "base" },
      {
        id: "heart",
        kind: "cylinder",
        center: [0.5, h / 2 + 2, 0.5],
        radius: h > 40 ? 2.4 : 1.8,
        topRadius: 1.1,
        height: h - 4,
        fill: "dark",
      },
    ]
    for (const [i, { x, y, z, size: r, base, drop }] of crown.entries()) {
      const m = Math.ceil(r * 0.46)
      const points: Point[] = [
        [0.5, base + 0.5, 0.5],
        [x * 0.6 + 0.5, base + (y - base) * 0.35 + 0.5, z * 0.6 + 0.5],
        [x + 0.5, y + 0.5, z + 0.5],
        [x + 0.5, y + m - 0.5, z + 0.5],
      ]
      nodes.push({ id: "branch-" + i, kind: "line", points, radius: 1.35, fill: "wood" })
      if (drop) {
        nodes.push({
          id: "drop-" + i,
          kind: "box",
          size: [3, drop, 3],
          center: [0.5, drop / 2, 0.5],
          params: { n: drop },
          fill: "drop",
          transform: { translate: [x, y - drop, z] },
        })
      }
      nodes.push({
        id: "crown-" + i,
        kind: "box",
        fill: "crown",
        params: { r, h: m, i, tone },
        center: [0.5, m / 2, 0.5],
        size: [2 * r + 3, m + 3, 2 * r + 3],
        transform: { translate: [x, y, z] },
      })
    }
    return nodes
  },
})
