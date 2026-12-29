import { defineBuilding } from "astra-canvas"
import block from "./block/scene.ts"
import grove from "@/shared/nature/trees/grove"
import district from "@/shared/architecture/modern/district"
import tree from "@/shared/nature/trees/cherry-tree"
import helix from "@/shared/architecture/modern/helix-tower"
import curtain from "@/shared/architecture/modern/office"
import cascade from "@/shared/architecture/modern/apartments"

export default defineBuilding({
  name: "河畔新区",
  selection: "west",
  seed: 9,
  catalog: { block, district, grove, helix, curtain, cascade, tree },
  cameras: [
    {
      id: "plan",
      name: "划分地块",
      eye: [0, 270, 0.01],
      target: [0, 0, 0],
      ortho: 330,
      fov: 40,
      rect: [0, 0, 0.55, 1],
    },
    {
      id: "eye",
      name: "街区鸟瞰",
      eye: [180, 168, 202],
      target: [0, 12, 0],
      fov: 42,
      ortho: 500,
      rect: [0.55, 0, 0.45, 1],
    },
  ],
  build({ place, seedFor }) {
    return [
      { kind: "box", id: "ground", name: "城市用地", center: [0, -0.5, 0], size: [208, 1, 224], fill: "grass" },
      { kind: "box", id: "river", name: "河流", center: [0, -0.5, 0], size: [208, 1, 24], fill: "lagoon" },
      { kind: "box", id: "bridge", name: "中央桥", center: [0, 0.5, 0], size: [12, 1, 28], fill: "asphalt" },
      place("west", block, { seed: seedFor("west"), transform: { translate: [-33, 0, -62] } }),
      place("east", grove, {
        params: { width: 54, depth: 80 },
        seed: seedFor("east"),
        transform: { translate: [65, 0, -62] },
      }),
    ]
  },
})
