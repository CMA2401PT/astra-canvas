import type { Building, BuildContext, Instance, Parameters } from "./building.ts"

export interface Lot {
  id: string
  seed: number
  column: number
  row: number
  width: number
  depth: number
  x: number
  z: number
}
export interface Plan {
  width: number
  depth: number
  designs: readonly Building[]
  spacing: number | [number, number]
  margin?: number
  density?: number
  /** Floor height of each lot in local space. */
  ground?: number | ((lot: Lot) => number)
  params?: (design: Building, lot: Lot) => Parameters
  rotate?: boolean
  prefix?: string
}

/** Subdivide an origin-centred rectangle, then try designs in deterministic
 * order. Measure each candidate using the same parameters and seed as placement. */
export function lots({ place, measure, random, seedFor }: BuildContext, plan: Plan): Instance[] {
  const { width, depth, designs, spacing, margin = 0, density = 1, ground = 0, prefix = "lot" } = plan
  const [sx, sz] = typeof spacing === "number" ? [spacing, spacing] : spacing
  if (![width, depth, sx, sz].every((n) => Number.isFinite(n) && n > 0) || !(margin >= 0) || !designs.length)
    throw Error("地块需要正尺寸、非负退界和至少一个建筑文件")
  const cols = Math.max(1, Math.floor(width / sx)),
    rows = Math.max(1, Math.floor(depth / sz))
  if (cols * rows > 100000) throw Error("单次排布超过十万块地，请调大间距或缩小范围")
  const w = width / cols,
    d = depth / rows
  const output: Instance[] = []
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const id = prefix + "-" + i + "-" + j
      if (random(id + "/density") >= density) continue
      const seed = seedFor(id)
      const lot: Lot = {
        id,
        seed,
        column: i,
        row: j,
        width: w - 2 * margin,
        depth: d - 2 * margin,
        x: (i + 0.5) * w - width / 2,
        z: (j + 0.5) * d - depth / 2,
      }
      if (lot.width <= 0 || lot.depth <= 0) continue
      // Shuffle locally. Adding a choice in one lot cannot consume a neighbour's randomness.
      const order = designs
        .map((design) => ({ design, rank: random(id + "/" + (design.namespace ?? design.name)) }))
        .sort((a, b) => a.rank - b.rank)
      choose: for (const { design } of order) {
        const params = plan.params?.(design, lot)
        const angle = Math.floor(random(id + "/turn") * 4) * 90
        for (const rotate of plan.rotate ? [angle, (angle + 90) % 360] : [0]) {
          const box = measure(design, { seed, params, transform: { rotate } })
          if (box.size[0] > lot.width + 1e-8 || box.size[2] > lot.depth + 1e-8) continue
          const y = typeof ground === "number" ? ground : ground(lot)
          output.push(
            place(id, design, {
              seed,
              params,
              transform: { rotate, translate: [lot.x - box.center[0], y - box.min[1], lot.z - box.center[2]] },
            }),
          )
          break choose
        }
      }
    }
  return output
}
