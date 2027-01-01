import { defineBuilding, terrainField, type Node } from "astra-canvas"
import { Joinery } from "@/shared/lib/joinery.ts"
import house from "@/shared/architecture/modern/city-house"
import depot from "@/shared/architecture/modern/metro-depot"
import inn from "@/shared/architecture/classical/arc-mansard"
import cottage, { cottagePlan } from "@/shared/architecture/folk/glade-cottage"
import lookout from "@/shared/architecture/folk/metro-lookout"
import lift, { liftPlan } from "@/shared/parts/special/glade-lift"
import wheel from "@/shared/landmarks/monument/star-wheel"
import balloon from "@/shared/props/decor/glade-balloon"
import beacon from "@/shared/props/lighting/haru-beacon"
import cherry from "@/shared/nature/trees/cherry-tree"
import grove from "@/shared/nature/trees/grove"
import block from "./block/scene.ts"
import { enamel, streetFills, streetLife } from "./street.ts"
import { quay, waterfront } from "./quay.ts"
import { upperMast } from "./site.ts"
import { colors, landscape, summit, valley } from "./valley.ts"
import { network, roadPaint } from "./roads.ts"
import { forestFills, needles, woodland } from "./woodland.ts"

export default defineBuilding({
  name: "松湾镇 · 山水路网与河谷小镇",
  namespace: "landscape-town",
  environment: "coast",
  selection: "ramp",
  seed: 1625,
  params: { peak: 24, waterways: 1, lakeDepth: 5, rise: 11, blossom: 1 },
  normalize(p) {
    return {
      peak: Math.max(12, Math.min(30, Math.round(p.peak))),
      lakeDepth: Math.max(1, Math.min(6, p.lakeDepth)),
      rise: Math.max(9, Math.min(16, Math.round(p.rise))),
    }
  },
  catalog: { "city-house": house, "glade-cottage": cottage, "cherry-tree": cherry, "star-wheel": wheel, grove, block },
  palette: { ...colors, ...needles, ...enamel },
  fills: { ...landscape, ...waterfront, ...roadPaint, ...forestFills, ...streetFills },
  cameras: [
    {
      id: "overview", name: "松岭与鹭湖", eye: [120, 297, 226], target: [0, 6, 0],
      ortho: 208, fitAspect: 1.28, fov: 42, rect: [0, 0, 0.68, 1], avoidPanels: true,
    },
    {
      id: "promenade", name: "湖滨花街", eye: [53, 8, -50], target: [51, 12, 6],
      fov: 75, rect: [0.68, 0, 0.32, 0.5],
    },
    {
      id: "viaduct", name: "高架与白鹭桥", eye: [35, 20, 69], target: [0, 8, 5],
      fov: 55, rect: [0.68, 0.5, 0.32, 0.5],
    },
  ],
  build(ctx) {
    const { params: { peak, waterways, lakeDepth, rise, blossom }, place } = ctx
    const land = valley(peak, waterways, lakeDepth)
    const field = terrainField(land)
    const j = new Joinery()
    const parts: Node[] = [
      land, ...network(field, rise), ...(waterways ? quay(field) : []),
      place("station", depot, {
        name: "松湾站", params: { bays: 3, court: 13, tower: 1, tone: 0 },
        transform: { translate: [-82, 0, -14] },
      }),
      place("boulevard", block, { params: { blossom }, transform: { translate: [-25, 0, -24] } }),
      place("inn", inn, {
        name: "河湾旅馆", params: { bays: 5, depth: 17, floors: 2, tone: 1 },
        transform: { translate: [-12, 0, 44] },
      }),
      // The half-cell offset keeps the diagonals of the twelve spokes face-connected.
      place("wheel", wheel, { params: { radius: 16, cabins: 12 }, transform: { translate: [67.5, 0, 5] } }),
      place("balloons", balloon, {
        params: { radius: 5, bunch: 1, tether: 17, drift: -7, tone: 0 },
        transform: { translate: [46, 0, 8] },
      }),
    ]
    for (const [x, z] of [[-100, 11], [-63, 11], [90, 35]]) {
      parts.push(place("beacon-" + x, beacon, {
        params: { width: 9, height: 5, tone: 1 }, transform: { translate: [x, 0, z] },
      }))
    }

    // Local +Z becomes north. Account for the lift's (0.5, 0.5) centre when reversing it.
    const top = summit(peak)
    const span = { run: 50, rise: top, gauge: 4, tone: 0, station: 1 }
    const { run } = liftPlan(span)
    parts.push(
      place("lift", lift, {
        params: span, transform: { translate: [upperMast[0] + 1, 0, upperMast[1] + 1 + run], rotate: 180 },
      }),
      place("lookout", lookout, {
        params: { span: 7, stages: 2, snow: 1 }, transform: { translate: [4, top, -72] },
      }),
    )
    for (const [x, y, z, tone] of [[44, 0, 53, 0], [62, 0, 45, 1], [-94, 6, -41, 0]]) {
      const params = { width: 13, depth: y ? 9 : 11, stilts: 2, pitch: 2, tone }
      const { front, stilts } = cottagePlan(params)
      parts.push(place("cottage-" + x, cottage, { params, transform: { translate: [x, y, z] } }))
      j.stairFlight("cottage-steps-" + x, {
        at: [x + 0.5, y, z + front + stilts + 1],
        width: 5,
        rise: stilts,
        run: stilts,
        rotate: 180,
        treadFill: "oak",
        cheekFill: "wood",
      })
    }
    j.stairFlight("trail-steps", {
      at: [-81, 0, -34.5],
      width: 3,
      rise: 5,
      run: 5,
      rotate: -90,
      treadFill: "coping",
      cheekFill: "ashlar",
    })
    return [...parts, ...j.parts, ...woodland(ctx, field), ...streetLife(rise)]
  },
})
