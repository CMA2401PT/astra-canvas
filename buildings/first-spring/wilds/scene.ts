import { defineBuilding, type Node } from "astra-canvas"
import fir from "./conifer/scene.ts"
import blooming from "./orchard/scene.ts"
import { land } from "../basin/land.ts"
import { X, Z, hash, noise, index, sat, smooth } from "../survey.ts"
import { clearance } from "../terrain-plan.ts"
import { habitat } from "../fauna/colonies.ts"

export default defineBuilding({
  name: "林线、临水花木与冰碛",
  namespace: "spring-wilds",
  seed: 1024,
  params: { forest: 1, orchard: 1 },
  palette: {
    snow: { name: "雪帽", color: "#ebefff", texture: 0.17 },
    granite: { name: "漂砾", color: "#89828b", texture: 0.41 },
    face: { name: "断面", color: "#6c707b", texture: 0.53 },
    white: { name: "石英脉", color: "#b9b5ad" },
    moss: { name: "水苔", color: "#758c41", pattern: "leaf" },
    jade: { name: "岩蕨", color: "#548446", pattern: "leaf" },
    ice: { name: "冰舌", color: "#8bcaf6", pattern: "glass" },
    blue: { name: "冰川蓝", color: "#4e9cdc", pattern: "glass" },
    bright: { name: "冰缘", color: "#c6edff", pattern: "glass" },
  },
  fills: {
    graniteCap: {
      name: "冻融漂砾",
      preview: "granite",
      apply({ uvw: [x, y, z], cell, random, params: { cold, ice } }) {
        if (cell[1] < 0) return
        const i = index(cell[0], cell[2])
        const { level, heat, water } = land()
        if (cell[1] === level[i] - 1 && heat[i] > -6 && water[i] > 0) return
        if (!ice && y > 0.77 + 0.09 * x + 0.092 * z) return
        const wet = random(1)
        if (ice) {
          const ridge = 0.74 + 0.24 * (x - 0.5) - 0.12 * Math.abs(z - 0.53)
          if (y > ridge || Math.abs(x - 0.5) * 0.8 + Math.abs(z - 0.5) > 0.76) return
          return y > ridge - 0.09 ? (wet > 0.37 ? "snow" : "bright") : y + wet * 0.08 < 0.53 ? "blue" : "ice"
        }
        if (y > 0.52 + random(3) * 0.23) {
          if (cold) return "snow"
          if (random(5) > 0.5) return wet > 0.37 ? "jade" : "moss"
        }
        return Math.abs(y - 0.46 + x * 0.26 - z * 0.25) < 0.08 ? "white" : wet > 0.42 ? "granite" : "face"
      },
    },
  },
  build({ params, place, seedFor, seed }) {
    const { level, water, sites, roads, heat, slope } = land()
    const conifers: Node[] = [],
      garden: Node[] = [],
      stones: Node[] = []
    const forest = sat(params.forest),
      orchard = sat(params.orchard)
    // 小格内只产生一个候选，边界与高差筛选后，由连续的林团密度决定选中概率。
    for (let a = -X + 9; a < X - 13; a += 5)
      for (let b = -Z + 8; b < Z - 13; b += 5) {
        const x = Math.floor(a + hash(a, b, seed) * 4.9),
          z = Math.floor(b + hash(a, b, seed + 1) * 4.9)
        const i = index(x, z),
          y = level[i]
        if (water[i] < 0.9 || sites[i] < 2 || roads[i] < 1.3 || slope[i] > 3 || y > 112 || clearance(x, z) < 1)
          continue
        const id = x + "_" + z,
          n = hash(x, z, seed + 92),
          h = hash(x, z, seed + 98)
        if (heat[i] < -5 && y > 2) {
          const treeline = smooth(111, 45, y) * smooth(2, 10, y)
          const cluster = noise(x, z, 46, 541) * 0.73 + noise(x, z, 16, 45) * 0.27
          const belt = smooth(0.39, 0.74, cluster)
          const lake = smooth(3, 19, water[i])
          const chance = (0.019 + belt * (0.49 + 0.35 * smooth(6, 42, y))) * treeline * (0.31 + 0.69 * lake)
          if (n > forest * chance) continue
          const height = Math.round(6 + (7 + h * 11) * (0.53 + 0.47 * treeline) * (0.48 + 0.52 * belt))
          const spread = Math.max(2, Math.round(0.208 * height + 0.75 * hash(x, z, 565)))
          if (roads[i] < spread || sites[i] < spread || Math.min(clearance(x, z), habitat(x, z)) < spread) continue
          const key = "pine-" + id
          conifers.push(
            place(key, fir, {
              seed: seedFor(key),
              transform: { translate: [x, y - 1, z] },
              params: { height, spread, cap: 0.31 + 0.52 * noise(x, z, 37, 526) },
            }),
          )
        } else if (heat[i] > 2 && slope[i] < 2) {
          const cluster = noise(x, z, 22, 105)
          const shore = 1 - smooth(3, 10, water[i])
          const chance = (0.016 + smooth(0.36, 0.78, cluster) * 0.143 + shore * 0.041) * orchard
          if (n > chance) continue
          const e = hash(x, z, seed + 15)
          const species =
            e < 0.1 ? 2 : e < 0.26 ? 3 : e < 0.31 ? 4 : e < 0.37 ? 5 : (shore > 0.23 && e > 0.57) || e > 0.9 ? 0 : 1
          const height = Math.floor(6 + h * h * 12 + cluster * 4 + (species === 0 ? 3 : 0))
          const spread = 0.68 + hash(x, z, 61) * 0.32
          const radius = height * 0.48 * spread
          if (
            roads[i] < radius - 0.5 ||
            sites[i] < radius * 0.8 ||
            Math.min(clearance(x, z), habitat(x, z)) < radius
          )
            continue
          const key = "bud-" + id
          garden.push(
            place(key, blooming, {
              seed: seedFor(key),
              transform: { translate: [x, y, z] },
              params: { height, species, spread },
            }),
          )
        }
      }
    for (let a = -X + 10; a < X - 17; a += 9)
      for (let b = -Z + 10; b < Z - 17; b += 9) {
        const x = Math.floor(a + hash(a, b, 614) * 9),
          z = Math.floor(b + hash(a, b, 615) * 9)
        const i = index(x, z),
          y = level[i],
          cold = Number(heat[i] < 0),
          r = hash(x, z, seed)
        if (roads[i] < 4 || sites[i] < 4 || Math.min(clearance(x, z), habitat(x, z)) < 3 || y > 117 || slope[i] > 3)
          continue
        const coast = Math.abs(water[i]),
          ice = Number(cold && water[i] < 0 && heat[i] < -8)
        const chance = ice
          ? 0.012 + 0.3 * smooth(8, 0, coast)
          : water[i] < -1
            ? 0
            : 0.021 + 0.28 * smooth(7, 0, coast) + 0.09 * smooth(25, 85, y)
        if (r >= chance) continue
        const scale = (0.45 + 1.25 * hash(x, z, 674)) * (ice ? 1.43 : cold ? 1.17 : 0.84)
        const count = 2 + Math.round(hash(x, z, 675) * 3)
        for (let k = 0; k < count; k++) {
          const w = scale * (k === 0 ? 2.55 : 1.14 + hash(x, z, 84 + k))
          const h = (ice ? 1.5 : 0.89) * w + hash(x, z, 215 + k) * w
          const u = x + 0.5 + (k === 0 ? 0 : (hash(x, z, 413 + k) - 0.5) * w * 3)
          const v = z + 0.5 + (k === 0 ? 0 : (hash(x, z, 519 + k) - 0.5) * w * 3)
          const j = index(u, v)
          if (roads[j] < w + 0.2 || sites[j] < w || (water[j] < -1 && !ice)) continue
          stones.push({
            id: "moraine-" + x + "_" + z + "-" + k,
            kind: "ellipsoid",
            center: [0, 0, 0],
            radii: [Math.max(1, w * (ice ? 1.28 : 1)), Math.max(1.2, h), Math.max(1, w * (ice ? 0.84 : 1.21))],
            transform: {
              translate: [u, level[j] - 0.23, v],
              rotate: [ice ? -12 : 15 * hash(x, z, 231 + k), hash(x, z, 734) * 360, ice ? 13 : 0],
            },
            fill: "graniteCap",
            params: { cold, ice },
          })
        }
      }
    return [
      { id: "shingle", kind: "group", name: "冰碛带", children: stones },
      { id: "taiga", kind: "group", name: "寒带山林", children: conifers },
      { id: "trees", kind: "group", name: "六色河岸林", children: garden },
    ]
  },
})
