import { defineBuilding, type Node, type Sample } from "astra-canvas"
import { stone } from "../stone.ts"

// 三条山脊各自沿岸伸展。以岸线为横轴，往湖心为正，南端逐渐收入浅滩。
function ridge(along: number, inland: number, side: number) {
  const t = along + 51 * side
  const fold = Math.sin(t * 0.078) + 0.48 * Math.sin(t * 0.19) + 0.27 * Math.cos(t * 0.42)
  const spur = Math.sin(t * 0.034 - 1.1) + 0.34 * Math.cos(t * 0.097)
  const end = side ? Math.min(1, Math.max(0, (235 - along) / 125)) : 1
  const breadth = side ? (along > -75 ? 19 : 27) : 25 + 11 * Math.min(1, Math.abs(along) / 160)
  const coast = (breadth + 6 * fold + 7 * spur) * end
  const d = coast - inland + 1.8 * Math.cos(inland * 0.65 + 0.41 * t)
  if (d < 0) return 0

  const peak = side ? 13 + 12 * Math.min(1, Math.max(0, -along / 140)) : 20
  const crest = (peak + 7 * fold + 6 * spur) * end
  const ramp = Math.min(1, d / 25)
  const bench = Math.floor(d / 5 + Math.sin(t / 10) * 0.38)
  return Math.max(1, Math.round(ramp * (0.6 * crest + 2 * Math.sin(0.45 * inland + t * 0.2)) + 1.7 * bench))
}

// 只记录岸边的高程。每根岩柱保留表皮、暴露的断面与下探湖床的石脊。
const width = 491, depth = 481
const heights = new Uint8Array(width * depth)
const index = (x: number, z: number) => (z + 235) * width + x + 245
for (let z = -235; z <= 245; z++) {
  for (let x = -245; x <= 245; x++) {
    const dx = 245 - Math.abs(x), dz = z + 235
    if (dx > 49 && dz > 59) continue
    heights[index(x, z)] = Math.max(
      dz <= 59 ? ridge(x, dz, 0) : 0,
      dx <= 49 ? ridge(z, dx, Math.sign(x)) : 0,
    )
  }
}

function crag({ local, random }: Sample) {
  const x = Math.floor(local[0]), y = Math.floor(local[1]), z = Math.floor(local[2])
  const id = index(x, z), top = heights[id] - 1
  if (y > top || top < 0) return
  if (y < top - 1 && Math.abs(x) < 245 && z > -235 && z < 245 && x % 19 && z % 17) {
    const ledge = Math.min(heights[id - 1], heights[id + 1], heights[id - width], heights[id + width])
    if (y < ledge - 1) return
  }
  const layer = (y + Math.floor((x + z) / 9) + Math.floor(z / 7) + 80) % 11
  if (y === top) {
    if (top === 0 && random() < 0.3) return "granite"
    const mat = Math.cos(0.29 * x + z * 0.17) + Math.sin(z * 0.41) + random()
    if (mat > -0.1 && top < 28) return mat > 0.95 ? "meadow" : "moss"
    return layer < 6 || top > 27 ? "granite" : "cliff"
  }
  if (top - y < 3 && layer < 3) return "moss"
  return y < 2 || layer < 3 ? "basalt" : layer === 9 ? "granite" : "cliff"
}

export default defineBuilding({
  name: "星镜 · 岩岸高山湖",
  environment: "ink",
  palette: stone,
  fills: {
    crag: { name: "褶岩与石苔", preview: "cliff", apply: crag },
    waterline: {
      name: "澄湖与浅汀", preview: "lake",
      apply({ local }) {
        const x = Math.floor(local[0]), z = Math.floor(local[2])
        const id = index(x, z)
        if (heights[id]) return "basalt"
        if (Math.abs(x) < 190 && z > -167) return "lake"
        const up = z >= -229 && heights[id - 6 * width]
        const side = Math.abs(x) > 190 && Math.abs(x) <= 239 && heights[id + Math.sign(x) * 6]
        return up || side ? "shoal" : "lake"
      },
    },
  },
  build() {
    const nodes: Node[] = [
      { id: "bed", kind: "box", center: [0.5, -7.5, 5.5], size: [width, 1, depth], fill: "basalt" },
      { id: "depth", kind: "box", center: [0.5, -4, 5.5], size: [width, 6, depth], fill: "lake" },
      { id: "mirror", kind: "box", center: [0.5, -0.5, 5.5], size: [width, 1, depth], fill: "waterline" },
    ]
    // 沿岸分段裁掉大块空域，局部改动无需重算整座湖。
    for (let i = -245; i <= 245; i += 62) {
      for (const side of [-1, 0, 1]) {
        const start = side ? Math.max(i, -175) : i, end = Math.min(i + 61, 245)
        if (start > end) continue
        const x0 = side ? (side < 0 ? -245 : 196) : start
        const z0 = side ? start : -235
        const w = side ? 50 : end - start + 1, d = side ? end - start + 1 : 60
        let h = 0
        for (let z = z0; z < z0 + d; z++)
          for (let x = x0; x < x0 + w; x++) h = Math.max(h, heights[index(x, z)])
        if (h) nodes.push({
          id: "ridge-" + side + "-" + i, kind: "box", size: [w, h + 7, d],
          center: [x0 + w / 2, (h - 7) / 2, z0 + d / 2], fill: "crag",
        })
      }
    }
    return nodes
  },
})
