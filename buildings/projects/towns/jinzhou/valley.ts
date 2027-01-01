import {
  lake,
  mountain,
  plain,
  river,
  strataFill,
  terrain,
  type Fills,
  type Palette,
  type Point2,
} from "astra-canvas"
import { swatch } from "@/shared/lib/joinery.ts"
import { decor } from "./decor.ts"

export const BASE_Y = -10

export const jinzhouPalette: Palette = {
  riverJade: swatch("云津碧水", "#2f9d99", 0.1, "water", 0, { opacity: 0.8, java: "minecraft:water" }),
  riverTeal: swatch("中流青碧", "#1d7988", 0.11, "water", 0, { opacity: 0.86, java: "minecraft:water" }),
  riverDeep: swatch("深泓石青", "#164e6c", 0.12, "water", 0, { opacity: 0.92, java: "minecraft:water" }),
  riverFoam: swatch("碎波浮玉", "#d7f6f2", 0.1, "water", 0, { opacity: 0.88, java: "minecraft:white_stained_glass" }),
}

export const jinzhouFills: Fills = {
  ...decor,
  shanshui: strataFill({
    name: "水墨峰峦与青碧河道",
    preview: "grass",
    meadow: ["grass", "moss"],
    alpine: "rock",
    alpineY: 22,
    soil: "soil",
    soilDepth: 2,
    strata: ["rock", "slate", "graphite"],
    bed: "sand",
    water: ["riverJade", "riverTeal", "riverDeep", "riverFoam"],
    plinth: {
      baseY: BASE_Y,
      material: "graphite",
      trimMaterial: "brass",
    },
  }),
  base: {
    name: "须弥石座、白石栏板",
    preview: "slate",
    apply({ local, params: { x0, x1, z0, z1, top, entry }, random }) {
      const [x, y, z] = local.map(Math.floor)
      const edge = Math.min(x - x0, x1 - x, z - z0, z1 - z)
      const t = x === x0 || x === x1 ? z : x
      if (y > top) {
        if (edge || (z === z1 && Math.abs(x - entry) <= 10)) return
        if (t % 6 === 0) return y === top + 3 ? "step" : "limestone"
        if (y <= top + 2) return y === top + 1 ? "rail" : "step"
        return
      }
      if (y === top)
        return edge < 2
          ? "limestone"
          : edge === 2
            ? "graphite"
            : x % 11 === 0 || z % 11 === 0
              ? "marble"
              : "silver"
      if (y === top - 1 || y === 2) return "limestone"
      if (y === top - 2 || y === 3) return "graphite"
      if (t % 9 === 0 && !edge) return "granite"
      return random() < 0.18 ? "rock" : "slate"
    },
  },
  stairs: {
    name: "螭陛",
    preview: "limestone",
    apply({ local: [u, v, w], params: { top } }) {
      const x = Math.abs(Math.floor(u)),
        h = top - 1 - Math.floor(w),
        y = Math.floor(v)
      if (x >= 9) return y <= h + 2 ? "limestone" : undefined
      if (y > h) return
      if (y === h) return x === 7 || x === 8 ? "slate" : x === 5 ? "limestone" : "marble"
      return "slate"
    },
  },
  avenue: {
    name: "青石御路",
    preview: "marble",
    apply({ road, random }) {
      const a = Math.abs(road?.offset ?? 0)
      if (a > 7) return "limestone"
      if (a > 6) return "graphite"
      if (a < 0.6) return "tile"
      return random() < 0.2 ? "silver" : "marble"
    },
  },
  arch: {
    name: "三曲石桥",
    preview: "marble",
    apply({ local }) {
      const [x, y, z] = local.map(Math.floor)
      const a = Math.abs(z),
        edge = Math.abs(x)
      const top = Math.max(0, 6 - Math.floor(a / 4))
      if (y === top) return edge >= 6 ? "limestone" : Math.abs(x) === 4 ? "silver" : "marble"
      if (y > top) {
        if (edge > 5 && a % 4 === 0 && y <= top + 3) return y === top + 3 ? "step" : "limestone"
        return edge > 5 && y === top + 1 ? "rail" : undefined
      }
      if (a < 18 && y < Math.round(4 - 9 * (a / 18) ** 2)) return
      return edge === 6 && y === top - 1 ? "graphite" : "slate"
    },
  },
  lights: {
    name: "宫灯",
    preview: "lantern",
    apply({ local }) {
      const [x, y, z] = local.map(Math.floor),
        corner = x && z
      if (y === 0) return "slate"
      if (y <= 4) return !x && !z ? "ebony" : undefined
      if (y === 5 || y === 9) return "brass"
      return corner ? "clay" : "lantern"
    },
  },
  flower: {
    name: "水上芙蕖",
    preview: "blossom",
    apply({ local: [x, y, z], random }) {
      const r = Math.hypot(x, z),
        a = Math.atan2(z, x)
      if (y < 1) return r < 6 && Math.cos(a) < 0.94 ? (random() > 0.3 ? "moss" : "leaf") : undefined
      if (r < 1 && y < 3) return "gold"
      if (r < 2.8 + Math.cos(a * 5 + y) && y < 4 - r * 0.35) return y > 2 ? "blush" : "blossom"
    },
  },
}

export function jinzhouTerrain(turn: number) {
  const ridge = (points: Point2[], height: number) =>
    mountain(
      points.map(([x, z]) => [x * turn, z]),
      { height, y: 1 },
    )
  return terrain(
    "island",
    [
      plain(
        [
          [-223, -65],
          [-221, -143],
          [-166, -203],
          [-53, -222],
          [92, -214],
          [162, -199],
          [215, -116],
          [220, -5],
          [207, 77],
          [223, 139],
          [184, 190],
          [65, 203],
          [-37, 199],
          [-170, 190],
          [-215, 155],
          [-227, 65],
          [-210, 8],
        ],
        { y: 1 },
      ),
      ridge(
        [
          [-204, -131],
          [-151, -196],
          [-11, -221],
          [119, -196],
          [64, -180],
          [-110, -176],
          [-161, -125],
        ],
        31,
      ),
      ridge(
        [
          [-202, -121],
          [-167, -188],
          [-86, -206],
          [-108, -142],
          [-148, -122],
        ],
        31,
      ),
      ridge(
        [
          [156, -166],
          [213, -107],
          [216, -13],
          [183, -21],
          [160, -67],
        ],
        30,
      ),
      river(
        [
          [-240, 115],
          [-156, 119],
          [-76, 111],
          [0, 118],
          [63, 119],
          [136, 112],
          [239, 134],
        ],
        { width: 34, y: -2, depth: 5 },
      ),
      lake(
        [
          [-219, 105],
          [-184, 90],
          [-146, 106],
          [-142, 145],
          [-201, 160],
        ],
        { y: -2, depth: 5 },
      ),
      lake(
        [
          [115, 111],
          [167, 92],
          [212, 103],
          [225, 141],
          [186, 164],
          [127, 141],
        ],
        { y: -2, depth: 5 },
      ),
    ],
    { base: BASE_Y, fill: "shanshui", name: "水墨峰峦、深泓运河与城洲底座" },
  )
}
