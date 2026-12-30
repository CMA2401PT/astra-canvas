import { defineBuilding } from "astra-canvas"
import human from "./human/scene.ts"
import machine from "./machine/scene.ts"
import lake from "./lake/scene.ts"
import falls from "./falls/scene.ts"
import { sat } from "./forms.ts"

export default defineBuilding({
  name: "合掌成湖",
  namespace: "confluence-palms",
  params: { ivy: 1, bloom: 1, spray: 1 },
  normalize: ({ ivy, bloom, spray }) => ({ ivy: sat(ivy), bloom: sat(bloom), spray: sat(spray) }),
  seed: 1207,
  environment: "coast",
  build({ place, params: { ivy, bloom, spray } }) {
    return [
      place("lake", lake),
      place("falls", falls, { params: { spray } }),
      place("human", human, { params: { ivy, bloom } }),
      place("machine", machine),
    ]
  },
  cameras: [
    { id: "front", name: "共托", eye: [0, 282, 519], target: [0, 83, 0], fov: 32, rect: [0, 0, 0.665, 0.62] },
    {
      id: "eye",
      name: "湖心",
      eye: [239, 403, 311],
      target: [17, 107, 8],
      fov: 45,
      ortho: 383,
      fitAspect: 1.07,
      rect: [0.665, 0, 0.335, 0.62],
    },
    {
      id: "west",
      name: "人手",
      eye: [-477, 236, 151],
      target: [-41, 103, 10],
      fov: 34,
      ortho: 313,
      fitAspect: 1.05,
      rect: [0, 0.62, 0.26, 0.38],
    },
    {
      id: "sky",
      name: "云间",
      eye: [0, 620, 14.01],
      target: [0, 90, 14],
      ortho: 251,
      fitAspect: 1.83,
      fov: 32,
      rect: [0.26, 0.62, 0.48, 0.38],
    },
    {
      id: "east",
      name: "机手",
      eye: [477, 236, 151],
      target: [41, 103, 10],
      fov: 34,
      ortho: 313,
      fitAspect: 1.05,
      rect: [0.74, 0.62, 0.26, 0.38],
    },
  ],
})
