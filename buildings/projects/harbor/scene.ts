import { defineBuilding, type Node } from "astra-canvas"
import district from "@/shared/architecture/modern/district"
import curtain from "@/shared/architecture/modern/office"
import helix from "@/shared/architecture/modern/helix-tower"
import cascade from "@/shared/architecture/modern/apartments"
import tree from "@/shared/nature/trees/street-tree"
import ocean from "./ocean/scene.ts"
import dome from "./dome/scene.ts"
import boulevard from "./boulevard/scene.ts"
import square from "./square/scene.ts"
import viaduct from "./viaduct/scene.ts"
import yacht from "./yacht/scene.ts"
import island from "./island/scene.ts"
import stadium from "./stadium/scene.ts"
import crossing from "./crossing/scene.ts"
import grove from "./grove/scene.ts"
import { limit } from "@/shared/lib/harbor-style.ts"

export default defineBuilding({
  name: "镜潮湾",
  seed: 474,
  params: { floors: 17, density: 1, blossom: 0.58, radius: 54 },
  environment: "coast",
  catalog: { district, curtain, helix, cascade, tree, dome, yacht, square, island, grove, stadium, crossing },
  cameras: [
    { id: "hero", name: "海上望城", eye: [74, 72, 251], target: [0, 33, 0], fov: 39, rect: [0, 0, 1, 0.63] },
    {
      id: "map",
      name: "城市总图",
      eye: [0, 660, -40],
      target: [0, 0, -40],
      fov: 44,
      ortho: 560,
      rect: [0, 0.63, 0.5, 0.37],
    },
    {
      id: "park",
      name: "樱花大道",
      eye: [28, 24, -34],
      target: [0, 13, -94],
      fov: 45,
      rect: [0.5, 0.63, 0.5, 0.37],
    },
  ],
  build({ params: p, place, seedFor }) {
    const r = limit(p.radius, 43, 68)
    const parts: Node[] = [
      place("bay", ocean, { params: { radius: r } }),
      place("wood", grove, {
        seed: seedFor("wood"),
        params: { width: 642, depth: 27, spacing: 11 },
        transform: { translate: [0, 1, -289] },
      }),
      place("island", island, { seed: seedFor("island"), transform: { translate: [231, 0, 112] } }),
      place("causeway", crossing, { params: { length: 124 }, transform: { translate: [231, 0, 2] } }),
      place("stadium", stadium, { transform: { translate: [-246, 1, 29] } }),
      place("west-park", grove, {
        seed: seedFor("west-park"),
        params: { width: 80, depth: 27, spacing: 10, blossom: p.blossom },
        transform: { translate: [-243, 1, -43] },
      }),
      place("boulevard", boulevard, {
        seed: seedFor("promenade"),
        params: { blossom: p.blossom, bridge: r - 5 },
        transform: { translate: [0, 0, -49] },
      }),
      place("museum", dome, { params: { radius: r }, transform: { translate: [0, 0, 40] } }),
      place("square", square, {
        seed: seedFor("civic"),
        params: { blossom: p.blossom },
        transform: { translate: [0, 1, -93] },
      }),
    ]
    for (const side of [-1, 1]) {
      parts.push(
        place("bridge-" + side, viaduct, {
          params: { span: 86 },
          transform: { translate: [(r - 5) * side, 0, -3], scale: [side, 1, 1] },
        }),
      )
    }
    for (const [i, [x, z, length]] of [
      [-182, -129, 46],
      [-181, -201, 48],
      [182, -129, 46],
      [182, -201, 46],
    ].entries()) {
      parts.push(
        place("channel-" + i, crossing, { params: { length }, transform: { translate: [x, 0, z], rotate: 90 } }),
      )
    }
    // 以街区为排布单位，每个街区依据自己的边界分配楼宇。
    for (let j = 0; j < 3; j++)
      for (let i = -1; i <= 1; i++) {
        if (i === 0 && j === 0) continue
        const id = "block-" + (i + 1) + "-" + j
        parts.push(
          place(id, district, {
            seed: seedFor(id),
            name: "中央区 " + (i + 2) + " · " + (j + 1),
            params: {
              floors: p.floors + j * 2,
              density: p.density,
              landmark: j === 0 ? i : i === 0 && j === 1 ? 1 : 0,
              landmarkColumn: i === 0 ? 0 : -1,
            },
            transform: { translate: [i * 108, 1, -93 - j * 72] },
          }),
        )
      }
    for (let j = 0; j < 2; j++)
      for (const side of [-1, 1]) {
        const id = (side === 1 ? "east-" : "west-") + j
        parts.push(
          place(id, district, {
            seed: seedFor(id),
            name: (side === 1 ? "东岸 " : "西岸 ") + (j + 1),
            params: { width: 76, depth: 80, floors: p.floors * 0.8, density: p.density },
            transform: { translate: [side === 1 ? 242 : -240, 1, -117 - j * 80] },
          }),
        )
      }
    for (const [i, [x, z, rotate, reef]] of [
      [-114, 20, 24, 0],
      [105, 48, -68, 1],
      [-118, 138, 31, 1],
      [172, 15, 13, 0],
    ].entries()) {
      parts.push(
        place("boat-" + i, yacht, {
          params: { length: 18 + i, height: 18, reef },
          seed: seedFor("boat-" + i),
          transform: { translate: [x, 0, z], rotate },
        }),
      )
    }
    return parts
  },
})
