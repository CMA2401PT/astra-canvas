import { defineBuilding, floorPlate, seedFor, type BuildContext, type Node } from "astra-canvas"
import marquee from "../../../props/decor/marquee/scene.ts"
import { cityPlan, defaults, limit, pitch, uses, type CityPlan } from "./plan.ts"
import { interior, interiorPalette, interiorFills } from "./interior.ts"
import { shell, crown, awning, schemes } from "./facade.ts"

export { cityPlan, pitch, uses } from "./plan.ts"

function shop(plan: CityPlan, { place, measure }: BuildContext): Node[] {
  const { width, depth, floors, kind, signSeed: seed, plates } = plan
  const vertical = +(floors >= 5 && seedFor(seed, "hang") % 2 === 0)
  const options = { seed, params: { kind, vertical, compact: +(floors < 5) } }
  const [w, h] = measure(marquee, options).size.map(Math.round)
  const high = !vertical && floors >= 5 && seedFor(seed, "high") % 4 === 0
  const side = seedFor(seed, "side") % 2 ? -1 : 1
  const dx = vertical ? Math.floor(width * 0.25) : Math.floor((width - w) * 0.26)
  const y = high ? floors * pitch - h - 1 : Math.min(6, floors * pitch - h)
  const x = dx * side
  const nodes: Node[] = []
  // 顺着各层正面寻找最外的窗框，退台与斜面处用托架补足距离。
  const front = (u: number, level: number) => {
    let z = depth / 2
    while (z > 0 && !plates[level].inside(u, z - 1)) z--
    return z
  }
  let z = 0
  for (let i = Math.floor(y / pitch); i <= Math.floor((y + h - 1) / pitch); i++) {
    for (let u = x - Math.floor(w / 2); u <= x + Math.floor(w / 2); u++) z = Math.max(z, front(u, i))
  }
  for (const t of [y, y + h - 1]) {
    const u = x + (t === y ? -1 : 1) * Math.floor(w / 5)
    const a = front(u, Math.floor(t / pitch))
    if (z > a)
      nodes.push({
        kind: "box",
        id: "bracket-" + t,
        center: [u + 0.5, t + 0.5, (a + z) / 2],
        size: [1, 1, z - a],
        fill: "graphite",
      })
  }
  nodes.push(
    place("sign", marquee, {
      ...options,
      name: uses[kind] + "灯牌",
      transform: { translate: [x + 0.5, y, z] },
    }),
  )
  return nodes
}

export default defineBuilding({
  name: "港街楼房",
  seed: 31,
  params: defaults,
  parcel: { min: 28, max: 64 },
  palette: interiorPalette,
  fills: {
    ...interiorFills,
    shell: { name: "楼板与立面", preview: "limestone", apply: shell },
    awning: { name: "条纹遮阳蓬", preview: "patina", apply: awning },
    crown: { name: "屋顶和塔冠", preview: "brick", apply: crown },
  },
  build(ctx) {
    const { seed, params: p } = ctx
    const plan = cityPlan(seed, p)
    const { width, depth, floors, kind, tone, style, form, plates, bay } = plan
    const stage = limit(p.stage, 0, 3)
    if (!stage) return [{ ...plan.body.mesh, id: "hull", name: "原始体量", fill: schemes[tone][0] }]
    const fitted = stage === 3 && !!p.interiors
    const args = {
      width,
      depth,
      floors,
      form,
      kind,
      style,
      tone,
      bay,
      stage,
      houseSeed: seed,
      links: p.links,
      west: p.west,
      east: p.east,
      interiors: +fitted,
    }
    const count = p.cut > 0 ? limit(p.cut, 1, floors) : floors
    const nodes: Node[] = []
    for (let i = 0; i < count; i++) {
      const h = stage === 1 ? 1 : pitch
      const children: Node[] = []
      // 用楼板的无重叠矩形覆盖显示体量。退层处还要包含下层露出的屋面。
      const cover =
        stage === 1 || !i
          ? plates[i]
          : floorPlate(
              [
                [-width / 2, -depth / 2],
                [width / 2, -depth / 2],
                [width / 2, depth / 2],
                [-width / 2, depth / 2],
              ],
              (x, z) => plates[i].inside(x, z) || plates[i - 1].inside(x, z),
            )
      for (const [j, r] of cover.rectangles.entries())
        children.push({
          id: "skin-" + i + "-" + j,
          kind: "box",
          fill: "shell",
          params: { ...args, level: i },
          center: [r.x + r.width / 2, h / 2, r.z + r.depth / 2],
          size: [r.width, h, r.depth],
        })
      if (fitted)
        children.push(
          ...interior({
            width,
            depth,
            kind,
            seed: p.interiorSeed < 0 ? seed : Math.floor(p.interiorSeed),
            floor: i,
            pitch,
            top: i === floors - 1,
            inside: (x, z) =>
              plates[i].inside(x, z, 2) && !(i > 1 && (p.west === i || p.east === i) && z >= 2 && z <= 4),
          }),
        )
      nodes.push({
        kind: "group",
        id: "floor-" + i,
        name: i + 1 + " 层 · " + uses[kind],
        transform: { translate: [0, i * pitch, 0] },
        children,
      })
    }
    if (stage === 3) {
      const span = 2 * Math.floor(width * 0.32)
      nodes.push({
        id: "store",
        kind: "box",
        fill: "awning",
        params: { tone },
        size: [span, 2, 4],
        center: [0, 1, 2],
        transform: { translate: [0, 4, depth / 2] },
      })
      if (p.signs && p.cut <= 0) nodes.push(...shop(plan, ctx))
    }
    if (p.cut <= 0 && stage > 1) {
      const y = floors * pitch
      nodes.push({
        id: "terrace",
        kind: "group",
        transform: { translate: [0, y, 0] },
        children: plates[floors - 1].rectangles.map((r, j) => ({
          id: "terrace-" + j,
          kind: "box",
          fill: "shell",
          params: { ...args, level: floors },
          center: [r.x + r.width / 2, 1.5, r.z + r.depth / 2],
          size: [r.width, 3, r.depth],
        })),
      })
      if (stage === 3 && plan.crown < 4) {
        const h = [17, 26, 14, 9][plan.crown]
        nodes.push({
          id: "top",
          kind: "box",
          fill: "crown",
          params: { tone, crown: plan.crown },
          size: [14, h, 12],
          center: [0, h / 2, 0],
          transform: { translate: [0, y + 1, 0] },
        })
      }
    }
    return nodes
  },
})
