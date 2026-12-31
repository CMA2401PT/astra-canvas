import { defineBuilding, type Leaf } from "astra-canvas"
import { repriseCameras, repriseRadius, repriseSun } from "./plan.ts"
import { arcade } from "./arcade.ts"
import { well, wisps } from "./mist.ts"
import { fills, palette } from "./style.ts"

export { repriseCameras, repriseStops, repriseRadius, repriseSun } from "./plan.ts"

function heading(): Leaf {
  return { id: "test-sky", name: "独立取景用背景", kind: "face", fill: "atmosphere",
    points: [[241, 12, 72], [241, 438, 72], [241, 438, -228], [241, 12, -228],
      [-36, 438, -228], [-36, 12, -228]],
    triangles: [[0, 1, 2], [0, 2, 3], [3, 2, 4], [3, 4, 5]] }
}

function previewSun(): Leaf {
  const r = repriseRadius
  return { id: "test-sun", name: "独立取景用日轮", kind: "ellipsoid", fill: "solar",
    center: repriseSun, radii: [r, r, r] }
}

export default defineBuilding({
  name: "回弧 · 可以倒着走的日出",
  namespace: "voyage-reprise",
  environment: "ink",
  seed: 108,
  palette,
  fills,
  cameras: repriseCameras(),
  params: { showSun: 1 },
  normalize({ showSun }) {
    return { showSun: +(showSun >= 0.5) }
  },
  build({ params, random }) {
    return [wisps(random), well(), ...arcade(), ...(params.showSun ? [heading(), previewSun()] : [])]
  },
})
