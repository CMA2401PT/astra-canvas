import {
  lake,
  mountain,
  plain,
  ridge,
  river,
  strataFill,
  terrain,
  type Fills,
  type Palette,
} from "astra-canvas"
import { swatch } from "@/shared/lib/joinery.ts"

export const BASE_Y = -10

export const coastPalette: Palette = {
  turf: swatch("海岬草甸", "#6f9c54", 0.34, "leaf", 0, { java: "minecraft:moss_block" }),
  heath: swatch("海风灌丛", "#4d784e", 0.38, "leaf", 0, { java: "minecraft:green_terracotta" }),
  subsoil: swatch("海滨砂壤", "#9b8468", 0.32, "grain", 0, { java: "minecraft:packed_mud" }),
  sandBed: swatch("潮间细沙", "#d9c69e", 0.3, "grain", 0, { java: "minecraft:sandstone" }),
  shale: swatch("海蚀页岩", "#495362", 0.32, "grain", 0, { java: "minecraft:tuff" }),
  sandstone: swatch("海岸砂岩", "#b6a388", 0.28, "brick", 0, { java: "minecraft:smooth_sandstone" }),
  shallows: swatch("翡翠浅湾", "#4bc8c4", 0.11, "water", 0, { opacity: 0.78, java: "minecraft:water" }),
  bayWater: swatch("港内碧水", "#1f8fa8", 0.11, "water", 0, { opacity: 0.85, java: "minecraft:water" }),
  deepSea: swatch("外海深蓝", "#13587d", 0.12, "water", 0, { opacity: 0.92, java: "minecraft:water" }),
  foam: swatch("拍岸浪花", "#dff9f6", 0.1, "water", 0, { opacity: 0.9, java: "minecraft:white_stained_glass" }),
  leaves: swatch("摊上青蔬", "#80ad49", 0.28, "leaf", 0, { java: "minecraft:melon" }),
}

function inUrbanTerrace(x: number, z: number, edge: number): boolean {
  if (Math.abs(x) > edge - 6) return false
  if (z >= -98 && z <= -38) return true
  if (z > -38 && z <= 19) return true
  if (z > 19 && z <= 78 && x <= 13) return true
  if (z > 19 && z <= 68 && x >= 33) return true
  return false
}

export const coastFills: Fills = {
  coastStrata: strataFill({
    name: "海岬阶地、砌石驳岸与多格潮汐",
    preview: "bayWater",
    meadow: ["turf", "heath"],
    alpine: "rock",
    alpineY: 36,
    soil: "subsoil",
    soilDepth: 2,
    strata: ["sandstone", "slate", "shale"],
    bed: "sandBed",
    water: ["shallows", "bayWater", "deepSea", "foam"],
    plinth: {
      baseY: BASE_Y,
      material: "graphite",
      trimMaterial: "brass",
    },
    overlay({ local, params, random }, col) {
      const [x, y, z] = local.map(Math.floor)
      const edge = params.edge ?? 124
      if (col.water === undefined && inUrbanTerrace(x, z, edge)) {
        const top = Math.floor(col.ground)
        if (y === top) {
          const nearCanal = x >= 11 && x <= 35 && z >= 17 && z <= 79
          const nearStepEdge =
            Math.abs(z + 38) <= 1 || Math.abs(z - 19) <= 1 || Math.abs(z - 77) <= 1 || Math.abs(z - 67) <= 1
          if (nearCanal || nearStepEdge) return "limestone"
          return x % 9 === 0 || z % 9 === 0 ? "silver" : random() < 0.16 ? "porcelain" : "marble"
        }
        if (
          y >= -3 &&
          y < top &&
          (Math.abs(x - 13) <= 1 || Math.abs(x - 33) <= 1 || z >= 66 || Math.abs(z - 19) <= 1 || Math.abs(z + 38) <= 1)
        ) {
          if (y === top - 1) return "graphite"
          if (y <= -1 && random() < 0.25) return "moss"
          return (x + y + z) % 5 === 0 ? "rock" : "slate"
        }
      }
      return undefined
    },
  }),
}

export function coastTerrain(edge: number) {
  const outerX = edge + 18
  return terrain(
    "coastline",
    [
      plain(
        [
          [-outerX, -128],
          [outerX, -128],
          [outerX, 118],
          [-outerX, 118],
        ],
        { y: 0 },
      ),
      // 北侧起伏海岬群峰与鞍部，避免生硬平顶墙
      ridge(
        [
          [-outerX + 12, -96],
          [-84, -114],
          [-18, -104],
          [68, -114],
          [outerX - 12, -94],
        ],
        { height: 22, width: 48, y: 10 },
      ),
      mountain(
        [
          [-outerX, -126],
          [-72, -126],
          [-56, -98],
          [-104, -84],
          [-edge - 2, -18],
          [-outerX, 46],
        ],
        { height: 32, y: 6 },
      ),
      mountain(
        [
          [-38, -126],
          [46, -126],
          [36, -98],
          [-26, -96],
        ],
        { height: 26, y: 10 },
      ),
      mountain(
        [
          [64, -126],
          [outerX, -126],
          [outerX, 38],
          [edge + 2, -14],
          [94, -86],
          [52, -98],
        ],
        { height: 29, y: 6 },
      ),
      // 上城台地 (y = 12)
      plain(
        [
          [-edge + 2, -99],
          [edge - 2, -99],
          [edge - 2, -38],
          [-edge + 2, -38],
        ],
        { y: 12 },
      ),
      // 中城商埠台地 (y = 6)
      plain(
        [
          [-edge + 2, -38],
          [edge - 2, -38],
          [edge - 2, 19],
          [-edge + 2, 19],
        ],
        { y: 6 },
      ),
      // 下城西岸与东岸码头台地 (y = 0)
      plain(
        [
          [-edge + 2, 19],
          [13, 19],
          [13, 78],
          [-edge + 2, 78],
        ],
        { y: 0 },
      ),
      plain(
        [
          [33, 19],
          [edge - 2, 19],
          [edge - 2, 68],
          [33, 68],
        ],
        { y: 0 },
      ),
      // 中央内港运河 (x = 13..33, 水面 y = -2, 深 5 格)
      river(
        [
          [23, 21],
          [23, 52],
          [24, 86],
        ],
        { width: 20, y: -2, depth: 5 },
      ),
      // 外港新月海湾 (水面 y = -2, 深 6 格)
      lake(
        [
          [-outerX - 2, 79],
          [-42, 78],
          [14, 78],
          [34, 69],
          [outerX + 2, 69],
          [outerX + 2, 120],
          [-outerX - 2, 120],
        ],
        { y: -2, depth: 6 },
      ),
    ],
    {
      base: BASE_Y,
      name: "海岬山脊、三叠石埠与潮汐港湾",
      fill: "coastStrata",
      params: { edge },
    },
  )
}
