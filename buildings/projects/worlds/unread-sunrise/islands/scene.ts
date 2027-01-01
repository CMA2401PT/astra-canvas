import { defineBuilding, type Node } from "astra-canvas"
import tree from "@/shared/nature/trees/cloud-tree"
import { box, clamp, enamel, paint } from "../atelier.ts"
import { TILE_STRIDE, ground, height, islandColumnSpans, tile } from "./relief.ts"

export default defineBuilding({
  name: "一条晨昏线 · 两岸与山脊", namespace: "unread-sunrise-islands", environment: "ink", seed: 2727,
  palette: {
    ...enamel, granite: paint("背光花岗岩", "292844"), shadow: paint("山影", "3b4463"),
    rock: paint("雪线", "7a829a"), forest: paint("杉影", "175153"),
    meadow: paint("苔", "30816d"), fern: paint("蕨", "589762"), green: paint("草甸", "8aaa4b"),
    hay: paint("初晴", "daba50"), needles: paint("松针", "106162"), buds: paint("松梢", "4dad81"),
    autumn: paint("红杉", "cf4c2e"), rust: paint("橘黄", "ff9633"),
  },
  fills: {
    slopes: {
      name: "山坡、草甸和裸岩",
      preview: "meadow",
      columnSpans: islandColumnSpans,
      apply: ({ local: [x, y, z] }) => ground(x, y, z),
    },
    pine: {
      name: "杉林", preview: "forest",
      apply({ local: [x, y, z], params: { cx, cz, base, h, warm }, random }) {
        const v = (y - base) / h, r = Math.hypot(x - cx, z - cz)
        if (v < 0.24) return r < 0.97 ? "walnut" : undefined
        const t = (v * 4.1) % 1
        const w = h * 0.25 * (1.26 - v) * (1 - t * 0.59)
        if (r > w + 0.52 * random()) return
        if (v >= 0.93) return warm ? "ivory" : "buds"
        if (warm) return t < 0.32 ? "autumn" : "rust"
        return t < 0.21 ? "spruce" : t > 0.71 ? "buds" : "needles"
      },
    },
  },
  build({ random, seedFor, place }) {
    const nodes: Node[] = []
    const size = TILE_STRIDE
    for (let z = -480; z < 480; z += size) for (let x = -640; x < 640; x += size) {
      const { upper, lower } = tile(x, z, size)
      if (!upper) continue
      nodes.push(box("relief" + x + "-" + z, [x + size / 2, (upper + lower) / 2, z + size / 2], [size, upper - lower, size], "slopes"))
    }
    for (let i = 0; i < 3500; i++) {
      const x = Math.floor(random("x" + i) * 1248) - 624, z = Math.floor(random("z" + i) * 928) - 464
      const base = height(x, z)
      if (base < 5 || base > 87 || Math.abs(height(x + 3, z + 2) - base) > 5) continue
      if ((x > -490 && x < -150 && z > -170 && z < 176) ||
          (x > -322 && x < -100 && z > 238 && z < 395) ||
          (x > 83 && x < 465 && z > 7 && z < 281) ||
          (x > 90 && x < 190 && z > 300) ||
          (x > 160 && x < 290 && z < -163 && z > -311)) continue
      const h = 9 + Math.floor(random("h" + i) * 19)
      const size = 2 * Math.ceil(h / 4) + 1
      const warm = +(random("autumn" + i) < (x < 0 ? 0.22 : 0.07))
      const cx = x + 0.5, cz = z + 0.5
      nodes.push(box("fir" + i, [cx, base + h / 2, cz], [size, h, size], "pine", { cx, cz, base, h, warm }))
    }
    for (const [i, [x, z, h]] of [
      [-308, 336, 28], [-290, 356, 22], [-323, 316, 26], [-276, 259, 17], [-282, 291, 16],
      [-155, 318, 14], [-466, 75, 20], [-388, 97, 14], [175, 183, 22], [400, 179, 26],
      [349, 219, 16], [418, 123, 21], [134, 349, 24], [154, 365, 15], [-413, -71, 23],
    ].entries()) {
      const id = "orchard-" + i, base = height(x, z)
      if (base > 0) nodes.push(place(id, tree, { seed: seedFor(id), transform: { translate: [x, base, z] },
        params: { height: h, width: clamp(h - 1, 14, 24), blossom: +(i % 3 === 0) } }))
    }
    return nodes
  },
})
