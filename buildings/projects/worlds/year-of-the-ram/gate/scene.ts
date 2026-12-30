import { defineBuilding } from "astra-canvas"
import { at } from "./mason.ts"
import rampart from "./rampart/scene.ts"
import court from "./court/scene.ts"
import garden from "./garden/scene.ts"
import portals from "./portals/scene.ts"
import approach from "./approach/scene.ts"

export default defineBuilding({
  name: "开泰天门",
  namespace: "kaitai",
  environment: "ink",
  seed: 270206,
  build() {
    return [
      at("garden", garden, [0, 64, 0]),
      at("court", court, [0, 78, 0]),
      at("steps", approach, [0, 64, -52]),
      at("pagoda", portals, [-32, 78, -184], { route: 0 }),
      at("fireworks", portals, [0, 78, -184], { route: 1 }),
      at("carp", portals, [32, 78, -184], { route: 2 }),
      at("gate", rampart, [0, 78, -119]),
    ]
  },
  cameras: [
    { id: "front", name: "天门开", eye: [0.5, 89, 8], target: [0.5, 93, -119], fov: 48, rect: [0, 0, 1, 1] },
    { id: "stairs", name: "玉陛", eye: [0.5, 66.62, -52.5], target: [0.5, 97, -119], fov: 56, rect: [0, 0, 1, 1] },
    { id: "watch", name: "登阙", eye: [103, 121, -181], target: [38, 87, -128], fov: 48, rect: [0, 0, 1, 1] },
    { id: "north", name: "灯宫", eye: [-32, 102, -137], target: [0, 86, -180], fov: 63, rect: [0, 0, 1, 1] },
    { id: "portal", name: "入梦", eye: [0.5, 80.62, -151], target: [0.5, 86, -184], fov: 66, rect: [0, 0, 1, 1] },
    { id: "aerial", name: "北城全图", eye: [0.5, 312, -129.49], target: [0.5, 64, -129.5], ortho: 170, fov: 42, rect: [0, 0, 1, 1] },
  ],
})
