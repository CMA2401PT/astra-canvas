import {
  lake, mountain, plain, river, terrain, terrainField, type Fills, type Palette, type Point2,
} from "astra-canvas"

import { occupiedWater, upperMast } from "./site.ts"

// The passenger platform and the lookout share one level, just above the eastern saddle.
export const summit = (peak: number) => Math.ceil(peak * 0.78) + 1
const terrace: Point2[] = [[-3, -78], [20, -78], [22, -76], [22, -69], [19, -66], [0, -66], [-3, -69]]

export function valley(peak: number, waterways: number, lakeDepth: number) {
  const land = terrain("land", [
    plain([
      [-105, -74], [-89, -90], [90, -90], [105, -75],
      [105, 73], [88, 90], [-89, 90], [-105, 74],
    ]),
    mountain([
      [-105, -74], [-89, -90], [-37, -90], [-23, -73], [-40, -55],
      [-65, -47], [-86, -38], [-101, -43],
    ], { height: peak * 0.66 }),
    mountain([[-101, -67], [-78, -89], [-60, -74], [-70, -52], [-83, -46]],
      { height: peak * 0.94 }),
    mountain([
      [-73, -78], [-52, -90], [-13, -90], [5, -80], [-2, -58],
      [-22, -47], [-39, -51], [-53, -45], [-64, -53],
    ], { height: peak + 2 }),
    mountain([
      [-17, -90], [37, -90], [49, -70], [39, -56], [22, -51],
      [7, -46], [-1, -52], [-17, -51], [-27, -66],
    ], { height: peak * 0.78 }),
    mountain([
      [29, -90], [90, -90], [105, -75], [101, -46], [96, -35],
      [77, -53], [66, -50], [50, -57], [41, -54], [28, -70],
    ], { height: peak * 0.62 }),
    mountain([[57, -76], [76, -89], [97, -71], [88, -50], [69, -55]],
      { height: peak * 0.97 }),
    mountain([
      [44, 80], [53, 63], [67, 57], [78, 43], [93, 41],
      [105, 52], [105, 73], [88, 90], [56, 90],
    ], { height: 12 }),
    plain(terrace, { y: summit(peak) }),
    plain([[-102, -48], [-86, -48], [-86, -32], [-102, -32]], { y: 6 }),
  ], { base: -8, name: "松岭、鹭湖与河谷", fill: "valley", params: { peak } })
  if (waterways) land.features.push(
    river([
      [33, -96], [34, -75], [47, -56], [49, -30], [37, -6],
      [28, 16], [23, 38], [26, 54], [19, 71], [6, 96],
    ], { width: 16, depth: 4, y: -1 }),
    lake([
      [28, -24], [34, -35], [31, -45], [41, -54], [58, -48],
      [68, -45], [77, -47], [92, -35], [90, -22], [99, -10],
      [91, 6], [85, 9], [82, -5], [73, -9], [57, -8],
      [46, -1], [42, 10], [33, 14], [27, 5], [28, -8],
    ], { depth: lakeDepth, y: -1 }),
  )
  return land
}

export type Field = ReturnType<typeof terrainField>

// Coordinates of terrain columns are integer cell addresses. Sample the centre, like the voxeliser.
export function ground(field: Field, x: number, z: number) {
  const c = field.column(x + 0.5, z + 0.5)
  return c && Math.ceil(c.ground - 0.5)
}

export const colors: Palette = {
  turf: { name: "河谷草甸", color: "#83b85c", texture: 0.33 },
  clover: { name: "三叶草", color: "#9bc763", texture: 0.34 },
  heath: { name: "高山矮草", color: "#63995d", texture: 0.38 },
  chalk: { name: "白云岩", color: "#b6b7ad", texture: 0.34 },
  crag: { name: "青灰山岩", color: "#869299", texture: 0.38 },
  seam: { name: "沉积岩层", color: "#676878", texture: 0.32 },
  pool: { name: "深潭", color: "#177eaa", pattern: "water", opacity: 0.92 },
  bay: { name: "青湾", color: "#219eb6", pattern: "water", opacity: 0.9 },
  ripple: { name: "日光水纹", color: "#59ced1", pattern: "water", opacity: 0.88 },
  shallows: { name: "碧滩", color: "#48c3c5", pattern: "water", opacity: 0.83 },
  ashlar: { name: "砌石", color: "#899393", texture: 0.25, pattern: "brick" },
  coping: { name: "浅石压顶", color: "#d4cdbc", texture: 0.15, pattern: "tile" },
  path: { name: "金砂步道", color: "#ddbb87", texture: 0.25 },
  paving: { name: "暖色石板", color: "#e2d6bc", pattern: "tile", texture: 0.15 },
  band: { name: "赤陶嵌条", color: "#b47558", pattern: "brick", texture: 0.17 },
}

// The built-up banks have a masonry face at the waterline. Exposed beds elsewhere stay sandy.
function inTown(x: number, z: number) {
  return (x < 33 && z > -25 && z < 64) || (x >= 33 && x < 86 && z > -12 && z < 38)
}

// Footpaths are inlaid in the grass layer so thresholds, roads and tree pits remain independent.
function walk(x: number, z: number) {
  if (Math.abs(z - 24) < 8 || Math.abs(x + 52) < 8 && z > 23) return "coping"
  if (x < -60 && z >= 5 && z < 19)
    return Math.abs(x + 81.5) < 2 || (x + z) % 11 === 0 ? "band" : "paving"
  if (x >= -60 && x <= 26 && z >= -3 && z < 17)
    return z < 1 || x < -45 || x > 5 ? "paving" : undefined
  if (x >= -31 && x < 11 && z >= 30 && z < 62)
    return z > 57 && Math.abs(x + 11.5) < 2 ? "band" : "paving"
  if (x > 9 && x < 27 && z >= -26 && z < -3) return "coping"
  if (x >= 24 && x <= 34 && z >= -36 && z < -3) return "paving"
  if (x >= 40 && x < 88 && z > -10 && z < 18) {
    const r = Math.hypot(x - 67, z - 5)
    return Math.abs(r - 12) < 0.8 || Math.abs(r - 17) < 0.8 ? "band" : "paving"
  }
  if (x > 34 && x < 90 && z > 29 && z < 48 && Math.abs(z - 38 - Math.sin(x * 0.13) * 3) < 2) return "path"
  if (x < -59 && Math.abs(z - 62 + Math.sin(x * 0.17) * 2) < 2) return "path"
  if (z > 56 && Math.abs(x + 12 + Math.sin((z - 56) / 7) * 6) < 2) return "path"
  if (z > -42 && z < 14 && Math.abs(x + 60.5) < 1.6) return "path"
}

export const landscape: Fills = {
  valley: {
    name: "雪线、草甸与深浅水带", preview: "turf",
    apply({ local: [x, y, z], terrain: c, params: { peak }, random }) {
      if (!c) return
      // The upper mast has a 3 × 3 footing at valley datum and a one-cell shaft.
      if (y > 0 && Math.max(Math.abs(x - upperMast[0] - 0.5), Math.abs(z - upperMast[1] - 0.5)) <= (y < 2 ? 1 : 0)) return
      const depth = c.ground - y
      if (c.water !== undefined) {
        if (depth <= 0) {
          if (occupiedWater(x, z)) return
          const d = c.water - c.ground
          const wave = Math.sin(0.49 * x + z) + 0.62 * Math.cos(z * 2.31 - x * 0.24)
          if (wave > 1.4 && random() < 0.37) return "ripple"
          return d < 2.7 ? "shallows" : d < 4.6 || wave > 0.89 ? "bay" : "pool"
        }
        if (depth < 1) return "sand"
      }
      // A dark cut edge with a fine copper line finishes the scale model.
      if (y < -7) return "graphite"
      if (y < -6 && c.ground > -3) return "brass"
      if (y < -3) return "seam"
      if ((x >= -3 && x <= 22 && z > -78 && z < -66 && c.ground === summit(peak)) ||
          (x > -102 && x < -86 && z > -48 && z < -32))
        return depth < 1 ? "coping" : depth < 2 ? "slate" : "ashlar"
      const stripe = Math.sin(x * 0.26 + z * 0.13) + Math.cos(z * 0.46 - x * 0.11)
      if (depth > 1) {
        if (y < 0 && inTown(x, z)) return "ashlar"
        if (depth < 2 && y < 7) return "soil"
        return y + stripe > 14 ? "chalk" : stripe + Math.sin(y * 0.94) > 1 ? "seam" : "crag"
      }
      if (c.water !== undefined) return "sand"
      if (c.ground < 0.5) {
        const tile = walk(x, z)
        if (tile) return tile
      }
      const h = c.ground + stripe * 1.2 + random() * 1.3
      if (z < -35 && h > peak * 0.75) return "snow"
      if (z < -35 && h > peak * 0.53) return h > peak * 0.65 ? "chalk" : "crag"
      if (h > 5 || stripe < -1.45) return "heath"
      return stripe + random() > 1.48 ? "clover" : "turf"
    },
  },
}
