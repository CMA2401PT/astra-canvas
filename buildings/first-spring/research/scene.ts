import { fieldwork } from "./fieldwork.ts"
import { gardens } from "./wetlands.ts"
import { defineBuilding } from "astra-canvas"
import { Craft, camera } from "./craft.ts"
import { bridges, campusFills, paths, landscape } from "./grounds.ts"
import nursery from "./nursery/scene.ts"
import canopy from "./canopy/scene.ts"
import tower from "./tower/scene.ts"
import heatlab from "./heatlab/scene.ts"
import lodge from "./lodge/scene.ts"

export default defineBuilding({
  name: "候鸟园 · 人类科研站",
  namespace: "firstspring-gardens",
  seed: 2620,
  params: { bloom: 1 },
  palette: landscape,
  fills: campusFills,
  cameras: [
    { ...camera("campus", "候鸟园", [-154, 120, 235], [0, 39, -8], 42), rect: [0, 0, 0.66, 0.68] },
    { ...camera("tree", "母树与种库", [30, 23, 21], [31, 36, -9], 78), rect: [0.66, 0, 0.34, 0.34] },
    { ...camera("stair", "回燕塔", [-72, 113, -8], [-26, 96, -49], 60), rect: [0.66, 0.34, 0.34, 0.34] },
    { ...camera("court", "南门", [23, 16, 88], [25, 29, 8], 67), rect: [0, 0.68, 0.34, 0.32] },
    { ...camera("bay", "温室群", [-103, 37, 101], [-44, 12, 38], 52), rect: [0.34, 0.68, 0.32, 0.32] },
    {
      ...camera("map", "平面", [0, 240, 0.01], [0, 0, 0], 40, 183),
      fitAspect: 1.12,
      rect: [0.66, 0.68, 0.34, 0.32],
    },
  ],
  build({ place, params }) {
    const c = new Craft()
    paths(c, params.bloom)
    gardens(c.group("gardens", "涌泉花园"))
    c.parts.push(
      place("tower", tower, { transform: { translate: [-26, 0, -49] } }),
      place("corona", heatlab, { transform: { translate: [-72, 0, -43] } }),
      place("dormitory", lodge, { transform: { translate: [84, 0, -12] } }),
      place("nursery", nursery, { transform: { translate: [-52, 0, 15] } }),
      place("rose", canopy, { transform: { translate: [30, 0, -9] } }),
    )
    bridges(c.group("connector", "连桥"))
    fieldwork(c.group("field", "样本与观测"))
    return c.parts
  },
})
