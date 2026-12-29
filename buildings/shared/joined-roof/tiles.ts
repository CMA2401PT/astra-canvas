import type { Fill, Node, Palette } from "astra-canvas"

// 两个对角的格号，含两端。先合并檐口再向内量，输入矩形的顺序和分割方式无关。
export type Bay = readonly [x0: number, z0: number, x1: number, z1: number]

const valid = (r: Bay) => r.length === 4 && r.every(Number.isSafeInteger) && r[0] <= r[2] && r[1] <= r[3]

export function roofField(rects: readonly Bay[]) {
  if (!rects.length || !rects.every(valid))
    throw Error("屋檐至少需要一个有效矩形 [西,北,东,南]，坐标为整数格号")
  const west = Math.min(...rects.map((r) => r[0])),
    north = Math.min(...rects.map((r) => r[1]))
  const width = Math.max(...rects.map((r) => r[2])) - west + 1,
    depth = Math.max(...rects.map((r) => r[3])) - north + 1
  if (width * depth > 1_000_000) throw Error("请把屋面按独立建筑分开")
  const stride = width + 2
  const index = (x: number, z: number) => (z - north + 1) * stride + x - west + 1
  const d = new Int32Array(stride * (depth + 2)).fill(-1)
  for (const [x, z, e, s] of rects)
    for (let row = z; row <= s; row++) d.fill(stride + depth, index(x, row), index(e, row) + 1)

  // 两次扫描求到外部的棋盘距离。八邻域等距收进，凸角出垂脊，凹角出斜沟。
  for (const step of [1, -1]) {
    const row = step * stride
    for (let k = stride; k < d.length - stride; k++) {
      const i = step === 1 ? k : d.length - k - 1
      if (d[i] >= 0)
        d[i] = Math.min(d[i], 1 + Math.min(d[i - step], d[i - row - step], d[i - row], d[i - row + step]))
    }
  }
  const at = (x: number, z: number) =>
    x < west || x >= west + width || z < north || z >= north + depth ? -1 : d[index(x, z)]
  let run = 0
  for (const n of d) run = Math.max(run, n)
  return { west, north, width, depth, run, at }
}

type Options = { rise?: number; tone?: number; holes?: readonly Bay[] }
type Params = Record<string, number>

// Astra 的节点参数都是数字。矩形随节点保存，重开工程、复制和变换均不依赖外部状态。
export function cover(
  id: string,
  rects: readonly Bay[],
  { rise = 0, tone = 0, holes = [] }: Options = {},
): Node {
  const { west, north, width, depth, run } = roofField(rects)
  if (!holes.every(valid)) throw Error("穿楼开孔需要整数矩形 [西,北,东,南]")
  const h = Math.max(5, Math.round(rise > 0 ? rise : run * 0.78))
  const params: Params = { rise: h, tone, count: rects.length, open: holes.length }
  for (const [i, [x, z, e, s]] of [...rects, ...holes].entries()) {
    params["west" + i] = x
    params["north" + i] = z
    params["east" + i] = e
    params["south" + i] = s
  }
  return {
    id,
    kind: "box",
    fill: "joinedTiles",
    params,
    size: [width, h + 8, depth],
    center: [west + width / 2, (h + 8) / 2, north + depth / 2],
  }
}

export const roofPalette: Palette = {
  celadon: { name: "碧筒瓦", color: "#24564c", pattern: "tile", java: "minecraft:dark_prismarine" },
  celadonHalf: {
    name: "碧瓦垄",
    color: "#30685d",
    shape: "slab",
    java: "minecraft:dark_prismarine_slab[type=bottom]",
  },
  smoke: { name: "灰筒瓦", color: "#4b505b", pattern: "tile", java: "minecraft:polished_tuff" },
  smokeHalf: {
    name: "灰瓦垄",
    color: "#5b606b",
    shape: "slab",
    java: "minecraft:polished_tuff_slab[type=bottom]",
  },
  ridge: { name: "青釉脊", color: "#69b5a6", java: "minecraft:prismarine_bricks" },
  rim: { name: "白石脊", color: "#e1dcca", java: "minecraft:polished_diorite" },
  valley: { name: "瓦沟", color: "#263739", java: "minecraft:polished_deepslate" },
  rafter: { name: "檐椽", color: "#f5c878", java: "minecraft:birch_planks" },
  fascia: { name: "朱檐", color: "#96372c", java: "minecraft:red_terracotta" },
  tie: { name: "檩木", color: "#613a2e", java: "minecraft:dark_oak_planks" },
  bead: { name: "金珠", color: "#ffc344", java: "minecraft:gold_block" },
  pin: { name: "簪针", color: "#dfae55", shape: "fence", java: "minecraft:oak_fence" },
}

function surface(p: Params) {
  const rects: Bay[] = Array.from({ length: p.count + p.open }, (_, i) => [
    p["west" + i],
    p["north" + i],
    p["east" + i],
    p["south" + i],
  ])
  const { west, north, width, depth, run, at } = roofField(rects.slice(0, p.count))
  const holes = rects.slice(p.count)
  const curl = new Float32Array(width * depth)
  for (let z = north; z < north + depth; z++)
    for (let x = west; x < west + width; x++)
      if (
        at(x, z) === 0 &&
        Math.min(at(x - 1, z), at(x + 1, z)) < 0 &&
        Math.min(at(x, z - 1), at(x, z + 1)) < 0
      ) {
        for (let b = Math.max(north, z - 5); b <= Math.min(north + depth - 1, z + 5); b++)
          for (let a = Math.max(west, x - 5); a <= Math.min(west + width - 1, x + 5); a++) {
            const i = (b - north) * width + a - west,
              r = Math.max(Math.abs(a - x), Math.abs(b - z))
            curl[i] = Math.max(curl[i], 3.5 * (1 - r / 6) ** 2)
          }
      }
  const tile = p.tone ? "smoke" : "celadon",
    edge = p.tone ? "rim" : "ridge"
  function column(x: number, z: number) {
    const d = at(x, z)
    if (d < 0 || holes.some(([a, b, c, e]) => x >= a && x <= c && z >= b && z <= e)) return
    const w = at(x - 1, z),
      e = at(x + 1, z),
      n = at(x, z - 1),
      s = at(x, z + 1)
    const valley = Math.max(w, e) > d && Math.max(n, s) > d
    const hip = Math.min(w, e) < d && Math.min(n, s) < d
    const spine = Math.max(w, e, n, s) <= d && (Math.max(w, e) < d || Math.max(n, s) < d || !hip)
    const tip = spine && hip
    const rib = (w === e ? x - west : z - north) % 4 === 0
    const lift = curl[(z - north) * width + x - west]
    const t = d / Math.max(run, 1)
    const pitch = 2.5 + (p.rise - 2.5) * t * (0.29 + 0.71 * t)
    const relief = valley ? 0 : spine ? 1.5 : hip ? 1 : rib && d ? 0.5 : 0
    const steps = Math.round(2 * (pitch + lift + relief))
    const head = valley ? "valley" : spine || hip || !d ? edge : steps % 2 ? tile + "Half" : tile
    return { d, head, top: Math.ceil(steps / 2) - 1, tip, corner: lift === 3.5, spine }
  }
  // 相邻柱在下沿搭接一格，陡坡和起翘处也没有对角漏缝。每个位置只留一层屋皮。
  const cells = Array.from({ length: width * depth }, (_, i) =>
    column(west + (i % width), north + Math.floor(i / width)),
  )
  const get = (x: number, z: number) =>
    x < west || x >= west + width ? undefined : cells[(z - north) * width + x - west]
  return (x: number, y: number, z: number) => {
    const c = get(x, z)
    if (!c) return
    const below = c.top - y
    if (below < 0) {
      if (c.tip || c.corner) return below === -1 ? "bead" : below >= -3 ? "pin" : undefined
      if (c.spine && below === -1 && (x - west + z - north) % 6 === 0) return "bead"
      return
    }
    if (!below) return c.head
    if (below === 1) return c.spine ? edge : !c.d ? "fascia" : tile
    if (c.d === 1) return "tie"
    if (below === 2 && !c.d) return (x - west + z - north) % 2 === 0 ? "rafter" : "tie"
    if (
      y >=
      Math.min(
        get(x - 1, z)?.top ?? Infinity,
        get(x + 1, z)?.top ?? Infinity,
        get(x, z - 1)?.top ?? Infinity,
        get(x, z + 1)?.top ?? Infinity,
      )
    )
      return tile
  }
}
const cache = new WeakMap<Params, ReturnType<typeof surface>>()
export const joinedTiles: Fill = {
  name: "连檐瓦顶",
  preview: "celadon",
  apply({ local, params }) {
    let sample = cache.get(params)
    if (!sample) cache.set(params, (sample = surface(params)))
    return sample(Math.floor(local[0]), Math.floor(local[1]), Math.floor(local[2]))
  },
}
