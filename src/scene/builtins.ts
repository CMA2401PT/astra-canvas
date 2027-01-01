import { localBounds } from "../geometry/bounds.ts"
import { clamp01 } from "../geometry/math.ts"
import { fbm2, noise2 } from "../geometry/noise.ts"
import type { Fill, Fills, Palette, Sample } from "./types.ts"

// 材质名只标记视觉意图。作品可合并自己的颜色和规则，底层无需认识游戏方块 ID。
export const palette: Palette = {
  porcelain: { name: "白瓷", color: "#f8f5ea", texture: 0.05 },
  marble: { name: "云石", color: "#d4d9db", texture: 0.14 },
  silver: { pattern: "metal", name: "银灰", color: "#9faab4", texture: 0.13 },
  slate: { name: "蓝板岩", color: "#516073", texture: 0.23 },
  graphite: { name: "石墨", color: "#303a49", texture: 0.16 },
  basalt: { name: "玄武岩", color: "#1b2435", texture: 0.24 },
  step: { name: "薄石阶", color: "#e7e2d5", texture: 0.14, shape: "slab" },
  rail: { name: "铁护栏", color: "#98a4ab", shape: "fence" },
  light: { name: "暖白灯", color: "#fff6cd", glow: 0.72 },
  gold: { name: "日光金", color: "#ffd27a", glow: 0.2, texture: 0.08 },
  brass: { pattern: "metal", name: "黄铜", color: "#c68339", texture: 0.23 },
  orange: { name: "橙漆", color: "#ff982e" },
  blush: { name: "杏粉", color: "#ffc2a6", texture: 0.11 },
  copper: { pattern: "metal", name: "玫瑰铜", color: "#ec8362", texture: 0.28 },
  clay: { name: "赤陶", color: "#bf583b", texture: 0.34 },
  bronze: { name: "深红铜", color: "#873f34", texture: 0.22 },
  patina: { name: "青铜绿", color: "#328687", texture: 0.25 },
  glass: { pattern: "glass", name: "冰蓝玻璃", color: "#83dfef", opacity: 0.38 },
  water: { pattern: "water", name: "水镜", color: "#36aaba", texture: 0.19, opacity: 0.79 },
  soil: { name: "壤土", color: "#846147", texture: 0.72 },
  rock: { name: "山岩", color: "#84827e", texture: 0.6 },
  wood: { pattern: "plank", name: "栗木", color: "#674537", texture: 0.48 },
  grass: { name: "青草地", color: "#92ad4b", texture: 0.56 },
  moss: { name: "苔藓", color: "#577e3a", texture: 0.59 },
  pine: { pattern: "leaf", name: "松针", color: "#285545", texture: 0.51 },
  leaf: { pattern: "leaf", name: "嫩叶", color: "#b3cb56", texture: 0.55 },
  blossom: { pattern: "leaf", name: "樱粉花簇", color: "#f49aaf", texture: 0.35 },
  daisy: { name: "雏菊", color: "#fff3cf", shape: "flower" },
  poppy: { name: "虞美人", color: "#ff5265", shape: "flower" },
  bluebell: { name: "风铃草", color: "#80b8ff", shape: "flower" },
  brick: { name: "红砖", color: "#b9654c", pattern: "brick", texture: 0.8 },
  claret: { name: "酒红砖", color: "#7a3842", pattern: "brick" },
  clinker: { name: "煤灰砖", color: "#44434c", pattern: "brick" },
  adobe: { name: "陶土砖", color: "#d99465", pattern: "brick" },
  limestone: { name: "石灰岩", color: "#e3d7b8", texture: 0.36 },
  granite: { name: "粉灰花岗岩", color: "#b99e91", texture: 0.73 },
  sandstone: { name: "黄砂岩", color: "#dbbd88", texture: 0.4 },
  tile: { name: "青白瓷砖", color: "#bfd8d2", pattern: "tile" },
  lapis: { name: "青金石砖", color: "#29588a", pattern: "tile" },
  celadon: { name: "青瓷瓦", color: "#549082", pattern: "tile" },
  asphalt: { name: "路面沥青", color: "#3c4149", texture: 0.69 },
  birch: { name: "浅桦木", color: "#ebd7a4", pattern: "plank" },
  cedar: { name: "赤杉木", color: "#ad6247", pattern: "plank" },
  oak: { name: "橡木", color: "#bc8e52", pattern: "plank" },
  ebony: { name: "乌木", color: "#453337", pattern: "plank" },
  deck: { name: "栈道板", color: "#b28761", pattern: "plank", shape: "slab" },
  baluster: { name: "木栅", color: "#80533c", shape: "fence", pattern: "plank" },
  lattice: { name: "黑铁格栅", color: "#263546", shape: "fence", pattern: "metal" },
  steel: { name: "冷轧钢", color: "#627d90", pattern: "metal" },
  titanium: { name: "钛白板", color: "#dce8f0", pattern: "metal" },
  curtain: { name: "幕墙玻璃", color: "#376388", pattern: "glass", opacity: 0.86 },
  amber: { name: "茶色玻璃", color: "#bc7e50", pattern: "glass", opacity: 0.66 },
  jade: { name: "玉色玻璃", color: "#52b3a2", pattern: "glass", opacity: 0.54 },
  indigo: { name: "靛蓝玻璃", color: "#384c83", pattern: "glass", opacity: 0.7 },
  neon: { name: "冰蓝灯", color: "#8deeee", glow: 0.63 },
  lantern: { name: "琥珀灯", color: "#ffad4e", glow: 0.68 },
  snow: { name: "新雪", color: "#f1f7ff", texture: 0.12 },
  ice: { name: "薄冰", color: "#acd4ef", opacity: 0.77, pattern: "glass" },
  sand: { name: "河沙", color: "#edd39d", texture: 0.63 },
  lagoon: { name: "潟湖", color: "#37b3b4", pattern: "water" },
  ocean: { name: "深海", color: "#205b88", pattern: "water" },
  spruce: { name: "云杉", color: "#215442", pattern: "leaf" },
  fern: { name: "蕨绿", color: "#46944b", pattern: "leaf" },
  maple: { name: "枫红", color: "#dc5736", pattern: "leaf" },
  ginkgo: { name: "银杏金", color: "#f5bb39", pattern: "leaf" },
  iris: { name: "鸢尾", color: "#8d63d2", shape: "flower" },
  dandelion: { name: "蒲公英", color: "#ffd33a", shape: "flower" },
  tulip: { name: "郁金香", color: "#ff83a2", shape: "flower" },
}

// 本地包围盒的跨度。面取顶点的 X、Z 范围，便于道路绘制等宽边线。
function span(s: Sample, axis: 0 | 1 | 2) {
  const p = s.part
  if (p.kind === "point") return 2 * (p.radius ?? 0.5)
  const [lo, hi] = localBounds(p)
  const size = hi[axis] - lo[axis]
  if (p.kind === "face") return size || p.thickness || 1
  if (p.kind === "line") return size || 1
  return size
}

// 整数高度既用于体素着色，也用于放置树根，避免先造地再逐格扫描树位。
export function terrainHeight(u: number, w: number, height: number, relief = 1) {
  const ridge =
    0.45 +
    0.17 * Math.sin(u * 7 + w * 2) +
    0.16 * Math.cos(w * 13 - u * 3) +
    0.11 * Math.cos(u * 16 + w * 20) +
    0.035 * Math.sin(u * 32 - w * 43)
  const falloff = Math.sin(Math.PI * clamp01(u)) ** 0.8 * Math.sin(Math.PI * clamp01(w)) ** 0.65
  return 1 + Math.floor(Math.max(0, height - 1) * clamp01(ridge * falloff * relief))
}

export interface StrataFillOptions {
  name?: string
  preview?: string
  /** 表草与伴生苔色材质名，默认 ["grass", "moss"] */
  meadow?: readonly [string, string]
  /** 高山矮草与积雪材质名 */
  alpine?: string
  snow?: string
  /** 高山过渡与雪线标高（未设置则不铺雪） */
  alpineY?: number
  snowY?: number
  /** 表土材质及深度（默认 "soil", 2 格） */
  soil?: string
  soilDepth?: number
  /** 岩层褶皱序列：从上层岩体、沉积夹层到深部基岩，默认 ["rock", "slate", "basalt"] */
  strata?: readonly [string, string, string]
  /** 河湖床滩材质，默认 "sand" */
  bed?: string
  /** 水体浅滩、中深、深潭与波光材质，默认 ["water", "lagoon", "ocean", "porcelain"] */
  water?: readonly [string, string, string, string?]
  /** 沙盘底座收口：低于 baseY + 1 铺底座色，再上一层铺金属或装饰嵌线 */
  plinth?: {
    baseY: number
    material?: string
    trimMaterial?: string
  }
  /** 自定义覆盖回调（如 inlaid 步道、码头护岸），返回材质名则优先采用，返回 null 表示强制留空("air") */
  overlay?: (s: Sample, column: NonNullable<Sample["terrain"]>, depth: number) => string | null | undefined
}

/**
 * 为 terrain() 构建具有真实地质剖面、深浅渐变水系与沙盘底座切边的声明式填充。
 * 让任何地形作品无需手写百行着色代码，即可获得厚实饱满的岩土分层与清澈水深。
 */
export function strataFill(options: StrataFillOptions = {}): Fill {
  const {
    name = "地质剖面与深浅水系",
    preview = options.meadow?.[0] ?? "grass",
    meadow = ["grass", "moss"],
    alpine = "rock",
    snow = "snow",
    alpineY,
    snowY,
    soil = "soil",
    soilDepth = 2,
    strata = ["rock", "slate", "basalt"],
    bed = "sand",
    water = ["water", "lagoon", "ocean"],
    plinth,
    overlay,
  } = options

  return {
    name,
    preview,
    apply(s) {
      const {
        local: [x, y, z],
        terrain: c,
        random,
      } = s
      if (!c) return soil
      const depth = c.ground - y
      if (overlay) {
        const hit = overlay(s, c, depth)
        if (hit === null) return
        if (hit !== undefined) return hit
      }
      if (c.water !== undefined) {
        if (depth <= 0) {
          const waterDepth = c.water - c.ground
          const wave = noise2(x * 1.4 + z * 0.5, z * 1.6 - x * 0.4, 5, s.seed)
          if (water[3] && y >= c.water - 1 && wave > 0.82 && random(7) < 0.28) return water[3]
          return waterDepth < 2.2 ? water[0] : waterDepth < 4.5 ? water[1] : water[2]
        }
        if (depth <= 1.2) return bed
      }
      if (plinth) {
        if (y < plinth.baseY + 1) return plinth.material ?? "graphite"
        if (y < plinth.baseY + 2 && c.ground > plinth.baseY + 3.5 && plinth.trimMaterial) return plinth.trimMaterial
      }
      const fold = fbm2(x, z, { scale: 26, octaves: 3, seed: s.seed + 19 }) * 4 - 2
      if (depth <= 1) {
        if (c.water !== undefined) return bed
        const h = c.ground + fold * 0.8 + (random(3) - 0.5) * 1.4
        if (snowY !== undefined && h >= snowY) return snow
        if (alpineY !== undefined && h >= alpineY) return h >= (alpineY + (snowY ?? alpineY + 12)) / 2 ? strata[0] : alpine
        const patch = fbm2(x, z, { scale: 18, octaves: 2, seed: s.seed + 41 })
        return patch + random(1) * 0.35 > 0.52 ? meadow[0] : meadow[1]
      }
      if (depth <= soilDepth + 1 && (alpineY === undefined || c.ground < alpineY + 2)) {
        return soil
      }
      const band = Math.sin(y * 0.75 + fold * 1.4 + x * 0.08 - z * 0.06)
      if (y < (plinth ? plinth.baseY + 4 : -4)) return band > 0.45 ? strata[1] : strata[2]
      return band > 0.35 ? strata[0] : band > -0.45 ? strata[1] : strata[2]
    },
  }
}

export const fills: Fills = {
  flowerbed: {
    name: "繁花花圃",
    preview: "grass",
    params: { density: 0.56, hedge: 0.15 },
    apply(s) {
      const [u, v, w] = s.uvw
      const h = v * span(s, 1)
      const r = s.random()
      if (h < 1) return r < 0.68 ? "grass" : "moss"
      if (h >= 2) return
      if (r < s.params.hedge) return s.random(2) < 0.5 ? "leaf" : "moss"
      if (s.random(1) >= s.params.density) return
      const band = Math.sin(u * 16 + w * 11) + 0.55 * Math.cos(w * 26) + s.random(3) * 0.5
      return band < -0.25 ? "poppy" : band > 0.85 ? "bluebell" : "daisy"
    },
  },
  tree: {
    name: "乔木",
    preview: "moss",
    params: { crown: 0.62, blossom: 0 },
    apply(s) {
      const [u, v, w] = s.uvw
      const x = 2 * u - 1,
        z = 2 * w - 1
      const radial = Math.hypot(x, z)
      const depth = Math.max(0.15, Math.min(0.92, s.params.crown))
      if (
        v < 1 - depth * 0.35 &&
        (radial < 0.13 || (Math.abs(x) * span(s, 0) <= 1.000001 && Math.abs(z) * span(s, 2) <= 1.000001))
      )
        return "wood"
      const dy = ((v - 1) * 2) / depth + 1
      const lobes = 0.12 * Math.sin(x * 7 + z * 3) * Math.cos(z * 6 - dy)
      const r = radial ** 2 + dy ** 2 + lobes
      if (r > 0.82 + 0.3 * s.random(2)) return
      if (s.random() < s.params.blossom) return s.random(3) < 0.28 ? "blush" : "blossom"
      const light = s.random(1) + dy * 0.55
      return light > 0.96 ? "leaf" : light > 0.55 ? "grass" : light > 0.1 ? "moss" : "pine"
    },
  },
  road: {
    name: "双向车道",
    preview: "graphite",
    params: { dash: 8, rails: 1 },
    apply(s) {
      if (s.part.kind === "road" && s.road) {
        const { offset, depth } = s.road
        if (depth > 1) return "slate"
        const inset = s.part.width / 2 - Math.abs(offset)
        if (s.part.width >= 5 && inset < 1) return "silver"
        const period = Math.max(2, s.params.dash)
        if (s.part.width >= 4 && Math.abs(offset - 1e-8) <= 0.5 && s.along % period < period / 2)
          return "porcelain"
        return "asphalt"
      }
      // 以局部 X 为横向，Z 为道路方向。给厚度 2，第二层即留给护栏。
      const [u, v, w] = s.uvw
      const width = span(s, 0)
      const x = (u - 0.5) * width,
        z = w * span(s, 2)
      const inset = width / 2 - Math.abs(x)
      if (v * span(s, 1) >= 1) return inset < 1 && s.params.rails ? "rail" : undefined
      if (inset < 1) return "silver"
      if (inset < 2) return "orange"
      const period = Math.max(2, Math.round(s.params.dash))
      // 偶数宽时中线落在格边。统一选右侧一列，避免 UV 反算的微小舍入差吞掉虚线。
      if (Math.floor(x + 0.5 - 1e-8) === 0 && z % period < period / 2) return "porcelain"
      const t = (x > 0 ? z : span(s, 2) - z) % 24
      const lane = Math.abs(Math.abs(x) - Math.floor(width / 4) - 0.5)
      if (width >= 15 && ((t < 3 && Math.floor(t) === Math.round(lane)) || (t < 6 && lane < 0.51))) {
        return "porcelain"
      }
      return s.random() < 0.85 ? "graphite" : "basalt"
    },
  },
  landscape: {
    name: "实体山水",
    preview: "grass",
    params: { soilDepth: 2 },
    apply({ part, local: [, y], params, random, terrain: c }) {
      if (part.kind !== "terrain") return "grass"
      if (!c) return "soil"
      const depth = c.ground - y
      if (c.water != null && depth <= 0) return "water"
      if (depth <= 1) {
        if (c.water != null) return "sand"
        return random() < 0.83 ? "grass" : "moss"
      }
      return depth <= params.soilDepth + 1 ? "soil" : "rock"
    },
  },
  terrain: {
    name: "覆草丘陵",
    preview: "moss",
    params: { relief: 1, soilDepth: 2 },
    apply(s) {
      const [u, v, w] = s.uvw
      const h = span(s, 1)
      const d = terrainHeight(u, w, h, s.params.relief) - 1 - Math.floor(v * h)
      if (d < 0) return
      if (d === 0) return s.random() < 0.7 ? "grass" : "moss"
      return d <= s.params.soilDepth ? "soil" : s.random() < 0.85 ? "rock" : "slate"
    },
  },
  masonry: {
    name: "错缝石墙",
    preview: "slate",
    params: { width: 4, height: 2 },
    apply({ local: [x, y, z], params }) {
      const row = Math.floor(y / Math.max(1, params.height))
      const col = Math.floor((x + z) / Math.max(1, params.width) + 0.5 * row)
      return Math.sin(col * 17 + row * 43) > 0.65 ? "graphite" : "slate"
    },
  },
}
