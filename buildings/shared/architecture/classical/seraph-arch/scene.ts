import { defineBuilding, type Sample } from "astra-canvas"
import wings, { clamp } from "../../../parts/special/seraph-wings/scene.ts"

// AngelWingsNPv3 的翼面从门背折到正前方，门心是紫晶和星纹。以翼根扣住拱顶。
const defaults = { width: 19, height: 27, glass: 0, tone: 0, fold: 2 }
export function archPlan(options: Partial<typeof defaults> = {}) {
  const p = { ...defaults, ...options }
  const r = clamp((p.width + 1) / 2, 6, 18),
    h = clamp(p.height, 16, 48)
  const tip = h + Math.ceil(Math.sqrt(3) * r)
  const fold = clamp(p.fold, 0, 2),
    reach = Math.round((tip + 3) * (fold === 2 ? 1.02 : 1.2))
  return { r, h, tip, root: tip + 6, reach, fold, tone: clamp(p.tone, 0, 3), glass: +!!p.glass }
}

function arch({ local, params: p }: Sample) {
  const [X, y, z] = local.map(Math.floor),
    x = Math.abs(X),
    d = Math.abs(z)
  const { r, h, tip } = p
  const edge = Math.floor(Math.hypot(r + x, Math.max(0, y - h)) - 2 * r)
  const pier = Math.hypot(x - r - 4, z)
  const stone = p.tone === 2 ? "night" : "pearl"
  const inlay = ["lapis", "jade", "amethyst", "ruby"][p.tone]
  if (!y) {
    if (d > 8 || x > r + 9 || x + d > r + 14) return
    if (x >= r) return pier > 5 ? "slate" : stone
    const mark = Math.abs(x + d - Math.min(6, r - 1))
    return !mark ? "gold" : x === r - 1 || mark === 1 ? inlay : "slate"
  }
  if (y <= h + 2 && x >= r) {
    if ((y <= 3 || y >= h - 2) && pier <= 5.4) return y === 2 || y === h ? "gold" : y === 1 ? "slate" : stone
    if (pier <= 3.5) {
      if (pier < 2.15) return inlay
      if (x === r + 4 && d === 3) return y % 7 === 0 ? "light" : "gold"
      return (x + y + z) % 17 ? stone : "mosaic"
    }
    if (pier <= 4.15) return x === r + 4 || d === 0 ? inlay : stone
    if (d === 4 && Math.abs(x - r - 4) === 2) return y % 6 === 0 ? "gold" : stone
  }
  if (edge < 0) {
    if (!p.glass || z) return
    const a = Math.abs(Math.round((y - h * 0.45) * 0.78)) + x
    const b = Math.abs(y - h - 2) + x
    if (a === r || b === r - 1 || edge === -1) return "amethyst"
    if (a === 0 || b === 0 || (x * 31 + y * 11) % 37 === 0) return "light"
    return "glass"
  }
  if (y >= tip - 2 && x + Math.abs(y - tip - 4) <= 6 && d <= 7) {
    const seal = x + Math.abs(y - tip - 4)
    return seal === 6 ? "gold" : seal > 3 ? inlay : seal === 3 ? stone : "light"
  }
  if (y < h - 2 || edge > 9 || edge < 0) return
  if (d <= (edge === 0 || edge === 8 ? 5 : 4)) {
    if (edge === 0 || edge === 8) return "gold"
    if (edge === 2 || edge === 6) return inlay
    return edge === 9 ? "slate" : stone
  }
  if (d === 5 && edge === 4) return (x + y) % 6 ? "mosaic" : "light"
}

export default defineBuilding({
  namespace: "shared-seraph-arch",
  name: "星扉 · 抱翼尖拱",
  params: defaults,
  normalize(params) {
    const { r, h, glass, tone, fold } = archPlan(params)
    return { width: 2 * r - 1, height: h, glass, tone, fold }
  },
  environment: "ink",
  palette: {
    night: { name: "玄石", color: "#332744", java: "minecraft:polished_blackstone_bricks" },
    pearl: { name: "银白", color: "#e8e6d6", java: "minecraft:smooth_quartz" },
    slate: { name: "青岩", color: "#72777c", java: "minecraft:polished_andesite" },
    mosaic: { name: "浮雕", color: "#cdc7c3", java: "minecraft:chiseled_quartz_block" },
    lapis: { name: "群青", color: "#28429a", java: "minecraft:lapis_block" },
    jade: { name: "绿松", color: "#3e8a73", java: "minecraft:waxed_oxidized_copper" },
    ruby: { name: "赤红", color: "#9e3326", java: "minecraft:red_nether_bricks" },
    amethyst: { name: "紫晶", color: "#995dc6", java: "minecraft:amethyst_block" },
    light: { name: "星芒", color: "#ffeaaf", glow: 0.65, java: "minecraft:ochre_froglight" },
    glass: {
      name: "琉璃",
      color: "#533579",
      pattern: "glass",
      opacity: 0.53,
      java: "minecraft:purple_stained_glass",
    },
    gold: { name: "金线", color: "#ffcb59", java: "minecraft:gold_block" },
  },
  fills: { gate: { name: "柱束、宝石与尖拱", preview: "pearl", apply: arch } },
  build({ params, place }) {
    const p = archPlan(params),
      height = p.tip + 14
    return [
      place("wings", wings, {
        params: { tone: p.tone, fold: p.fold, reach: p.reach, sweep: p.fold === 2 ? 5 : -9 },
        transform: { translate: [0, p.root, -4] },
      }),
      {
        id: "door",
        kind: "box",
        fill: "gate",
        center: [0.5, height / 2, 0.5],
        size: [2 * p.r + 21, height, 17],
        params: p,
      },
    ]
  },
})
