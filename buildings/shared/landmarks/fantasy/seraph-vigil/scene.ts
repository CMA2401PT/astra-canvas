import { defineBuilding, defineSchematic, type Node, type Sample } from "astra-canvas"
import wings, { clamp, wingPlan } from "../../../parts/special/seraph-wings/scene.ts"
import sword, { bladePlan } from "../../../props/decor/seraph-blade/scene.ts"
import oracle from "./oracle/model.schem"
import vow from "./vow/model.schem"
import vigil from "./vigil/model.schem"
import war from "./war/model.schem"

// 人物的面容、手掌和衣褶按原比例保存。已沿背面拆下双翼、剑刃，肩胛和手腕各自定位。
// 来自 ANGEL04、AngelSTv7、AngelSTv18、WarAngelST160 的独立雕刻。
const bodies = [oracle, vow, vigil, war].map((model, i) =>
  defineSchematic(["捧盏", "垂绶", "守望", "执剑"][i], model, {
    anchor: "min",
    namespace: "seraph-figure-" + i,
  }),
)
const sockets = [
  { x: 38, z: 38, back: -7, shoulder: 117, r: 39 },
  { x: 40, z: 36, back: -9, shoulder: 105, r: 37 },
  { x: 45, z: 41, back: -6, shoulder: 106, r: 46 },
  { x: 54, z: 42, back: -12, shoulder: 110, r: 35 },
]
const defaults = { pose: 2, reach: 96, fold: 0, sweep: -11, tone: 0, rise: 7, blades: 1, length: 84 }
export function vigilPlan(options: Partial<typeof defaults> = {}) {
  const p = { ...defaults, ...options }
  const pose = clamp(p.pose, 0, 3),
    rise = clamp(p.rise, 0, 28)
  const { x, z, back, r, shoulder } = sockets[pose]
  return { pose, rise, r, x, z, back, shoulder: shoulder + rise, tone: clamp(p.tone, 0, 3), wrist: rise + 70 }
}
function pedestal({ local, params: p }: Sample) {
  const [x, y, z] = local.map(Math.floor)
  const a = Math.abs(x),
    b = Math.abs(z),
    d = Math.round(Math.max(a, b, (a + b) / Math.SQRT2))
  const edge = p.r - d
  if (edge < 0) return
  if (!y || y === p.rise - 1) return edge === 1 ? "gold" : "marble"
  const corner = Math.abs(Math.max(a, b) * (Math.SQRT2 - 1) - Math.min(a, b))
  if (corner < 1.5) return "gold"
  if (edge === 0 && corner >= 3) return
  if (y === 1 || y === p.rise - 2) return "marble"
  if (edge < 3 && !(Math.min(a, b) % 8)) return "lamp"
  return ["pearl", "aqua", "dark", "carmine"][p.tone]
}
export default defineBuilding({
  namespace: "shared-seraph-vigil",
  name: "守望 · 四相天使像",
  environment: "ink",
  params: defaults,
  normalize(params): Record<string, number> {
    const { pose, rise, tone } = vigilPlan(params)
    const { reach, fold, sweep } = wingPlan({ ...params, reach: clamp(params.reach, 54, 115) })
    const result = { pose, rise, tone, reach, fold, sweep }
    // 只有执剑像有剑。别的姿态不能把剑长算成已经满足的条件。
    if (pose !== 3) return result
    return params.blades
      ? { ...result, blades: 1, length: bladePlan(params).length }
      : { ...result, blades: 0 }
  },
  palette: {
    marble: { name: "雕栏", color: "#d9d7d6", java: "minecraft:chiseled_quartz_block" },
    pearl: { name: "珠白", color: "#c4c2bd", java: "minecraft:polished_diorite" },
    aqua: { name: "铜绿", color: "#468c7a", java: "minecraft:waxed_oxidized_cut_copper" },
    dark: { name: "玄石", color: "#372e45", java: "minecraft:polished_blackstone_bricks" },
    carmine: { name: "朱砂", color: "#b53e37", java: "minecraft:red_terracotta" },
    gold: { name: "金边", color: "#efb24c", java: "minecraft:gold_block" },
    lamp: { name: "环灯", color: "#defefa", glow: 0.6, java: "minecraft:sea_lantern" },
  },
  fills: { pedestal: { name: "八棱束腰座", preview: "marble", apply: pedestal } },
  cameras: [
    {
      id: "main",
      name: "全景",
      target: [0.5, 98, 0.5],
      eye: [-98, 224, 519],
      fov: 38,
      ortho: 355,
      rect: [0, 0, 1, 1],
    },
  ],
  build({ params: p, place }) {
    const { pose, rise, r, x, z, back, shoulder, tone, wrist } = vigilPlan(p)
    const nodes: Node[] = []
    if (rise)
      nodes.push({
        id: "base",
        kind: "box",
        fill: "pedestal",
        params: { r, rise, tone },
        center: [0.5, rise / 2, 0.5],
        size: [2 * r + 1, rise, 2 * r + 1],
      })
    nodes.push(
      place("wings", wings, {
        params: { reach: clamp(p.reach, 54, 115), fold: p.fold, sweep: p.sweep, tone },
        transform: { translate: [0, shoulder, back] },
      }),
    )
    nodes.push(place("figure", bodies[pose], { transform: { translate: [-x, rise, -z] } }))
    if (pose === 3 && p.blades)
      for (const side of [-1, 1]) {
        nodes.push(
          place(side < 0 ? "left-sword" : "right-sword", sword, {
            params: { length: p.length, width: 7, lean: 114, yaw: side * 38, tone: 1 },
            transform: { translate: [side * 29, wrist, 1] },
          }),
        )
      }
    return nodes
  },
})
