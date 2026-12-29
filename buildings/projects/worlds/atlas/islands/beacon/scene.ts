import { importOBJ } from "astra-canvas"
import beacon from "./beacon.obj"
import materials from "./beacon.mtl"

export default importOBJ(beacon, {
  name: "白帆信标",
  namespace: "beacon",
  mtl: materials,
  materials: {
    lantern: { name: "夜航灯", color: "#bff6ff", pattern: "glass", glow: 0.53 },
    pearl: { name: "珠光铝", color: "#fffdf2", pattern: "metal", texture: 0.08 },
  },
})
