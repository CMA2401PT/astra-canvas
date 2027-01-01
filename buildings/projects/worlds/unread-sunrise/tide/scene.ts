import { defineBuilding, type Node, type Sample } from "astra-canvas"
import { dioramaColumnSpans, isDioramaFloor } from "@/shared/lib/relief.ts"
import { box, clamp, enamel, line, noise, paint, path } from "../atelier.ts"
import { sunX, sunZ } from "../dawn/scene.ts"
import { BASE_Y, PLINTH_H, height as landHeight, isSunriseBulkhead } from "../islands/relief.ts"

const sky = ["trench", "deep", "twilight", "lapis", "cove", "shallows", "cyan", "lagoon", "aqua"]
const light = ["twilight", "mauve", "rose", "salmon", "orange", "gilt", "lamp", "pearl"]
export const reflection = (z: number) => (sunX * (1550 - z)) / (1550 - sunZ)

function shoreFactor(x: number, z: number) {
  return Math.max(
    1 - Math.abs(Math.hypot((x - 276) * 0.8, z - 139) - 113) / 91,
    1 - Math.abs(Math.hypot(x + 227, (z - 314) * 0.85) - 107) / 64,
    1 - Math.abs(Math.hypot(x + 404, (z + 100) * 0.72) - 193) / 72,
    1 - Math.abs(Math.hypot(x - 401, z + 237) - 129) / 57,
    0,
  )
}

function seaBottomAt(x: number, z: number, shore: number): number {
  if (isSunriseBulkhead(x, z)) return BASE_Y
  const bedY = shore >= 0.32 ? -2 - Math.min(3, Math.floor((1 - shore) * 5)) : -4
  return Math.max(BASE_Y, bedY - 2)
}

function tideColumnSpans(x: number, z: number) {
  if (x < -640 || x >= 640 || z < -480 || z >= 480) return
  if (landHeight(x, z) > 0) return
  return dioramaColumnSpans(seaBottomAt(x, z, shoreFactor(x, z)), -1, BASE_Y, PLINTH_H)
}

function tide({ local: [lx, ly, lz], random }: Sample) {
  const x = Math.floor(lx),
    y = Math.floor(ly),
    z = Math.floor(lz)
  if (y > -1 || y < BASE_Y || landHeight(x, z) > 0) return
  if (isDioramaFloor(y, BASE_Y, PLINTH_H)) return y <= BASE_Y + 1 ? "soot" : "brass"

  const shore = shoreFactor(x, z)
  const bot = seaBottomAt(x, z, shore)
  if (y < bot) return

  if (y < -1) {
    const bedY = shore >= 0.32 ? -2 - Math.min(3, Math.floor((1 - shore) * 5)) : -4
    if (y > bedY) return y === -2 ? (shore > 0.35 ? "cove" : "twilight") : y === -3 ? "deep" : "trench"
    if (y === bedY) return shore > 0.65 ? "sand" : "midnight"
    return (Math.floor(y * 0.5 + x * 0.04 + z * 0.04) & 1) === 0 ? "soot" : "midnight"
  }

  const d = (z + 480) / 960
  const swell = noise(x / 54 + z * 0.005, z / 15, 121)
  const wave = noise(x / 13, z / 2.3 + 0.15 * Math.sin(x / 10), 93)
  const grain = random() * 0.14
  const a = Math.abs(x - reflection(z))
  const width = 126 - d * 68
  const glitter = (1 - a / (width * 1.5)) * 4.8 + 7 * (wave - 0.5) + 2.8 * (swell - 0.5) + grain - d * 2.3
  if (a < width * 2.25 && glitter > 0.3) return light[clamp(Math.round(glitter + 0.41), 0, 7)]
  const swirl = 0.4 + 1.2 * noise(x / 117, z / 74) + 0.61 * Math.sin(z / 41 + x / 70)
  const s = swirl + 3.3 * shore + 1.68 * (swell - 0.5) + 1.3 * wave + grain + 1.5 * (wave > 0.83 ? 1 : 0)
  return sky[clamp(Math.round(s), 0, 8)]
}

export default defineBuilding({
  name: "随机之海 · 波与概率",
  namespace: "unread-sunrise-tide",
  environment: "ink",
  seed: 10101,
  palette: {
    ...enamel,
    trench: paint("海沟", "0a1534", 0, 0.08, "water"),
    deep: paint("大洋", "10234a", 0, 0.09, "water"),
    twilight: paint("靛水", "163965", 0, 0.1, "water"),
    lapis: paint("倒影", "17517f", 0, 0.1, "water"),
    cove: paint("海湾", "106e94", 0, 0.11, "water", 0.9),
    shallows: paint("近岸", "108d9e", 0, 0.11, "water", 0.84),
    cyan: paint("浅滩", "22b6b4", 0, 0.11, "water", 0.8),
    lagoon: paint("浅海", "22c7c7", 0.14, 0.1, "water", 0.78),
    mauve: paint("云影", "563961", 0, 0.1, "water"),
    rose: paint("微明", "ac4a61", 0, 0.1, "water"),
    salmon: paint("海面霞光", "f16c49", 0.18, 0.1, "water"),
  },
  fills: { tide: { name: "碎金与漫反射", preview: "lapis", columnSpans: tideColumnSpans, apply: tide } },
  build({ random }) {
    const nodes: Node[] = []
    for (let z = -480; z < 480; z += 64) {
      for (let x = -640; x < 640; x += 64) {
        nodes.push(box(`tide${x}_${z}`, [x + 32, BASE_Y / 2, z + 32], [64, -BASE_Y, 64], "tide"))
      }
    }
    for (let i = 0; i < 360; i++) {
      const x = Math.floor(1220 * random("x" + i)) - 610,
        z = Math.floor(940 * random("z" + i)) - 470
      const r = 1 + 16 * random(i) ** 2
      const lit = Math.abs(x - reflection(z)) < 113
      nodes.push(box("whitecap" + i, [x, 0.5, z], [r + 1, 1, 1], lit ? "lamp" : i % 2 ? "cyan" : "lagoon"))
    }
    for (const [i, [x, z, radius]] of [
      [0, 37, 99],
      [301, 140, 182],
      [-235, 314, 154],
      [-296, -103, 121],
      [4, 37, 138],
    ].entries()) {
      for (const k of [0, 1, 2]) {
        const r = radius + k * 7
        nodes.push(
          line(
            "swell" + i + "-" + k,
            path(90, (t) => {
              const a = 0.61 * i + k * 0.41 + t * (k === 0 ? 3.4 : 1.85)
              return [x + r * Math.cos(a), 0.5, z + r * Math.sin(a)]
            }),
            0,
            k === 0 ? "lagoon" : "cove",
          ),
        )
      }
    }
    return nodes
  },
})
