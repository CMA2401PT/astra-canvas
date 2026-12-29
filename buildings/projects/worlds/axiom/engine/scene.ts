import { defineBuilding } from "astra-canvas"
import bank from "./bank/scene.ts"
import crankshaft from "./crankshaft/scene.ts"
import { crankPose, driveEnd, outletY, passageEnd, rear, shaftFrame } from "./crankshaft/layout.ts"
import crankcase from "./crankcase/scene.ts"
import passages from "./passages/scene.ts"

export default defineBuilding({
  name: "星动 · V8 分解图",
  namespace: "axiom-v8",
  seed: 806,
  params: { guides: 1, phase: 0, spread: 1 },
  catalog: { bank, crankshaft, crankcase, passages },
  cameras: [
    {
      id: "engine",
      name: "分解总图",
      eye: [0, 1700, 283.1],
      target: [0, 178, 283],
      fov: 38,
      ortho: 766,
      fitAspect: 1.75,
      rect: [0, 0, 1, 1],
    },
    {
      id: "side",
      name: "曲轴箱剖面",
      eye: [246, 1122, -375],
      target: [-44, 172, 190],
      fov: 40,
      ortho: 860,
      fitAspect: 1.53,
      rect: [0, 0, 1, 1],
    },
    {
      id: "timing",
      name: "配气机构",
      eye: [496, 768, 136],
      target: [433, 174, 36],
      fov: 38,
      ortho: 260,
      rect: [0, 0, 1, 1],
    },
    {
      id: "stroke",
      name: "活塞行程",
      eye: [317, 825, 207.1],
      target: [317, 196, 207],
      fov: 35,
      ortho: 310,
      fitAspect: 1.35,
      rect: [0, 0, 1, 1],
    },
    {
      id: "drive",
      name: "动力输出",
      eye: [0, 951, 409.1],
      target: [0, 178, 409],
      fov: 40,
      ortho: 484,
      fitAspect: 1.34,
      rect: [0, 0, 1, 1],
    },
    {
      id: "cross",
      name: "轴心连廊",
      eye: shaftFrame(0.5, -1, driveEnd - 10),
      target: [0.5, outletY, passageEnd + 5],
      fov: 65,
      rect: [0, 0, 1, 1],
    },
    {
      id: "shaft",
      name: "六角飞行井",
      eye: [0, 295, 485.1],
      target: [0, 231, 485],
      fov: 64,
      rect: [0, 0, 1, 1],
    },
    {
      id: "oil",
      name: "轴心油道",
      eye: shaftFrame(0, -1.5, rear + 6),
      target: shaftFrame(0, 0, driveEnd - 2),
      fov: 64,
      rect: [0, 0, 1, 1],
    },
  ],
  build({ place, params: { phase, guides, spread } }) {
    return [
      place("left", bank, { name: "左列", transform: { scale: [-1, 1, 1] }, params: { spread, guides } }),
      place("right", bank, { name: "右列", params: { spread, guides } }),
      place("case", crankcase),
      place("crank", crankshaft, { transform: crankPose, params: { phase } }),
      place("passages", passages),
    ]
  },
})
