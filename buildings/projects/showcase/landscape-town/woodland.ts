import type { BuildContext, Fills, Node, Palette } from "astra-canvas"
import grove from "@/shared/nature/trees/grove"
import cloud from "@/shared/nature/trees/cloud-tree"
import cherry from "@/shared/nature/trees/cherry-tree"
import avenue from "@/shared/nature/trees/street-tree"
import { ground, type Field } from "./valley.ts"
import { box } from "./site.ts"

export const needles: Palette = {
  fir: { name: "冷杉", color: "#216052", pattern: "leaf", texture: 0.28 },
  bough: { name: "松枝", color: "#328166", pattern: "leaf", texture: 0.28 },
  shoot: { name: "松梢", color: "#6aa252", pattern: "leaf", texture: 0.3 },
}
export const forestFills: Fills = {
  pineTree: {
    name: "三层云杉与残雪", preview: "fir",
    apply({ local: [x, y, z], params: { height, r, frost, clear }, random }) {
      const h = Math.floor(y) - clear
      if (!x && !z && h < height - 1) return h < height * 0.65 ? "wood" : "fir"
      const d = Math.hypot(x, z) + random() * 0.48
      for (let i = 0; i < 3; i++) {
        const hem = Math.floor(height * (0.2 + 0.23 * i))
        const t = (h - hem) / (i < 2 ? height * 0.36 : height - hem)
        if (t < 0 || t >= 1 || d > (1 - t) * (r - i * 0.58) + 0.68) continue
        if (frost && t > 0.48 && random(2) > 0.22) return "snow"
        return random(1) + t * 0.61 > 1.08 ? "shoot" : i === 0 || random(2) > 0.65 ? "fir" : "bough"
      }
    },
  },
}

export function woodland(ctx: BuildContext, field: Field) {
  const { place, seedFor, random, params: { blossom } } = ctx
  // Match the grove's continuous relief coordinates and its half-cell trunk centres.
  const slope = { width: 36, depth: 26, ridgeWidth: 36, height: 5, relief: 1, density: 0.9 }
  const parts: Node[] = [
    { ...box("orchard-bank", [-84, slope.height / 2, 47], [slope.width, slope.height, slope.depth], "terrain"), params: { relief: slope.relief } },
    place("orchard", grove, { name: "车站南园", params: slope, transform: { translate: [-84, 0, 47] } }),
  ]
  function street(x: number, z: number, flowers = false, height = 9) {
    const id = `avenue-${x}-${z}`
    parts.push(place(id, avenue, {
      seed: seedFor(id), params: { height, width: 7, blossom: flowers ? blossom : 0 },
      transform: { translate: [x, 0, z] },
    }))
  }
  for (const x of [-91, -72]) street(x, 13, true)
  for (const x of [-100, -89, -78, -67]) street(x, 31)
  for (const z of [39, 50, 59, 80]) street(-60, z, z % 2 === 0)
  for (const z of [34, 45, 56, 80]) street(-44, z, z === 34 || z === 56)
  for (const x of [-36, -25, -14, -3]) street(x, 15, false, 7)
  for (const x of [58, 70, 81, 99]) street(x, 34, x === 70 || x === 81)
  for (const x of [55, 64, 73, 82, 91, 100]) street(x, 15, x === 55 || x === 82)
  for (const [x, z, w, h, pink] of [
    [-36, 38, 12, 16, 1], [-34, 55, 11, 13, 0], [2, 78, 13, 15, 1],
    [35, 74, 14, 15, 1], [96, 6, 12, 14, 0], [-68, 80, 12, 14, 1],
  ]) {
    const id = `cloud-${x}-${z}`
    parts.push(place(id, cloud, { seed: seedFor(id), params: { width: w, height: h, blossom: pink * blossom },
      transform: { translate: [x, 0, z] } }))
  }
  for (const [x, z] of [[-91, 80], [-79, 81], [-34, 80], [-23, 82], [47, 38], [36, 42], [27, 83]]) {
    const id = `cherry-${x}-${z}`
    parts.push(place(id, cherry, { seed: seedFor(id), params: { width: 9, height: 12, blossom: 0.85 * blossom },
      transform: { translate: [x + 0.5, 0, z + 0.5] } }))
  }

  // A single-cell taproot sits on the same sampled column as the slope. Keep an open
  // strip under both runs of seats, and thin out the stands close to the snowline.
  for (let i = -12; i <= 12; i++) for (let j = -10; j <= 10; j++) {
    const id = `fir-${i}-${j}`
    const x = 8 * i + Math.floor(random(id + "/x") * 2) - 1
    const z = 8 * j + Math.floor(random(id + "/z") * 2) - 1
    const north = z <= -48 || (x >= 40 && z <= -16)
    const east = (x >= 52 && z >= 57) || (x >= 81 && z >= 46)
    if (!north && !east) continue
    if (x > -8 && x < 28 && z < -18) continue
    if (x < -82 && z > -53) continue
    const c = field.column(x + 0.5, z + 0.5)
    if (!c || c.water !== undefined || random(id + "/density") > (c.ground > 16 ? 0.28 : 0.84)) continue
    const y = ground(field, x, z)!
    const height = 8 + Math.floor(random(id + "/height") * 8)
    const r = height > 11 ? 3 : 2
    // Raise the first whorl on a steep face while keeping the trunk rooted.
    let clear = 0
    for (let u = x - r; u <= x + r; ++u) for (let v = z - r; v <= z + r; ++v)
      clear = Math.max(clear, (ground(field, u, v) ?? y) - y - Math.floor(height * 0.2))
    if (clear > 6) continue
    parts.push({
      ...box(id, [0, (height + clear) / 2, 0], [2 * r + 1, height + clear, 2 * r + 1], "pineTree"),
      params: { height, r, clear, frost: +(north && y >= 12) },
      transform: { translate: [x + 0.5, y, z + 0.5] },
    })
  }
  return parts
}
