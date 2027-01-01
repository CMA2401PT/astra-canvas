import { defineBuilding, hash2, type Fill, type Node, type Point } from "astra-canvas"
import { dawnCloudDyes, formBank, makeCloudPalette, type Bank, type Thermal } from "@/shared/lib/clouds.ts"
import { box, enamel, line, orb, paint, path, star, tau } from "../atelier.ts"
import { sunX, sunZ } from "../dawn/scene.ts"
import { curtain, curtainPalette, twilight } from "./curtain.ts"

const dawnClouds = makeCloudPalette(dawnCloudDyes, { prefix: "dawn" })
const sunPos: Point = [sunX, 148, sunZ]

const cloudSpecs: Array<[number, number, number, number, number, number]> = [
  [-433, 148, -342, 182, 58, 86],
  [308, 98, -334, 218, 64, 96],
  [504, 174, -288, 168, 54, 82],
  [124, 68, -360, 144, 46, 72],
  [-286, 76, -362, 128, 44, 68],
  [-544, 250, -390, 118, 42, 64],
]

function buildDawnBanks(): { parts: Node[]; fills: Record<string, Fill> } {
  const parts: Node[] = []
  const fills: Record<string, Fill> = {}
  for (const [idx, [cx, cy, cz, span, rise, depth]] of cloudSpecs.entries()) {
    const puffs = 7
    const heads: Thermal[] = []
    for (let i = 0; i < puffs; i++) {
      const u = i / (puffs - 1) - 0.5
      const arch = 1 - 1.3 * u * u
      const seed = 1687 + idx * 97
      const hx = cx + u * span * 0.72 + (hash2(i, 1, seed) - 0.5) * span * 0.14
      const hy = cy + arch * rise * 0.24 + (hash2(i, 2, seed) - 0.35) * rise * 0.26
      const hz = cz + (hash2(i, 3, seed) - 0.5) * depth * 0.34
      const rx = span * (0.17 + 0.1 * arch + 0.05 * hash2(i, 4, seed))
      const ry = rise * (0.27 + 0.2 * arch + 0.07 * hash2(i, 5, seed))
      const rz = depth * (0.24 + 0.11 * arch + 0.05 * hash2(i, 6, seed))
      heads.push([hx, hy, hz, rx, ry, rz])
    }
    const spec: Bank = {
      id: "dawn-cloud-" + idx,
      name: "晨曦积云 " + (idx + 1),
      heads,
      shear: cx < sunX ? -0.24 : 0.24,
      scale: 0.76,
    }
    const bank = formBank(spec, {
      sun: sunPos,
      altitude: 42,
      heightRange: 230,
      keys: dawnClouds.keys,
    })
    fills[spec.id] = bank.fill
    parts.push(bank.part)
  }
  return { parts, fills }
}

const prebuiltClouds = buildDawnBanks()

export default defineBuilding({
  name: "万有引力 · 自由落体的远方",
  namespace: "unread-sunrise-sky",
  environment: "ink",
  seed: 1687,
  params: { curtain: 1, hour: 1 },
  palette: {
    ...enamel,
    ...curtainPalette,
    ...dawnClouds.palette,
    dusk: paint("暮云", "74527c"),
    peach: paint("云边", "ffae72", 0.34),
    violet: paint("霞光", "ab526a"),
    ochre: paint("暮红", "e57565", 0.27),
    weak: paint("遥远的星", "6999c1", 0.22),
  },
  fills: {
    twilight: { name: "晨曦天幕", preview: "indigo", apply: twilight },
    ...prebuiltClouds.fills,
  },
  build({ random, params }) {
    const nodes: Node[] = params.curtain ? curtain(params.hour) : []
    for (let i = 0; i < 660; i++) {
      const x = Math.floor(random("x" + i) * 1272) - 635 + 0.5
      const y = Math.floor(140 + 382 * random("y" + i)) + 0.5
      const z = -474 + Math.floor(random("z" + i) * 145) + 0.5
      if (Math.hypot(x + 94, y - 145) < 209) continue
      const r = random(i) ** 4
      const color = ["lamp", "ice", "weak", "aqua", "weak", "pearl"][i % 6]
      const c: Point = [x, y, z]
      if (r > 0.885) nodes.push(...star("lucida-" + i, c, 3 + 8 * (r - 0.88) * 6, color))
      else {
        const side = 1 + r * 2.6
        nodes.push(box("star-" + i, c, [side, side, side], color))
      }
    }
    nodes.push(...prebuiltClouds.parts)

    // The ecliptic recedes behind the sun. A second trajectory cuts the first.
    const ecliptic = (t: number): Point => [
      -81 + 660 * Math.cos(t),
      135 + 212 * Math.sin(t) + 137 * Math.cos(t),
      -342 - 93 * Math.sin(t),
    ]
    const orbit = (t: number): Point => [
      -112 + 545 * Math.cos(t),
      144 + 247 * Math.sin(t) - 100 * Math.cos(t),
      -383 - 50 * Math.sin(t),
    ]
    nodes.push(line("ecliptic", path(180, (t) => ecliptic(0.02 + t * 2.47)), 0, "brass"))
    nodes.push(line("orbit", path(148, (t) => orbit(0.11 + t * 2.81)), 0, "weak"))
    for (let i = 0; i < 11; i++) {
      const t = 0.39 + i * 0.218,
        p = i % 2 ? ecliptic(t) : orbit(t)
      nodes.push(orb("planet-" + i, p, i % 3 ? 2.2 : 5.4, i % 3 ? "gilt" : "ice"))
      if (i % 3 === 0) {
        const r = 11 + i * 0.4
        nodes.push(
          line(
            "satellite-" + i,
            path(48, (u) => [
              p[0] + r * Math.cos(u * tau),
              p[1] + 0.45 * r * Math.cos(u * tau) + r * 0.27 * Math.sin(u * tau),
              p[2] + r * Math.sin(u * tau),
            ]),
            0,
            "lamp",
          ),
        )
      }
    }
    return nodes
  },
})
