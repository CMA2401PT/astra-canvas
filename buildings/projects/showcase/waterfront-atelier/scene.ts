import { defineBuilding, type Node } from "astra-canvas"
import lotus from "@/shared/nature/water/paradise-lotus"
import { waterway } from "./waterway.ts"
import terrace, { courtDepth } from "./terrace/scene.ts"
import bastion from "./bastion/scene.ts"
import { basin, peaks, stone } from "./banks.ts"
import { bedFill, gardens } from "./garden.ts"
import { market, silks, stall, stringLights, votive } from "./market.ts"
import { bed, edge, flight, quay, sill, south, stairFoot, towerX, towerZ } from "./plan.ts"

export default defineBuilding({
  name: "听云渡 · 东方水岸与合坡画卷",
  namespace: "waterfront-atelier",
  environment: "ink",
  seed: 372,
  params: { rise: 16, tone: 0, lift: 14, blossom: 1 },
  normalize(p) {
    return {
      rise: Math.max(13, Math.min(22, Math.round(p.rise))),
      lift: Math.max(0, Math.min(sill.h - 1, Math.round(p.lift))),
      tone: +!!p.tone,
      blossom: +!!p.blossom,
    }
  },
  cameras: [
    {
      id: "panorama",
      name: "两岸长卷",
      rect: [0, 0, 0.69, 1],
      eye: [-180, 322, 230],
      target: [0, 22, -22],
      ortho: 228,
      fitAspect: 1.22,
      fov: 37,
    },
    {
      id: "canal",
      name: "穿券望埠",
      rect: [0.69, 0, 0.31, 0.43],
      eye: [4.6, 3.3, -0.8],
      target: [36, 8.5, -3.4],
      fov: 81,
    },
    {
      id: "terrace",
      name: "拾级听云",
      rect: [0.69, 0.43, 0.31, 0.57],
      eye: [23, 163, 36],
      target: [0, 24, -78],
      ortho: 105,
      fitAspect: 0.97,
      fov: 40,
    },
  ],
  palette: { ...stone, ...silks },
  fills: {
    quay: { name: "青江、两岸与船埠", preview: "jade", apply: basin },
    peaks: { name: "叠翠", preview: "ledge", apply: peaks },
    votive: { name: "河灯", preview: "wick", apply: votive },
    stall: { name: "果市", preview: "red", apply: stall },
    festoon: { name: "沿江灯索", preview: "lamp", apply: stringLights },
    bedFill: { name: "花池", preview: "moss", apply: bedFill },
  },
  build(ctx) {
    const {
      params: { rise, tone, lift, blossom },
      place,
      measure,
      seed,
    } = ctx
    const { run, rail } = flight(rise, tone)
    const front = stairFoot - run - 1
    const north = Math.min(-111, front - courtDepth)
    const parts: Node[] = [
      {
        id: "canal",
        kind: "box",
        fill: "quay",
        params: { north, run, rail, tone, lift, layoutSeed: seed },
        size: [2 * edge + 1, quay + 4 - bed, south + 1 - north],
        center: [0.5, (quay + 4 + bed) / 2, (south + 1 + north) / 2],
      },
      ...[-1, 1].map((s) => ({
        id: s < 0 ? "west-hills" : "east-hills",
        kind: "box" as const,
        fill: "peaks",
        params: { north },
        size: [61, 52, -50 - north] as const,
        center: [s * 75 + 0.5, quay + 27, (north - 50) / 2] as const,
      })),
      place("high-court", terrace, {
        params: { rise, tone, blossom },
        transform: { translate: [0, quay, front] },
      }),
      place("headland", bastion, { params: { tone }, transform: { translate: [towerX, quay, towerZ] } }),
      ...waterway(ctx),
      ...market(ctx),
      ...gardens(ctx, north),
    ]
    const leaf = 1 - measure(lotus).min[1]
    for (const [x, z] of [
      [-31, -5],
      [87, -6],
    ]) {
      parts.push(place("lotus-" + x, lotus, { transform: { translate: [x, leaf, z] } }))
    }
    parts.push(place("lotus-falls", lotus, { transform: { translate: [-76, quay + leaf, -59], scale: 0.7 } }))
    return parts
  },
})
