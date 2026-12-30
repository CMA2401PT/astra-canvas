import { defineBuilding, type Node, type Sample } from "astra-canvas"
import { box, beam } from "../carpentry.ts"
import { shell, bonnet, timber } from "./body.ts"
import bakery from "./bakery/scene.ts"
import { wharf, moorings } from "./quay.ts"
import sails from "./sails/scene.ts"
import wheel from "./wheel/scene.ts"

export const axle = [0.5, 60.5, 22.5] as const
export const bucket = [13.5, 7.5, 24.5] as const

function drive({ local, params: { horizontal, radius } }: Sample) {
  const [x, y, z] = local.map(Math.floor)
  const u = horizontal ? z : y - 60
  const d = Math.abs(horizontal ? y : z)
  const r = Math.hypot(x, u)
  const a = Math.atan2(u, x)
  if (d > 1 || r > radius) return
  if (r < 2.6) return r < 1.5 ? "iron" : "brass"
  if (r > radius - 1.25) return Math.cos(a * 16) > -0.05 ? "brass" : undefined
  if (r >= radius - 2.75) return "sill"
  if (Math.abs(Math.sin(4 * a)) * r <= 3.4) return "weather"
}

function workshop() {
  const nodes: Node[] = [
    box("shaft", "sill", [-1, 2, -1], [1, 60, 1]),
    box("millstone", "stones", [-4, 1, -4], [4, 4, 4]),
    box("lantern-wheel", "drive", [-8, 52, -1], [8, 68, 1], { horizontal: 0, radius: 8 }),
    box("axle", "iron", [-1, 59, 1], [1, 61, 18]),
    box("crown-brake", "brass", [-2, 58, 14], [2, 62, 15]),
    box("ladder-post", "sill", [-8, 1, 0], [-8, 55, 0]),
    box("feed", "shingle", [1, 6, -1], [3, 7, 1]),
    box("hopper", "sill", [1, 8, -2], [5, 9, 2]),
    box("wheat", "grain", [2, 9, -1], [4, 9, 1]),
    box("flour", "cask", [-1, 1, 5], [1, 1, 5]),
    box("scoop", "tallow", [0, 2, 5]),
  ]
  for (const y of [13, 26, 38, 48])
    nodes.push({
      id: "gear-" + y,
      kind: "box",
      size: [15, 3, 15],
      center: [0.5, 0.5, 0.5],
      fill: "drive",
      transform: { translate: [0, y, 0] },
      params: { horizontal: 1, radius: y === 13 ? 7 : 6 },
    })
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      const key = sx + "-" + sz
      const x = sx * 7,
        z = sz * 7
      nodes.push(
        box("beam-" + key, "sill", [x, 1, z], [x, 17, z]),
        beam(
          "cruck-" + key,
          "weather",
          [
            [x, 10, z],
            [sx * 2, 16, z],
          ],
          0.85,
        ),
        box("lamp-" + key, "lit", [x - sx, 8, z], [x - sx, 9, z]),
        box("lid-" + key, "iron", [x - sx, 10, z]),
      )
      for (const [y, beamBottom] of [
        [24, 29],
        [36, 40],
        [47, 49],
      ]) {
        const k = key + y
        nodes.push(box("bracket-" + k, "brace", [x, y, z], [x, beamBottom, z]))
        nodes.push(box("station-" + k, "lit", [x, y - 1, z]))
      }
      for (let i = 0; i < 3; i++) {
        const h = (i === 0 ? 4 : 2) + Number(sx === sz)
        nodes.push(
          box(
            "bushel-" + key + i,
            i ? "grain" : "cask",
            [x + 2 * sx, 1, z - 2 * i * sz],
            [x + 3 * sx, h, z - (2 * i + 1) * sz],
          ),
        )
      }
    }
  nodes.push(box("ladder", "rung", [-7, 1, 0], [-7, 54, 0]))
  return nodes
}

function overshot() {
  const nodes: Node[] = [
    box("wheel-mill", "sill", [12, 16, 5], [14, 19, 9]),
    box("water-bed", "weather", [11, 19, 8], [15, 19, 21]),
    box("stream", "sheet", [12, 20, 10], [14, 20, 21]),
    box("lip", "froth", [12, 20, 22], [14, 20, 24]),
    box("water-pin", "iron", [7, 6, 23], [19, 8, 25]),
    box("cap-east", "brass", [19, 7, 24]),
    box("cap-west", "brass", [7, 7, 24]),
    box("wheel-fall", "overflow", [11, -4, 22], [15, 19, 36]),
    box("wheel-spray", "spray", [6, -5, 29], [20, -3, 44]),
  ]
  for (const side of [-1, 1]) {
    const x = 13 + 5 * side
    if (side < 0) {
      nodes.push(box("head-west", "sill", [11, 20, 7], [11, 20, 22]))
      continue
    }
    nodes.push(
      box("head-" + side, "sill", [13 + side * 2, 20, 7], [13 + side * 2, 20, 22]),
      box("wallpost-" + side, "sill", [x, -5, 23], [x + side, 8, 25]),
      box("end-" + side, "weather", [x, 9, 22], [x + side, 9, 26]),
      beam(
        "knee-" + side,
        "sill",
        [
          [x, 7, 24],
          [x, -4, 33],
        ],
        0.94,
      ),
      beam(
        "post-" + side,
        "sill",
        [
          [x, 7, 24],
          [x, -4, 15],
        ],
        0.94,
      ),
    )
  }
  return nodes
}

export default defineBuilding({
  name: "风车和一小束麦子",
  namespace: "confluence-mill",
  seed: 317,
  environment: "coast",
  params: { angle: -32, cloth: 0, water: 6 },
  palette: timber,
  fills: {
    wharf: { name: "面包房石岸", preview: "wall", apply: wharf },
    envelope: { name: "收分木塔", preview: "shingle", apply: shell },
    cap: { name: "覆船形屋顶", preview: "sill", apply: bonnet },
    drive: { name: "木牙与刹车轮", preview: "sill", apply: drive },
    stones: {
      name: "磨盘",
      preview: "wall",
      apply({ local: [x, y, z] }) {
        const r = Math.hypot(x - 0.5, z - 0.5)
        if (r > 4.4) return
        if (r < 1.6) return "sill"
        return y < 2 || y > 4 ? "pale" : y < 3 ? "basalt" : "wall"
      },
    },
    overflow: {
      name: "水帘",
      preview: "sheet",
      apply({ local, random }) {
        const [x, y, z] = local.map(Math.floor)
        const side = Math.abs(13 - x)
        const rim = y > 7 ? Math.sqrt(Math.max(0, 12 ** 2 - (y - 7) ** 2)) : 12
        const gap = z - 24 - rim
        if (gap < -1.55 || gap > 0.5 || (side > 1 && random() < 0.61)) return
        return random(2) < 0.17 + side * 0.18 ? "froth" : "sheet"
      },
    },
    spray: {
      name: "水花",
      preview: "froth",
      apply({ local: [u, y, w], random }) {
        const r = Math.hypot(u - 13.5, w - 36.5)
        if (r > 6 + 1.5 * random()) return
        if (y > -4) return random() < 0.53 - r * 0.09 ? "froth" : undefined
        return r < 3 || r >= 5.9 ? "wake" : "sheet"
      },
    },
  },
  build({ place, params, random }) {
    const parts: Node[] = [
      ...moorings(),
      box("tower", "envelope", [-20, -6, -20], [20, 52, 20]),
      box("roof", "cap", [-14, 53, -16], [14, 67, 16]),
      box("lightning", "brass", [0, 66, 0], [0, 69, 0]),
      ...workshop(),
      ...overshot(),
      place("bakery", bakery, { transform: { translate: [35, 0, 11] } }),
      place("sails", sails, {
        transform: { translate: axle },
        params: { angle: params.angle, cloth: params.cloth },
      }),
      place("wheel", wheel, { transform: { translate: bucket }, params: { angle: params.water } }),
    ]
    for (let i = 0; i < 24; i++) {
      const theta = ((i + 0.2) * Math.PI) / 12
      const x = Math.sin(theta),
        z = Math.cos(theta)
      if (Math.min(Math.abs(x), Math.abs(z)) < 0.29) continue
      const r = 16.4 / Math.max(Math.abs(x), Math.abs(z), (Math.abs(x) + Math.abs(z)) * Math.SQRT1_2)
      const h = 6 + Math.floor(random("height-" + i) * 9)
      for (let j = 0; j < h; j++) {
        const key = i + "-" + j
        const u = Math.round(x * r + 0.9 * Math.sin(j * 0.67))
        const w = Math.round(z * r + 0.9 * Math.cos(j * 0.67))
        if (u >= 9 && w >= 13) continue
        const tint = random("color-" + key)
        parts.push(
          box(
            "ivy-" + key,
            tint < 0.18 ? "rose" : tint < 0.56 ? "tips" : "needles",
            [u - 1, 17 - j, w - 1],
            [u, 17 - j, w],
          ),
        )
      }
    }
    return parts
  },
  cameras: [
    { id: "mill", name: "朝雾散开", eye: [-77, 36, 184], target: [10, 43, 11], fov: 35, rect: [0, 0, 0.64, 1] },
    { id: "front", name: "风与水", eye: [61, 45, 155], target: [3, 46, 8], fov: 44, rect: [0.64, 0, 0.36, 0.34] },
    { id: "wheel", name: "水车", eye: [54, 13, 90], target: [12, 6, 24], fov: 31, rect: [0.64, 0.34, 0.36, 0.33] },
    { id: "inside", name: "风磨", eye: [10, 6, 6], target: [-4, 8, -3], fov: 72, rect: [0.64, 0.67, 0.36, 0.33] },
  ],
})
