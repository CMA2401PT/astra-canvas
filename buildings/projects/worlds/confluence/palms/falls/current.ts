import type { BuildContext, Fill, Leaf, Point } from "astra-canvas"
import { add, cord, mix, path, ribbon, sat, tau } from "../forms.ts"
import { waterline } from "../water.ts"

export interface Channel {
  id: string
  lip: number
  target: Point
  radius: number
  phase: number
}

export const channels: Channel[] = [
  { id: "first", lip: 0, target: [0, 0, 106], radius: 5.2, phase: 1.47 },
  { id: "west-inner", lip: -22, target: [-25, 0, 99], radius: 1.76, phase: 2.05 },
  { id: "west-middle", lip: -45, target: [-47, 0, 113], radius: 2.64, phase: 4.1 },
  { id: "west-outer", lip: -74, target: [-78, 0, 110], radius: 3.25, phase: 5.7 },
  { id: "east-inner", lip: 22, target: [24, 0, 102], radius: 1.61, phase: 4.34 },
  { id: "east-middle", lip: 45, target: [48, 0, 114], radius: 2.31, phase: 2.39 },
  { id: "east-outer", lip: 74, target: [79, 0, 109], radius: 3.09, phase: 1.62 },
]

export const current: Fill = {
  name: "透光水帘",
  preview: "aqua",
  apply({ local: [x, y, z], random, params: { foam } }) {
    const striation =
      Math.sin(1.72 * x + 0.41 * Math.sin(0.078 * y) + 0.48 * z) + 0.23 * Math.sin(0.49 * x + 0.36 * y)
    const light =
      0.67 * striation + 0.28 * random() + 0.83 * sat((20 - y) / 20) + 0.44 * sat((y - 141) / 17) + foam
    if (light > 1.35) return random(4) > 0.9 ? "glint" : "foam"
    if (light > 0.73) return "mist"
    if (light > 0.2) return "aqua"
    if (light > -0.21) return "blue"
    return "jade"
  },
}

export const lace: Fill = {
  name: "碎银",
  preview: "foam",
  apply({ local: [x, y, z], random, params: { spray } }) {
    const wave = 0.37 * Math.cos(y * 0.23 + x * 0.3) + 0.22 * Math.cos(0.41 * y - 0.31 * z)
    const r = wave + random() + spray * 0.42
    if (r < 0.58) return
    return r > 1.49 ? "glint" : r > 1.21 ? "foam" : "mist"
  },
}

export function veil({ random, params: { spray } }: BuildContext, stream: Channel) {
  const { lip, target, radius, phase, id } = stream
  const depth = waterline(lip).front - 4.5
  const sheet = (s: number, side: number, forward: number): Point => {
    const t = s ** 0.84
    const throat = lip === 0 ? 0.38 + 0.58 * sat((s - 0.14) * 2.54) : 0.63 + 0.29 * sat(2 * s)
    const spread = throat + 0.22 * s * s + 0.13 * Math.sin(s * 13 + phase)
    const u = Math.sin(t * 7.2 + phase) * 0.86 * Math.sin(Math.PI * t)
    return [
      mix(lip, target[0], t) + side * radius * spread + u,
      157.62 - 157.3 * s * s,
      mix(depth, target[2], t) + forward * 0.34 * radius + 0.34 * Math.sin(t * 13 + side) + 0.43 * u,
    ]
  }
  const parts: Leaf[] = [
    {
      ...ribbon(
        id + "-silk",
        "current",
        30,
        12,
        (s, u) => sheet(s, Math.sin(tau * u), Math.cos(tau * u)),
        true,
        true,
      ),
      params: { foam: 0 },
    },
  ]
  // 随着水帘变薄，边缘剥出若干细束，各自按抛物线落下。
  const strands = Math.ceil(radius * 0.95) + 1
  for (let i = 0; i < strands; i++) {
    const key = id + "-strand-" + i
    const sign = i % 2 ? 1 : -1
    const side = sign * (0.56 + 0.73 * random(key))
    const trace = (s: number) => {
      const p = sheet(s, side, 1.06 + random(key + "z"))
      const wobble = 1.66 * Math.sin(s * (13 + i) + phase + i)
      return add(p, [(wobble + 1.23 * sign) * s, 0, s * 1.16 * Math.cos(s * 7 + phase + i)])
    }
    parts.push({
      ...cord(key, "current", path(39, trace), i === 0 ? 1.04 : 0.79),
      params: { foam: 0.59 + random(key + "e") * 0.62 },
    })
  }
  for (let i = 0; i < Math.ceil(3 * radius); i++) {
    const key = id + "-silver-" + i
    const side = (i % 2 ? 1 : -1) * (0.46 + 1.16 * random(key))
    const points = path(36, (t) =>
      add(sheet(t, side, 1.25), [
        2.24 * t * Math.cos(t * 11 + i) + 0.48 * side * radius * t * t,
        0,
        1.19 * Math.sin(t * 8 + phase + i) + 0.8,
      ]),
    )
    parts.push({ ...cord(key, "lace", points), params: { spray } })
  }
  for (const sign of [-1, 1]) {
    const name = id + "-crown-" + sign
    const points = path(44, (t) => {
      const side = sign * (1.1 + 0.23 * Math.sin(t * 14 + phase))
      const p = sheet(t, side, 1.39)
      return add(p, [t * (1.6 * Math.sin(t * 8 + phase) + sign * 2), 0, 1.5 * t])
    })
    parts.push({ ...cord(name, "lace", points), params: { spray } })
  }
  return parts
}
