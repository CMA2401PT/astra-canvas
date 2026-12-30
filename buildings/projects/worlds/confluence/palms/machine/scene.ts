import { defineBuilding } from "astra-canvas"
import { digits } from "../pose.ts"
import { forearm } from "./arm.ts"
import { digit } from "./digits.ts"
import { metals } from "./lathe.ts"

export default defineBuilding({
  name: "机手 · 时间在指尖",
  namespace: "confluence-watchmaker",
  environment: "coast",
  palette: metals,
  build() {
    return [
      { id: "clock", kind: "group", name: "齿轮和表盘", children: forearm() },
      ...digits.map((d) => ({ id: d.id, kind: "group" as const, name: d.label, children: digit(d) })),
    ]
  },
  cameras: [
    { id: "offer", name: "托起", eye: [97, 212, 400], target: [90, 107, 0], fov: 41, rect: [0, 0, 0.54, 1] },
    {
      id: "inside",
      name: "拇指",
      eye: [-97, 329, -125],
      target: [90, 108, 15],
      fov: 46,
      rect: [0.54, 0, 0.46, 0.5],
    },
    {
      id: "clock",
      name: "计时",
      eye: [103, 63, 138],
      target: [120, 56, -13],
      fov: 41,
      rect: [0.54, 0.5, 0.46, 0.5],
    },
  ],
})
