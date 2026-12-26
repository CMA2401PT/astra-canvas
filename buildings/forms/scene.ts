import { defineBuilding, type Node, type Point } from "astra-canvas"
import portal from "./portal/scene.ts"
import petal from "./petal/scene.ts"
import spire from "./spire/scene.ts"
import island from "./island/scene.ts"

function radial(angle: number, y: number, r: number): Point {
  const a = (angle * Math.PI) / 180
  return [r * Math.sin(a), y, r * Math.cos(a)]
}

export default defineBuilding({
  name: "镜池莲灯",
  params: { twist: 112, rise: 9 },
  catalog: { portal, petal, spire, island },
  cameras: [
    {
      id: "hero",
      name: "莲灯",
      eye: [94, 129, 228],
      target: [0, 44, 0],
      ortho: 145,
      fov: 35,
      rect: [0, 0, 0.67, 1],
    },
    {
      id: "overhead",
      name: "八重莲",
      eye: [0, 226, 0.1],
      target: [0, 10, 0],
      ortho: 115,
      fov: 35,
      rect: [0.67, 0, 0.33, 0.5],
    },
    { id: "gate", name: "入园", eye: [9, 10, 63], target: [-2, 17, 24], fov: 40, rect: [0.67, 0.5, 0.33, 0.5] },
  ],
  build({ place, params, seedFor }) {
    const parts: Node[] = [
      { id: "pedestal", kind: "cylinder", center: [0, -1, 0], radius: 50, height: 2, fill: "slate" },
      { id: "pool", kind: "cylinder", center: [0, 0.5, 0], radius: 49, height: 1, fill: "water" },
      { id: "rim", kind: "ring", center: [0, 0.5, 0], radius: 49, tube: 1, fill: "marble" },
      { id: "base", kind: "cylinder", center: [0, 1.5, 0], radius: 34, topRadius: 31, height: 3, fill: "marble" },
      { id: "trim", kind: "cylinder", center: [0, 3.5, 0], radius: 31, height: 1, fill: "gold" },
      { id: "floor", kind: "cylinder", center: [0, 4.5, 0], radius: 30, height: 1, fill: "porcelain" },
      { id: "inner", kind: "cylinder", center: [0, 13, 0], radius: 16, height: 16, fill: "patina" },
      { id: "drum", kind: "cylinder", center: [0, 21.5, 0], radius: 28, height: 1, fill: "slate" },
      { id: "frieze", kind: "ring", center: [0, 22, 0], radius: 28, tube: 0.9, fill: "brass" },
    ]
    for (let i = 0; i < 8; i++) {
      const rotate = i * 45
      parts.push(
        place("gate" + i, portal, { transform: { rotate, translate: radial(rotate, 5, 25) } }),
        place("outer" + i, petal, { params: { rise: params.rise }, transform: { rotate, translate: [0, 21, 0] } }),
        place("inner" + i, petal, {
          params: { rise: params.rise + 7 },
          transform: { rotate: rotate + 22.5, translate: [0, 25, 0], scale: [0.72, 1, 0.72] },
        }),
        {
          id: "walk" + i,
          kind: "box",
          center: [0, 2.5, 39],
          size: [8, 3, 20],
          transform: { rotate },
          fill: "marble",
        },
        {
          id: "pave" + i,
          kind: "box",
          center: [0, 3.65, 40],
          size: [4, 1, 18],
          transform: { rotate },
          fill: "slate",
        },
      )
      parts.push(
        place("island" + i, island, {
          seed: seedFor("island" + i),
          transform: { translate: radial(rotate + 22.5, 0, 40) },
        }),
        {
          id: "door" + i,
          kind: "box",
          center: [0, 10, 16],
          size: [8, 10, 2],
          transform: { rotate },
          fill: "graphite",
        },
        {
          id: "jamb" + i,
          kind: "box",
          center: [0, 10, 17],
          size: [0.7, 10, 0.7],
          sampling: "touch",
          transform: { rotate },
          fill: "brass",
        },
        {
          id: "fan" + i,
          kind: "cylinder",
          center: [0, 0, 0],
          radius: 4,
          height: 1.8,
          transform: { rotate: [90, rotate, 0], translate: radial(rotate, 15, 16) },
          fill: "gold",
        },
        {
          id: "pendant" + i,
          kind: "line",
          points: [
            [0, 14, 22],
            [0, 21, 22],
          ],
          radius: 0.24,
          sampling: "touch",
          transform: { rotate },
          fill: "brass",
        },
        { id: "lamp" + i, kind: "point", center: [0, 14, 22], radius: 1.5, transform: { rotate }, fill: "light" },
      )
    }
    parts.push(place("spire", spire, { params: { twist: params.twist }, transform: { translate: [0, 22, 0] } }))
    return parts
  },
})
