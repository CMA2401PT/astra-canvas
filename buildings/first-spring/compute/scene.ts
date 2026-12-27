import { defineBuilding, type BuildContext, type Node } from "astra-canvas"
import { Assembly } from "./kit.ts"
import { shell, sharedFills } from "./finishes.ts"
import { botanical, flora } from "./gardens.ts"
import { podium, plates } from "./podium.ts"
import { plant, machinery } from "./plant.ts"
import { portico, joinery, marquee } from "./portico.ts"
import { publicHall, display } from "./hall.ts"
import { services, equipment } from "./services.ts"
import fin from "./fin/scene.ts"

const fins = [
  { id: "tide", x: -90, z: 22, width: 82, rise: 48, halfDepth: 8, mast: 11, closed: 1 },
  { id: "cloud", x: -80, z: -7, width: 96, rise: 58, halfDepth: 9, mast: 7, closed: 0 },
  { id: "drift", x: -63, z: -36, width: 98, rise: 68, halfDepth: 8, mast: 14, closed: 0 },
  { id: "aurora", x: -48, z: -66, width: 109, rise: 80, halfDepth: 9, mast: 9, closed: -1 },
]

function galleries({ place, seedFor }: BuildContext) {
  const nodes: Node[] = []
  const cross = -36
  for (const [i, { id, x, z, ...params }] of fins.entries()) {
    nodes.push(
      place(id, fin, {
        params: { ...params, bridge: cross - x },
        seed: seedFor(id),
        transform: { translate: [x, 49, z] },
      }),
    )
    if (i === 0) continue
    const near = fins[i - 1],
      a = z + params.halfDepth + 1,
      b = near.z - near.halfDepth - 1
    const span = new Assembly(id + "-cross")
    span.box("base", "lead", cross - 4, 55, a, cross + 5, 56, b)
    span.box("floor", "silk", cross - 3, 56, a, cross + 4, 57, b)
    span.box("glass", "clear", cross - 3, 62, a, cross + 4, 63, b)
    for (const j of [cross - 3, cross + 3]) {
      span.box("wall-" + j, "clear", j, 57, a, j + 1, 62, b)
      span.box("top-" + j, "gilt", j, 62, a, j + 1, 63, b)
      span.box("side-" + j, "aegean", j, 57, a, j + 1, 58, b)
      for (const z0 of [a + 1, b - 2]) span.box("joint-" + j + "-" + z0, "ink", j, 57, z0, j + 1, 63, z0 + 1)
    }
    nodes.push(span.group("恒温连廊"))
  }
  return nodes
}

export default defineBuilding({
  name: "潮汐 · AI 算力梯田",
  namespace: "spring-cortex",
  seed: 3049,
  palette: { ...shell, ...botanical, ...joinery },
  fills: { ...sharedFills, ...flora, ...plates, ...machinery, ...marquee, ...display, ...services },
  build(ctx) {
    return [...podium(ctx), ...equipment(), ...galleries(ctx), ...plant(), ...portico(ctx), ...publicHall(ctx)]
  },
  cameras: [
    { id: "hero", name: "潮汐阵列", eye: [214, 142, 286], target: [0, 58, 0], fov: 30, rect: [0, 0, 0.64, 0.5] },
    { id: "garden", name: "花园", eye: [54, 51, 88], target: [-23, 40, 48], fov: 37, rect: [0.64, 0, 0.36, 0.25] },
    {
      id: "plant",
      name: "热回收站",
      eye: [151, 68, 42],
      target: [76, 33, -28],
      fov: 44,
      rect: [0.64, 0.25, 0.36, 0.25],
    },
    { id: "steps", name: "到达", eye: [19, 26, 132], target: [8, 26, 60], fov: 45, rect: [0, 0.5, 0.33, 0.25] },
    {
      id: "atrium",
      name: "悬浮星核",
      eye: [15, 25, 48],
      target: [3, 26, 32],
      fov: 77,
      rect: [0.33, 0.5, 0.34, 0.25],
    },
    {
      id: "control",
      name: "热网调度",
      eye: [-54, 30, 47],
      target: [-49, 25, 24],
      fov: 73,
      rect: [0.67, 0.5, 0.33, 0.25],
    },
    {
      id: "aisle",
      name: "液冷机房",
      eye: [-56, 39.1, -53.25],
      target: [-79, 38.5, -53],
      fov: 74,
      rect: [0, 0.75, 0.33, 0.25],
    },
    {
      id: "dish",
      name: "天线",
      eye: [-52, 102, -51],
      target: [-73, 67, -66],
      fov: 56,
      rect: [0.33, 0.75, 0.34, 0.25],
    },
    {
      id: "nadir",
      name: "算力中心总图",
      eye: [0, 450, 0.02],
      target: [0, 0, 0],
      fov: 42,
      ortho: 200,
      rect: [0.67, 0.75, 0.33, 0.25],
    },
  ],
})
