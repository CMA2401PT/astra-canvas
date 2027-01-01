import { defineBuilding, type Node, type Point } from "astra-canvas"
import block, { blockPlan } from "@/shared/architecture/modern/city-block"
import house from "@/shared/architecture/modern/city-house"
import arcade from "@/shared/architecture/folk/harbor-arcade"
import pergola from "@/shared/parts/special/quay-pergola"
import boat from "@/shared/props/decor/sampan"
import tree from "@/shared/nature/trees/cloud-tree"
import cloudBank from "@/shared/nature/sky/cloud-bank"
import { coastFills, coastPalette, coastTerrain } from "./terrain.ts"
import { buildHarborWorks, harborFills } from "./harbor.ts"

export default defineBuilding({
  name: "潮生埠 · 山海阶城与骑楼早市",
  namespace: "tideway",
  environment: "coast",
  seed: 321,
  params: { peak: 15, interiors: 1, signs: 1, stage: 3, clouds: 1 },
  catalog: { house, block, arcade, pergola, tree, boat },
  palette: coastPalette,
  fills: {
    ...coastFills,
    ...harborFills,
  },
  cameras: [
    {
      id: "harbor",
      name: "山海全港",
      eye: [138, 192, 378],
      target: [0, 38, -6],
      ortho: 274,
      fitAspect: 1.38,
      fov: 38,
      avoidPanels: true,
      rect: [0, 0, 0.68, 1],
    },
    {
      id: "quay",
      name: "骑楼运河与早市",
      eye: [86, 46, 168],
      target: [18, 14, 38],
      ortho: 118,
      fitAspect: 1.53,
      fov: 42,
      rect: [0.68, 0, 0.32, 0.5],
    },
    {
      id: "street",
      name: "电车街口",
      eye: [-12, 14, 93],
      target: [-48, 15, 36],
      fov: 48,
      rect: [0.68, 0.5, 0.32, 0.5],
    },
  ],
  build(ctx) {
    const { place, params, seedFor, random } = ctx
    const streets: Node[] = []
    const doors: Point[] = []
    const { peak, interiors, stage, signs, clouds } = params
    let extent = 118

    function street(
      id: string,
      count: number,
      level: number,
      z: number,
      edgeX: number,
      direction: number,
      high: number,
      theme: number,
      depth: number,
    ) {
      const seed = seedFor(id),
        p = { count, rhythm: 0, peak: high, theme, depth, signs, stage, interiors }
      const { width, lots } = blockPlan(seed, p)
      const x = edgeX + Math.floor((direction * width) / 2)
      extent = Math.ceil(Math.max(extent, Math.abs(x) + width / 2 + 10))
      for (const lot of lots) doors.push([x + lot.x, level, z + lot.params.depth / 2])
      streets.push(place(id, block, { seed, params: p, transform: { translate: [x, level, z] } }))
    }

    street("ridge", 5, 13, -70, -7, 0, peak, 0, 40)
    street("kiln", 2, 7, -10, -28, -1, 7, 2, 36)
    street("exchange", 3, 7, -10, 0, 1, 10, 1, 38)
    street("market", 3, 1, 43, -12, -1, 5, 0, 32)
    street("pier", 2, 1, 39, 54, 1, 6, 2, 30)

    const nodes: Node[] = [coastTerrain(extent), ...buildHarborWorks(ctx, extent), ...streets]

    const plant = (id: string, x: number, y: number, z: number, h: number) => {
      if (doors.some(([u, v, w]) => Math.abs(v - y) <= 1 && Math.abs(u - x) < 5 && Math.abs(w - z) < 8)) return
      nodes.push(
        place(id, tree, {
          seed: seedFor(id),
          params: { height: h, width: h - 3, blossom: +(random(id) < 0.34) },
          transform: { translate: [x, y, z] },
        }),
      )
    }

    for (const x of [-extent + 10, -24, 96, extent - 12]) plant("elm-" + x, x, 7, -20, 20)
    for (const [z, y] of [
      [-48, 13],
      [9, 7],
    ]) {
      for (let x = -extent + 14; x < extent - 10; x += 24) {
        if (z !== -48 && Math.abs(x + 14) < 12) continue
        plant("tree-" + z + "-" + x, x, y, z, 13 + Math.round(6 * random("tr" + x)))
      }
    }
    for (const [x, z, y] of [
      [-102, -92, 15],
      [-58, -102, 18],
      [18, -101, 17],
      [76, -98, 16],
      [-extent + 8, 48, 1],
      [extent - 10, 46, 1],
    ]) {
      plant(`coast-pine-${x}-${z}`, x, y, z, 18)
    }

    if (clouds > 0) {
      nodes.push(
        place("north-cloud-west", cloudBank, {
          seed: seedFor("north-cloud-west"),
          params: { span: 98, rise: 34, depth: 52, puffs: 5, shear: 0.22, tone: 0 },
          transform: { translate: [-94, 112, -124], rotate: 6 },
        }),
        place("north-cloud-east", cloudBank, {
          seed: seedFor("north-cloud-east"),
          params: { span: 92, rise: 32, depth: 48, puffs: 5, shear: -0.18, tone: 0 },
          transform: { translate: [96, 106, -118], rotate: -8 },
        }),
      )
    }

    return nodes
  },
})
