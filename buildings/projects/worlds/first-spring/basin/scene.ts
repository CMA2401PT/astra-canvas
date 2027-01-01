import { defineBuilding, type Part } from "astra-canvas"
import { dioramaColumnSpans } from "@/shared/lib/relief.ts"
import { W, D, X, Z, index, sat } from "../survey.ts"
import { BASE_Y, PLINTH_H, TILE_STRIDE, land } from "./land.ts"
import { palette, sample } from "./colors.ts"

function sheets(bloom: number) {
  const parts: Part[] = []
  const { level, water, heat } = land()
  for (let z = -Z; z < Z; z += TILE_STRIDE) {
    const d = Math.min(TILE_STRIDE, Z - z)
    for (let x = -X; x < X; x += TILE_STRIDE) {
      const w = Math.min(W, x + X + TILE_STRIDE) - (x + X)
      let high = BASE_Y + 4,
        watery = 0,
        grass = 0
      for (let a = x; a < x + w; a++)
        for (let b = z; b < z + d; b++) {
          const i = index(a, b)
          high = Math.max(high, level[i] + 1)
          if (water[i] <= 0) watery++
          else if (heat[i] > 0) grass++
        }
      parts.push({
        id: "relief-" + (x + X) + "-" + (z + Z) + "-" + w,
        kind: "box",
        center: [x + w / 2, (BASE_Y + high) / 2, z + d / 2],
        size: [w, high - BASE_Y, d],
        fill: watery > w * d * 0.5 ? "rivers" : grass > w * d * 0.5 ? "meadows" : "summits",
        params: { bloom },
      })
    }
  }
  return parts
}

function columnSpans(x: number, z: number) {
  const i = index(x, z)
  const { level, bottom } = land()
  return dioramaColumnSpans(bottom[i], level[i], BASE_Y, PLINTH_H)
}

export default defineBuilding({
  name: "冰斗、野花洲与断冰带",
  namespace: "spring-land",
  seed: 4430,
  palette,
  params: { bloom: 1 },
  environment: "coast",
  fills: Object.fromEntries(
    [
      ["rivers", "冰河与温泉", "ice3"],
      ["meadows", "温带草甸", "green3"],
      ["summits", "积雪岩壁", "snow4"],
    ].map(([id, name, preview]) => [
      id,
      {
        name,
        preview,
        columnSpans,
        apply({ local: [x, y, z], params }: import("astra-canvas").Sample) {
          return sample(Math.floor(x), Math.floor(y), Math.floor(z), params.bloom)
        },
      },
    ]),
  ),
  build({ params }) {
    return sheets(sat(params.bloom))
  },
  cameras: [
    { id: "glacier", name: "山谷", eye: [125, 263, 543], target: [0, 39, -80], fov: 51, rect: [0, 0, 1, 0.7] },
    { id: "delta", name: "汊流", eye: [54, 84, 334], target: [0, 3, 185], fov: 58, rect: [0, 0.7, 0.58, 0.3] },
    {
      id: "map",
      name: "全域",
      eye: [0, 1500, 0.01],
      target: [0, 0, 0],
      ortho: 1152,
      fitAspect: W / D,
      fov: 43,
      rect: [0.58, 0.7, 0.42, 0.3],
    },
    {
      id: "cutaway",
      name: "地层剖面",
      eye: [240, 86, 740],
      target: [18, -8, 495],
      fov: 46,
      rect: [0, 0, 1, 1],
    },
  ],
})
