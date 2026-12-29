import { defineBuilding } from "astra-canvas"
import garden from "./garden/scene.ts"
import retreat from "./retreat/scene.ts"
import tower from "./tower/scene.ts"
import aquarium from "./aquarium/scene.ts"

export default defineBuilding({
  name: "群岛地标",
  environment: "coast",
  params: { ground: 1 },
  build({ place, params: { ground } }) {
    return [
      place("garden", garden, { params: { ground }, transform: { translate: [1069, 1, 709] } }),
      place("retreat", retreat, { params: { ground }, transform: { translate: [813, 1, 1019] } }),
      place("tower", tower, { transform: { translate: [188, 1, 851] } }),
      place("aquarium", aquarium, { transform: { translate: [844, 0, 685] } }),
    ]
  },
  cameras: [
    {
      id: "main",
      name: "海上地标",
      eye: [870, 397, 1250],
      target: [969, 6, 853],
      ortho: 575,
      fov: 39,
      rect: [0, 0, 0.68, 1],
    },
    {
      id: "observatory",
      name: "星海馆",
      eye: [868, 67, 756],
      target: [844, 6, 675],
      ortho: 104,
      fov: 39,
      rect: [0.68, 0, 0.32, 0.5],
    },
    {
      id: "tower",
      name: "月环塔",
      eye: [231, 81, 924],
      target: [188, 26, 851],
      ortho: 89,
      fov: 39,
      rect: [0.68, 0.5, 0.32, 0.5],
    },
  ],
})
