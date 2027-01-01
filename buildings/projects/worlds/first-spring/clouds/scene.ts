import { defineBuilding, type Point } from "astra-canvas"
import { alpineCloudDyes, formBank, makeCloudPalette, sightlineCorridor, type Bank } from "@/shared/lib/clouds.ts"
import { site as hearthSite } from "../hearth/scene.ts"

const alpine = makeCloudPalette(alpineCloudDyes, { prefix: "alp", bindJava: true })
const sun: Point = [-680, 740, 420]

// 守护主视角与留灯崖屋视线的净空走廊，让高山流云自然环抱雪峰腰线而不遮挡主建筑群。
const hearthGuard = sightlineCorridor([20, 155, -330], hearthSite, { nearRadius: 36, farRadius: 68 })
const valleyGuard = sightlineCorridor([-114, 191, 572], [-10, 110, -280], { nearRadius: 90, farRadius: 145 })

function openings(x: number, y: number, z: number): number {
  return Math.min(hearthGuard(x, y, z), valleyGuard(x, y, z))
}

const banks: Bank[] = [
  {
    id: "west-crest",
    name: "西岭流云",
    shear: 0.24,
    scale: 0.88,
    heads: [
      [-460, 232, -415, 96, 38, 62],
      [-385, 248, -445, 84, 44, 56],
      [-310, 236, -460, 72, 34, 48],
      [-515, 218, -365, 76, 30, 52],
    ],
  },
  {
    id: "north-cirque",
    name: "主峰冠云",
    shear: -0.18,
    scale: 0.96,
    heads: [
      [-115, 268, -505, 88, 42, 54],
      [-28, 286, -520, 96, 48, 58],
      [68, 272, -508, 86, 40, 52],
      [148, 254, -490, 78, 36, 48],
    ],
  },
  {
    id: "east-ridge",
    name: "东坡晴岚",
    shear: -0.26,
    scale: 0.86,
    heads: [
      [335, 236, -445, 88, 38, 58],
      [420, 246, -410, 94, 42, 62],
      [495, 226, -355, 80, 32, 54],
    ],
  },
  {
    id: "glacier-veil",
    name: "冰舌云纱",
    shear: 0.34,
    scale: 0.62,
    heads: [
      [-248, 198, -468, 66, 22, 42],
      [-192, 206, -486, 58, 24, 38],
    ],
  },
]

const built = banks.map((bank) =>
  formBank(bank, { sun, openings, altitude: 238, heightRange: 95, keys: alpine.keys }),
)

export default defineBuilding({
  name: "高山冠云与冰斗晴岚",
  namespace: "spring-clouds",
  environment: "coast",
  palette: alpine.palette,
  fills: Object.fromEntries(built.map(({ part, fill }) => [part.id, fill])),
  build() {
    return built.map((c) => c.part)
  },
  cameras: [
    {
      id: "main",
      name: "雪峰流云",
      eye: [-90, 220, 420],
      target: [0, 230, -470],
      fov: 45,
      rect: [0, 0, 1, 1],
    },
  ],
})
