import { defineBuilding, type Part } from "astra-canvas"
import { W, D, X, Z, index, sat } from "../survey.ts"
import { land } from "./land.ts"
import { palette, sample } from "./colors.ts"

function sheets(bloom: number) {
  const parts: Part[] = []
  const { level, bottom, water, heat } = land()
  function split(x: number, z: number, w: number, d: number) {
    let low = 999,
      high = -999,
      watery = 0,
      grass = 0
    for (let a = x; a < x + w; a++)
      for (let b = z; b < z + d; b++) {
        const i = index(a, b)
        low = Math.min(low, bottom[i])
        high = Math.max(high, level[i] + 1)
        if (water[i] <= 0) watery++
        else if (heat[i] > 0) grass++
      }
    if (
      (w > 12 && d > 12 && high - low > 16) ||
      (w > 8 && d > 8 && high - low > 48) ||
      (w > 28 && d > 28 && Math.max(watery, grass) < 0.8 * w * d && watery + grass > 0)
    ) {
      const u = w >> 1,
        v = d >> 1
      split(x, z, u, v)
      split(x + u, z, w - u, v)
      split(x, z + v, u, d - v)
      split(x + u, z + v, w - u, d - v)
    } else {
      parts.push({
        id: "relief-" + (x + X) + "-" + (z + Z) + "-" + w,
        kind: "box",
        center: [x + w / 2, (low + high) / 2, z + d / 2],
        size: [w, high - low, d],
        fill: watery > w * d * 0.5 ? "rivers" : grass > w * d * 0.5 ? "meadows" : "summits",
        params: { bloom },
      })
    }
  }
  for (let z = -Z; z < Z; z += 64)
    for (let x = -X; x < X; x += 64) split(x, z, Math.min(W, x + X + 64) - (x + X), Math.min(64, Z - z))
  return parts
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
      eye: [195, 68, 690],
      target: [18, -4, 495],
      fov: 46,
      rect: [0, 0, 1, 1],
    },
  ],
})
