import { defineBuilding } from "astra-canvas"
import basin from "./basin/scene.ts"
import clouds from "./clouds/scene.ts"
import wilds from "./wilds/scene.ts"
import glacier from "./glacier/scene.ts"

import { core, compute as west, research as east, haven, dish } from "./survey.ts"
import power from "./stellarator/scene.ts"
import server from "./compute/scene.ts"
import bridges from "./artery/scene.ts"
import { energy } from "./fields.ts"
import labs from "./research/scene.ts"
import spa from "./haven/scene.ts"
import listen from "./lookout/scene.ts"
import fauna from "./fauna/scene.ts"
import gondola from "./gondola/scene.ts"
import letters from "./journal/scene.ts"
import gardener from "./gardener/scene.ts"
import blind from "./hide/scene.ts"
import hearth, { site as hearthSite } from "./hearth/scene.ts"

export default defineBuilding({
  name: "初春号 · 电站开花的那一天",
  namespace: "first-spring",
  seed: 317,
  environment: "coast",
  params: { forest: 1, bloom: 1, orchard: 1, clouds: 1 },
  build(ctx) {
    const { place, params, seedFor } = ctx
    return [
      place("basin", basin, { params: { bloom: params.bloom } }),
      ...(params.clouds > 0 ? [place("clouds", clouds)] : []),
      place("wilds", wilds, { seed: seedFor("wilds"), params: { forest: params.forest, orchard: params.orchard } }),
      place("glacier", glacier),
      place("links", bridges),
      ...energy(ctx),
      place("corona", power, { transform: { translate: core } }),
      place("compute", server, { transform: { translate: west } }),
      place("research", labs, { params: { bloom: params.bloom }, transform: { translate: east } }),
      place("haven", spa, { transform: { translate: haven } }),
      place("listen", listen, { transform: { translate: dish } }),
      place("fauna", fauna),
      place("gondola", gondola),
      place("letters", letters),
      place("gardener", gardener, { transform: { translate: [-220, 4, 177] } }),
      place("hide", blind, { transform: { translate: [198, 0, 199] } }),
      place("hearth", hearth, { transform: { translate: hearthSite } }),
    ]
  },
  cameras: [
    {
      id: "spring",
      name: "第一场春天",
      eye: [-114, 191, 572],
      target: [-25, 41, -62],
      fov: 46,
      rect: [0, 0, 1, 0.68],
    },
    {
      id: "delta",
      name: "候鸟归来",
      eye: [-7, 39, 292],
      target: [-25, 30, 86],
      fov: 59,
      rect: [0, 0.68, 0.33, 0.32],
    },
    {
      id: "map",
      name: "全域",
      eye: [0, 1500, 0.01],
      target: [0, 0, 0],
      ortho: 1152,
      fitAspect: 1216 / 1152,
      fov: 43,
      rect: [0.33, 0.68, 0.33, 0.32],
    },
    {
      id: "ice",
      name: "冰与雪",
      eye: [-264, 41, 346],
      target: [-161, 12, 196],
      fov: 55,
      rect: [0.66, 0.68, 0.34, 0.32],
    },
    {
      id: "hearth",
      name: "崖上灯窗",
      eye: [45, 123, -370],
      target: [59, 119, -400],
      fov: 34,
      rect: [0, 0, 1, 1],
    },
    {
      id: "hearth-wide",
      name: "雪山里的灯",
      eye: [20, 155, -330],
      target: [59, 122, -400],
      fov: 36,
      rect: [0, 0, 1, 1],
    },
    {
      id: "window",
      name: "窗里春天",
      eye: [58, 118.2, -404.2],
      target: [-18, 25, -45],
      fov: 50,
      rect: [0, 0, 1, 1],
    },
  ],
})
