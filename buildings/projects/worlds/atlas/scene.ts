import { defineBuilding, type Node } from "astra-canvas"
import cloudBank from "@/shared/nature/sky/cloud-bank"
import terrain from "./terrain/scene.ts"
import islands from "./islands/scene.ts"
import roads from "./roads/scene.ts"
import precinct from "./precinct/scene.ts"
import bridge from "./bridge/scene.ts"
import park from "./park/scene.ts"
import stadium from "./stadium/scene.ts"
import station from "./station/scene.ts"
import plaza from "./plaza/scene.ts"
import rotunda from "./rotunda/scene.ts"
import marina from "./marina/scene.ts"
import { zones } from "./zones.ts"
import { southern, length } from "./plan.ts"

export default defineBuilding({
  name: "星海图志",
  seed: 911,
  environment: "coast",
  params: { height: 1, density: 0.96, forest: 1, relief: 1, clouds: 1 },
  cameras: [
    {
      id: "map",
      name: "全城总图",
      eye: [640, 1600, 580.01],
      target: [640, 0, 580],
      ortho: 1160,
      fitAspect: 1280 / 1160,
      fov: 42,
      rect: [0, 0, 0.68, 1],
    },
    {
      id: "sky",
      name: "新城与旧港",
      eye: [975, 252, 851],
      target: [720, 15, 450],
      ortho: 518,
      fov: 40,
      rect: [0.68, 0, 0.32, 0.5],
    },
    {
      id: "gate",
      name: "入海口",
      eye: [871, 68, 812],
      target: [826, 23, 640],
      fov: 44,
      rect: [0.68, 0.5, 0.32, 0.5],
    },
  ],
  build({ place, params: p, seedFor }) {
    const parts: Node[] = [place("terrain", terrain, { params: { relief: p.relief, forest: p.forest } })]
    for (const [
      zone,
      {
        id,
        origin: [x, z],
        name,
      },
    ] of zones.entries()) {
      parts.push(
        place(id, precinct, {
          name,
          seed: seedFor(id),
          params: { zone, density: p.density, height: p.height },
          transform: { translate: [x, 1, z] },
        }),
      )
    }
    const [[x, z], [u, v]] = southern.points
    parts.push(
      place("avenues", roads),
      place("southern", bridge, {
        params: { span: length(southern) },
        transform: { translate: [x, 0, z], rotate: (Math.atan2(u - x, v - z) * 180) / Math.PI },
      }),
      place("islands", islands, { params: { ground: 0 } }),
      place("gardens", park, { seed: seedFor("gardens") }),
      place("stadium", stadium, { transform: { translate: [366, 2, 480], rotate: 25 } }),
      place("train", station, { transform: { translate: [738, 2, 286] } }),
      place("terminal", station, {
        params: { width: 65, halls: 1, solar: 1 },
        transform: { translate: [909, 1, 211] },
      }),
      place("theatre", plaza, { params: { temple: 1 }, transform: { translate: [881, 2, 308] } }),
      place("arts", plaza, { transform: { translate: [825, 2, 611], rotate: 10 } }),
    )
    for (const [i, [x, z, r, t, h]] of [
      [962, 498, 10, 3, 8],
      [646, 371, 6, 0, 13],
      [535, 437, 5, 1, 11],
      [780, 490, 6, 2, 17],
      [861, 419, 5, 2, 16],
      [578, 506, 7, 3, 7],
      [668, 1065, 8, 0, 6],
      [606, 199, 5, 2, 4],
      [1206, 62, 7, 3, 8],
    ].entries()) {
      const y = i < 5 ? 2 : i === 8 ? 1 : 0
      parts.push(
        place("spire-" + i, rotunda, {
          params: { radius: r, tone: t, height: h },
          transform: { translate: [x, y, z] },
        }),
      )
    }
    for (const [i, [x, z, a]] of [
      [595, 613, 4],
      [596, 676, 14],
      [785, 698, -12],
      [942, 698, -10],
      [948, 749, -4],
      [891, 669, -15],
      [1191, 584, 17],
      [615, 514, -9],
      [560, 472, 8],
      [598, 524, -4],
      [714, 708, 7],
      [447, 884, 22],
      [490, 826, -30],
    ].entries()) {
      parts.push(
        place("yacht-" + i, marina, { params: { mast: i % 2 }, transform: { translate: [x, 0, z], rotate: a } }),
      )
    }
    if (p.clouds > 0) {
      for (const [i, [cx, cy, cz, span, rise, depth, rot]] of [
        [240, 148, 168, 220, 62, 104, 8],
        [560, 156, 156, 240, 68, 112, -5],
        [880, 142, 164, 196, 58, 96, 11],
      ].entries()) {
        const id = "cloud-" + i
        parts.push(
          place(id, cloudBank, {
            seed: seedFor(id),
            params: { span, rise, depth, puffs: 8, shear: 0.24, tone: 0 },
            transform: { translate: [cx, cy, cz], rotate: rot },
          }),
        )
      }
    }
    return parts
  },
})
