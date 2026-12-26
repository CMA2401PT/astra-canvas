import { defineBuilding, type Node } from "astra-canvas"
import tree from "./tree/scene.ts"
import { width, depth } from "../coast.ts"
import { hash, landscape, noise, clamp, areas } from "../topography.ts"

// 作为独立作品打开时，自带一块 96 × 96 的缓坡。嵌回地图后读取实际坡度与林界。
const slope = (x: number, z: number) => 8 * noise(x, z, 27, 53)

export default defineBuilding({
  name: "山地林带",
  seed: 719,
  environment: "coast",
  params: { region: 0, relief: 1, density: 1, blossom: 0.038 },
  catalog: { tree },
  fills: {
    soilBed: {
      name: "林间草坡",
      preview: "moss",
      apply({ local: [x, y, z], params, random }) {
        const top = Math.round(slope(Math.floor(x), Math.floor(z)) * params.relief)
        if (y >= top + 1) return
        return y < top ? "soil" : random() < 0.85 ? "moss" : "grass"
      },
    },
  },
  build({ seed, params: p, place }) {
    const region = Math.min(areas.length, Math.max(0, Math.round(p.region)))
    const map = region ? landscape() : undefined
    const groups = new Map<string, Node[]>()
    const canopy = p.density
    const relief = Math.min(1.65, Math.max(0, p.relief))
    // 固定地块编号。改林木密度时，新增个体会补到空地中，原有树木不移动。
    const w = map ? width : 96,
      d = map ? depth : 96
    for (let z0 = 0; z0 < d; z0 += 6)
      for (let x0 = 0; x0 < w; x0 += 6) {
        const rand = (salt: number) => hash(x0, z0, salt + seed)
        const x = x0 + Math.floor(1 + rand(0) * 4) - (map ? 0 : 48),
          z = z0 + Math.floor(1 + rand(1) * 4) - (map ? 0 : 48)
        if (x >= w || z >= d) continue
        const i = x + width * z
        const gap = map ? map.clearance[i] : 3 * Math.min(48 + x, 48 + z, 47 - x, 47 - z)
        if ((map && map.biome[i] !== region) || gap < 8) continue
        const altitude = map ? map.hills[i] : slope(x, z)
        const sunny = noise(x, z, 31, seed)
        if (rand(2) > canopy * (0.79 + 0.34 * sunny) * (altitude > 37 ? 0.58 : 1)) continue
        const spruce = rand(3) < clamp(altitude / 49 + noise(x, z, 61, 17) * 0.73 - 0.27)
        const pink = rand(4) < p.blossom * (altitude > 25 ? 0.06 : gap < 22 ? 3 : 0.68)
        const species = pink
          ? 5
          : spruce
            ? sunny > 0.41
              ? 0
              : 1
            : rand(5) < 0.04
              ? 6
              : 2 + Math.floor(sunny * 1.55 + rand(6) * 1.44)
        const h = Math.round((species <= 1 ? 11 : 7) + rand(7) * (species <= 1 ? 5 : 4))
        const r = Math.min(gap / 3 - 0.2, pink ? 2.15 : (species <= 1 ? 2.4 : 2.55) + rand(8) * 0.87)
        const key = "stand-" + Math.floor(x0 / 96) + "-" + Math.floor(z0 / 96)
        if (!groups.has(key)) groups.set(key, [])
        groups.get(key)!.push(
          place("tree-" + x0 + "-" + z0, tree, {
            seed: Math.floor(rand(9) * 4294967296),
            transform: { translate: [x, 1 + Math.round(altitude * relief), z] },
            params: { height: h, species, radius: Math.round(r * 10) / 10 },
          }),
        )
      }
    const nodes: Node[] = [...groups.entries()].map(([id, children]) => ({ kind: "group", id, children }))
    if (!map) {
      const h = 1 + Math.ceil(8 * relief)
      nodes.unshift({
        kind: "box",
        id: "ground",
        center: [0, h / 2, 0],
        size: [96, h, 96],
        fill: "soilBed",
        params: { relief },
      })
    }
    return nodes
  },
})
