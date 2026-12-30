import { defineBuilding } from "astra-canvas"
import { sat } from "../forms.ts"
import { terracotta, stone, clay, carving } from "./stone.ts"
import { loom, braid } from "./loom.ts"
import { garden, garland } from "./garden.ts"

export default defineBuilding({
  name: "人手 · 白花和麦穗",
  namespace: "confluence-carver",
  environment: "coast",
  params: { ivy: 1, bloom: 1 },
  normalize: ({ ivy, bloom }) => ({ ivy: sat(ivy), bloom: sat(bloom) }),
  seed: 1028,
  palette: { ...terracotta, ...loom, ...garden },
  fills: { stone, clay },
  build(ctx) {
    return [
      {
        id: "west",
        kind: "group",
        transform: { scale: [-1, 1, 1] },
        children: [...carving(), ...braid(), ...garland(ctx)],
      },
    ]
  },
  cameras: [
    { id: "offer", name: "捧水", eye: [-97, 212, 400], target: [-90, 107, 0], fov: 41, rect: [0, 0, 0.54, 1] },
    {
      id: "inside",
      name: "掌中",
      eye: [97, 329, -125],
      target: [-90, 108, 15],
      fov: 46,
      rect: [0.54, 0, 0.46, 0.5],
    },
    {
      id: "thread",
      name: "织纹",
      eye: [-204, 67, 78],
      target: [-141, 39, -17],
      fov: 40,
      rect: [0.54, 0.5, 0.46, 0.5],
    },
  ],
})
