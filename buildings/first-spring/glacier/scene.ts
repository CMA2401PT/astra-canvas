import { defineBuilding, type Camera, type Fill, type Point } from "astra-canvas"
import { blossom } from "./pollen.ts"
import { mirror } from "./mirror.ts"
import { minerals } from "./minerals.ts"
import { palette } from "./colors.ts"
import { Grotto } from "./passage.ts"

let cache: Grotto | undefined
function cavern() {
  if (!cache) {
    const g = new Grotto()
    g.excavate()
    minerals(g)
    blossom(g)
    mirror(g)
    cache = g
  }
  return cache
}

const sections = [
  ["ice", "层理、蓝镜与冰隙", "layer7"],
  ["crystal", "风蚀冰挂与晶簇", "prism5"],
  ["garden", "一株花与它的观测站", "petal5"],
] as const

function photo(id: string, name: string, eye: Point, target: Point, fov: number, rect: Camera["rect"]): Camera {
  return { id, name, eye, target, fov, rect }
}

export default defineBuilding({
  name: "冰下花信",
  namespace: "spring-glacier",
  environment: "coast",
  seed: 463,
  palette,
  fills: Object.fromEntries(
    sections.map(([id, name, preview]) => [
      id,
      {
        name,
        preview,
        apply({ local: [x, y, z] }) {
          return cavern()[id].get(Math.floor(x), Math.floor(y), Math.floor(z)) || undefined
        },
      } satisfies Fill,
    ]),
  ),
  build() {
    const g = cavern()
    return sections.map(([id, name]) => ({
      kind: "group" as const,
      id: id + "-bed",
      name,
      children: g[id].parts(id),
    }))
  },
  cameras: [
    photo("vault", "蓝镜", [-230, 20.6, -464], [-219, 15.9, -505], 78, [0, 0, 0.65, 0.64]),
    photo("threshold", "冰舌入口", [-238, 3, -381], [-239, 4, -407], 43, [0, 0.64, 0.325, 0.36]),
    photo("ribbon", "弯廊", [-234, 8.6, -416], [-220, 12, -431], 71, [0.325, 0.64, 0.325, 0.36]),
    photo("sky", "一线天", [-229, 14, -493], [-221, 58, -501], 70, [0.65, 0, 0.35, 0.5]),
    photo("bloom", "冰下花信", [-226, 15.4, -484], [-219, 20, -507], 63, [0.65, 0.5, 0.35, 0.5]),
  ],
})
