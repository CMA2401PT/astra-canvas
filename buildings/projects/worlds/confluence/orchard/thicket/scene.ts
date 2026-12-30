import { defineBuilding, type Node } from "astra-canvas"
import cherry from "@/shared/nature/trees/cloud-tree"
import pine from "./pine/scene.ts"
import { blossomSites } from "../plan.ts"
import { survey, index, west, north, width, depth } from "../terraces/relief.ts"
import { grain, noise, smooth, limit } from "../terraces/noise.ts"

export default defineBuilding({
  name: "一溪桃花，两山松",
  namespace: "confluence-orchards",
  seed: 518,
  params: { bloom: 1 },
  normalize: ({ bloom }) => ({ bloom: limit(bloom) }),
  palette: {
    laurel: { name: "山茶", color: "#47682c", pattern: "leaf" },
    fern: { name: "蕨", color: "#689331", pattern: "leaf" },
    green: { name: "野豆", color: "#94b442", pattern: "leaf" },
    pink: { name: "桃红", color: "#ed7994", pattern: "leaf" },
    peach: { name: "杏白", color: "#ffcee1", pattern: "leaf" },
    poppy: { name: "野花", color: "#eb523b", pattern: "leaf" },
    honey: { name: "金盏", color: "#f4be3d", pattern: "leaf" },
    cliff: { name: "次生岩", color: "#78737b", texture: 0.42 },
    face: { name: "日照石", color: "#a4978b" },
    crest: { name: "崖苔", color: "#597b36", pattern: "leaf" },
    deep: { name: "石荫", color: "#4b4e5b" },
    yellow: { name: "斑驳", color: "#c1af8a" },
  },
  fills: {
    rosary: {
      name: "一簇山花",
      preview: "fern",
      apply({ uvw: [u, v, w], random, params: { color, bloom } }) {
        const r = (2 * u - 1) ** 2 + (2 * v - 1) ** 2 + (2 * w - 1) ** 2
        if (r > 0.57 + 0.6 * random()) return
        if (v > 0.42 && random(1) < bloom * 0.28 && color > 0.4)
          return color < 0.63 ? "poppy" : color < 0.76 ? "honey" : random(2) > 0.44 ? "pink" : "peach"
        return random(3) * 0.53 + v * 0.53 > 0.64 ? "green" : v > 0.35 ? "fern" : "laurel"
      },
    },
    bluff: {
      name: "水岸群石",
      preview: "face",
      apply({ uvw: [u, v, w], random, params: { garden } }) {
        const k = v - 0.31 * u + 0.09 * w
        if (k > 0.76 + 0.16 * random()) return
        if (k > 0.55 && garden) return random(2) > 0.21 ? "crest" : "green"
        if (k > 0.58 && random(5) > 0.45) return "yellow"
        if (k < 0.12) return "deep"
        return random(3) + 0.36 * u > 0.63 ? "face" : "cliff"
      },
    },
  },
  build({ place, seedFor, seed, params: { bloom } }) {
    const { level, slope, coast, verge, site, use } = survey()
    const trees: Node[] = [],
      understory: Node[] = [],
      coastland: Node[] = []
    for (const [x, z, h, w] of blossomSites) {
      const key = "peach-" + x + "." + z
      trees.push(
        place(key, cherry, {
          seed: seedFor(key),
          params: { width: w, height: h, blossom: +(grain(x, z, 901) < bloom) },
          transform: { translate: [x, level[index(x, z)] - 1, z] },
        }),
      )
    }
    // 分格选址，再按枝冠半径与房檐、道路和邻树筛选。
    for (let a = west + 10; a < west + width - 13; a += 6)
      for (let b = north + 10; b < north + depth - 13; b += 6) {
        const x = a + Math.floor(grain(a, b, seed) * 5)
        const z = b + Math.floor(grain(a, b, seed + 1) * 5)
        const i = index(x, z),
          y = level[i]
        if (use[i] !== 1 || y < 2 || y > 153 || slope[i] > 6 || coast[i] < 0.6 || site[i] < 3 || verge[i] < 4)
          continue
        if (z > 18 && z < 48 && x > 16 && x < 62) continue
        const upper = z < -127 || x < -130 || (z > 100 && x < -55)
        const grove = 0.45 + noise(x, z, 32, 872) + 0.33 * noise(x, z, 12, 873)
        const chance = upper ? 0.29 + smooth(0.19, 0.73, grove) * 0.74 : 0.09 + 0.49 * grove
        if (grain(x, z, seed + 2) > chance) continue
        if (blossomSites.some(([u, v]) => Math.hypot(x - u, z - v) < 10)) continue
        const h = Math.min(160 - y, Math.round((upper ? 8 : 7) + grain(x, z, seed + 3) * (upper ? 13 : 8)))
        const room = Math.min(x - west, west + width - 1 - x, z - north, north + depth - 1 - z)
        const r = Math.min(
          Math.round(h * (0.42 + 0.14 * grain(x, z, 214))),
          Math.floor(site[i]),
          Math.floor(room * 0.76),
        )
        if (r < 3 || h < 6) continue
        const key = "pine-" + x + "." + z
        trees.push(
          place(key, pine, {
            seed: seedFor(key),
            params: { height: h, spread: r, twist: 0.5 + grain(x, z, 377) },
            transform: { translate: [x, y - Math.max(1, slope[i]), z] },
          }),
        )
      }
    for (let a = west + 4; a < west + width - 7; a += 4)
      for (let b = north + 4; b < north + depth - 7; b += 4) {
        const x = a + Math.floor(3.8 * grain(a, b, 842)),
          z = b + Math.floor(3.8 * grain(a, b, 843))
        const i = index(x, z),
          y = level[i]
        if (use[i] !== 1 || y <= 0 || y > 153 || site[i] < 1.7 || verge[i] < 3.7) continue
        const cluster = 0.54 + noise(x, z, 13, 31) + noise(x, z, 31, 85) * 0.51
        const mountain = z < -112 || x < -133 || z > 105
        const shore = y < 5 || (coast[i] < 8 && slope[i] > 1)
        const key = x + "." + z
        const hash = grain(x, z, 123)
        if ((shore && hash < 0.94) || (mountain && hash < 0.48 && slope[i] > 2)) {
          const h = 1.65 + grain(x, z, 191) * (shore ? 2.75 : 4.3)
          coastland.push({
            id: "slab-" + key,
            kind: "ellipsoid",
            center: [x + 0.5, y - 0.68, z + 0.5],
            radii: [2.1 + hash * 2.36, h, 1.71 + 1.58 * grain(x, z, 84)],
            fill: "bluff",
            params: { garden: +(y > 2 && grain(x, z, 321) > 0.34) },
          })
        }
        if (cluster < 0.25 || grain(x, z, 462) > cluster + (shore ? 0.11 : -0.1)) continue
        const w = Math.min(1.48 + hash * (mountain ? 3.5 : 1.6), site[i] - 0.3, verge[i] - 1.6)
        if (w < 1.25) continue
        const color = mountain && y > 54 ? 0 : 0.55 + noise(x, z, 18, 204)
        understory.push({
          id: "bramble-" + key,
          kind: "ellipsoid",
          fill: "rosary",
          center: [x + 0.5, y + 0.32, z + 0.5],
          radii: [w, Math.max(1.5, w * 0.75), w * 0.84],
          params: { color, bloom },
        })
      }
    return [
      { kind: "group", name: "松根石", id: "stones", children: coastland },
      { kind: "group", name: "四月山花", id: "shrubs", children: understory },
      { kind: "group", name: "桃松", id: "grove", children: trees },
    ]
  },
  environment: "coast",
  cameras: [
    { id: "ridge", name: "山门", eye: [20, 140, 341], target: [-43, 40, -19], fov: 42, rect: [0, 0, 1, 1] },
  ],
})
