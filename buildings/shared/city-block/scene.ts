import { defineBuilding, seedFor, type Node } from "astra-canvas"
import house, { cityPlan, pitch, uses } from "../city-house/scene.ts"
import { limit } from "../city-house/plan.ts"

export const blockDefaults = {
  count: 5,
  peak: 0,
  rhythm: -1,
  depth: 38,
  theme: 0,
  joined: 1,
  signs: 1,
  interiors: 1,
  stage: 3,
}
const themes = [
  [0, 1, 3, 2, 3, 0], // 陶砖、米石、铜绿
  [2, 5, 3, 2, 0, 5], // 青瓷、白石
  [4, 0, 3, 1, 3, 1], // 赤砖、砂岩
]

export function blockPlan(seed: number, options: Readonly<Record<string, number>> = {}) {
  const p = { ...blockDefaults, ...options }
  const count = limit(p.count, 1, 12),
    peak = p.peak ? limit(p.peak, 3, 24) : 7 + (seedFor(seed, "peak") % 9)
  const theme = themes[limit(p.theme, 0, themes.length - 1)]
  // 先定天际线与巷口，再让各地块在自己的范围内变动。相邻低楼也会参与主楼构图。
  const rhythm = p.rhythm < 0 ? seedFor(seed, "rhythm") % 4 : limit(p.rhythm, 0, 3)
  const middle = Math.floor((count - 1) / 2) + Number(count % 2 === 0 && seedFor(seed, "focus") % 2)
  const fromEast = seedFor(seed, "east") % 2
  const lead = [middle, Math.floor(count / 4), 0, Math.floor(count * 0.65)][rhythm]
  const hero = fromEast && rhythm ? count - 1 - lead : lead
  const partner = rhythm === 1 && count >= 3 ? count - 1 - hero : -1
  let left = 0
  const shopNames = new Set<string>()
  const lots = Array.from({ length: count }, (_, i) => {
    const id = "lot-" + i,
      local = seedFor(seed, id)
    const pick = (key: string, n: number) => Math.floor((seedFor(local, key) / 4294967296) * n)
    const main = i === hero,
      twin = i === partner
    const width = (main ? 36 : 28) + 2 * pick("width", 5)
    const depth = 2 * limit(p.depth / 2 - pick("front", 5), 14, 32)
    const delta = Math.abs(i - hero)
    const ratio = pick("rise", 100) / 100
    const rise = [
      peak * (0.34 + 0.36 * ratio) + (delta === 1 ? 1 : 0),
      peak * (twin ? 0.84 + 0.12 * ratio : 0.3 + 0.17 * ratio),
      peak * (1 - (0.74 * delta) / Math.max(1, count - 1)) + (ratio - 0.5) * 2,
      peak * (delta < 2 ? 0.67 + 0.23 * ratio : 0.25 + 0.3 * ratio),
    ][rhythm]
    const floors = main ? peak : limit(rise, 2, peak - 1)
    const kind = main && peak > 8 ? [3, 0][pick("anchor", 2)] : pick("use", 5)
    // 每间店独立抽签。重名只重抽灯牌，不改变楼层或其他地块。
    let signSeed = seedFor(local, "shop")
    for (let k = 0; k < 32; k++) {
      const name = [kind, Math.floor((seedFor(signSeed, "name") / 4294967296) * 10)].join("/")
      if (!shopNames.has(name)) {
        shopNames.add(name)
        break
      }
      signSeed = seedFor(local, "shop-" + k)
    }
    const lane = [i % 3 !== 1, i === middle || i === middle + 1, i % 3 === 2, i === hero || i === hero + 1][
      rhythm
    ]
    const alley = !i ? 0 : !p.joined ? 5 + pick("lane", 8) : lane ? 8 + pick("lane", 7) : 0
    const params = {
      west: 0,
      east: 0,
      width,
      depth,
      floors,
      kind,
      signSeed,
      tone: theme[(i * 2 + pick("color", 2)) % theme.length],
      crown: main
        ? [peak <= 7 ? (p.theme === 2 ? 3 : 0) : p.theme === 1 ? 2 : 1, 0, 3, 1][rhythm]
        : twin
          ? 1
          : [2, 3, 4, 4][pick("roof", 4)],
      style: main && peak > 8 ? 1 : [0, 2, 3, 1, 0][pick("face", 5)],
      links: p.joined ? (i ? 1 : 0) + (i + 1 < count ? 2 : 0) : 0,
      signs: p.signs,
      interiors: p.interiors,
      stage: p.stage,
    }
    left += alley
    const x = left + width / 2
    left += width
    return { id, seed: local, x, z: p.joined ? 0 : pick("z", 11) - 5, params, alley }
  })
  for (const [i, lot] of lots.entries()) {
    lot.x -= Math.floor(left / 2)
    if (i && lot.alley && p.joined) {
      const prev = lots[i - 1]
      const height = Math.min(lot.params.floors, prev.params.floors)
      if (height >= 5) prev.params.east = lot.params.west = height - 1 - (seedFor(lot.seed, "highwalk") % 2)
    }
  }
  return { width: left, rhythm, lots }
}

type Lot = ReturnType<typeof blockPlan>["lots"][number]

// 逐排查询两边真实的墙沿。斜切的角或同墙相接会使各排跨距不同。
// 门洞对应 z=2..4，桥面同二层，净高四格。
function gallery(a: Lot, b: Lot, level: number): Node[] {
  const left = cityPlan(a.seed, a.params).plates[level],
    right = cityPlan(b.seed, b.params).plates[level]
  const nodes: Node[] = []
  const low = level === 1 ? 1 : 0,
    high = 6 - low
  for (let z = low; z <= high; z++) {
    let start = a.params.width / 2,
      end = -b.params.width / 2
    while (start > 0 && !left.inside(start - 1, z)) start--
    while (end < 0 && !right.inside(end, z)) end++
    const lo = a.x + start,
      hi = b.x + end
    if (hi <= lo) continue
    nodes.push({
      id: "span-" + a.id + "-" + level + "-" + z,
      name: level + 1 + " 层连廊",
      kind: "box",
      fill: "gallery",
      center: [(lo + hi) / 2, pitch * (level + 0.5), z + 0.5],
      size: [hi - lo, pitch, 1],
      params: { lo, hi, low, high },
    })
  }
  return nodes
}

export default defineBuilding({
  name: "连街楼群",
  seed: 71,
  params: blockDefaults,
  catalog: { house },
  fills: {
    gallery: {
      name: "铜顶连廊",
      preview: "patina",
      apply({ local, params: { lo, hi, low, high } }) {
        const [x, y, z] = local.map(Math.floor)
        const h = y % pitch,
          outer = z === low || z === high
        if (!h) return outer ? "limestone" : "oak"
        if (h === pitch - 1) return outer ? "patina" : x % 4 === 0 ? "light" : "wood"
        if (outer) {
          if (x === lo || x === hi - 1 || x % 5 === 0) return "bronze"
          return h === 1 ? "brass" : "jade"
        }
      },
    },
  },
  build({ seed, params, place }) {
    const { lots } = blockPlan(seed, params)
    const nodes: Node[] = lots.map(({ id, seed, x, z, params }, i) =>
      place(id, house, {
        seed,
        params,
        name: i + 1 + " 号 · " + uses[params.kind],
        transform: { translate: [x, 0, z] },
      }),
    )
    if (params.joined && Math.round(params.stage) >= 2)
      for (let i = 1; i < lots.length; i++) {
        const a = lots[i - 1],
          b = lots[i]
        nodes.push(...gallery(a, b, 1))
        if (b.params.west) nodes.push(...gallery(a, b, b.params.west))
      }
    return nodes
  },
})
