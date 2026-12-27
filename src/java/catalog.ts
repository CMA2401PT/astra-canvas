import { shortBlockId, srgbToLinear } from "./color.ts"
import { BLOCK_LABELS } from "./labels.ts"
import type { JavaPack, JavaBlock } from "./models.ts"

export type JavaItem = JavaBlock & { name: string; shape: string }

function labelOf(id: string): string {
  if (Object.hasOwn(BLOCK_LABELS, id)) return BLOCK_LABELS[id]
  const words = id.split("_")
  const woodProduct =
    /^(spruce|birch|jungle|acacia|mangrove|cherry)_(stairs|slab|door|trapdoor|button|pressure_plate|fence|shelf|sign|hanging_sign|wall_sign|wall_hanging_sign)/.test(
      id,
    )
  const parts: string[] = []
  for (let i = 0; i < words.length; ) {
    let end = words.length
    while (end > i + 1 && !Object.hasOwn(BLOCK_LABELS, words.slice(i, end).join("_"))) end--
    const key = words.slice(i, end).join("_")
    if (!Object.hasOwn(BLOCK_LABELS, key)) return id
    parts.push(BLOCK_LABELS[key] + (!i && woodProduct ? "木" : ""))
    i = end
  }
  return parts.join("").replace("木木", "木")
}

function shapeOf(id: string, kind: number): string {
  if (id.endsWith("_fence")) return "fence"
  if (id.endsWith("_pane") || id.endsWith("_bars")) return "pane"
  if (id.endsWith("_wall")) return "wall"
  if (id.endsWith("_slab")) return "slab"
  if (id.endsWith("_stairs")) return "stairs"
  if (id.endsWith("_door") || id.endsWith("_trapdoor") || id.endsWith("_fence_gate")) return "door"
  if (id.endsWith("_leaves")) return "leaves"
  if (id.endsWith("glass")) return "glass"
  if (/^(water|lava|bubble_column)$/.test(id)) return "fluid"
  if (/(torch|lantern|glowstone|shroomlight|lamp|candle|_bulb|froglight|end_rod)$/.test(id)) return "light"
  if (
    id.startsWith("potted_") ||
    /(poppy|dandelion|sapling|daisy|tulip|lilac|orchid|rose|rose_bush|peony|flower|pink_petals|grass|azalea|fern|allium|bluet|valley|eyeblossom|wildflowers|mushroom|bush|dripleaf|vines|roots|fungus|propagule|shrub|sprouts|sugar_cane|cactus|lily_pad|bamboo|leaf_litter|seagrass)$/.test(
      id,
    )
  )
    return "flower"
  return kind === 1 || kind === 3 ? "cube" : "other"
}

export function catalog(pack: JavaPack): JavaItem[] {
  return pack.blocks.map((b) => {
    const id = shortBlockId(b.id)
    return { ...b, name: labelOf(id), shape: shapeOf(id, pack.models.headers[b.model * 4]) }
  })
}

// OKLab 色彩空间更贴近人眼对明度与色差的感知。
function toOklab(hex: string): [number, number, number] {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) throw Error("颜色需为 #rrggbb")
  const [r, g, b] = [1, 3, 5].map((i) => srgbToLinear(parseInt(hex.slice(i, i + 2), 16) / 255))
  const l = Math.cbrt(0.41222147 * r + 0.53633254 * g + 0.05144599 * b),
    m = Math.cbrt(0.2119035 * r + 0.68069955 * g + 0.10739696 * b),
    s = Math.cbrt(0.08830246 * r + 0.28171884 * g + 0.6299787 * b)
  return [
    0.21045426 * l + 0.79361779 * m - 0.00407205 * s,
    1.9779985 * l - 2.42859221 * m + 0.45059371 * s,
    0.02590404 * l + 0.78277177 * m - 0.80867577 * s,
  ]
}

const aliases: Record<string, string> = {
  cube: "方块 实心块 立方体",
  slab: "半砖 半块 半方块 台阶",
  stairs: "楼梯 阶梯",
  glass: "玻璃 透明",
  leaves: "树叶 叶子 绿植 植被",
  fence: "栏杆 围栏 栅栏 护栏",
  pane: "隔断",
  wall: "矮墙 围墙 石墙",
  flower: "花草 植物 绿植 植被",
  light: "灯具 照明 光源",
  fluid: "流体 液体",
  door: "门",
}
const technical = /command_block$|^test_|^structure_|^jigsaw$|^infested_|^suspicious_|spawner$|^piston_head$/

export function searchBlocks(
  items: JavaItem[],
  opts: { query?: string; shape?: string; color?: string; preferShape?: string } = {},
): JavaItem[] {
  const q = shortBlockId(opts.query?.trim().toLowerCase() ?? "")
  const query = q.split(/\s+/)
  const target = opts.color ? toOklab(opts.color) : null
  const scored: { item: JavaItem; rank: number }[] = []
  for (const item of items) {
    if (opts.shape && item.shape !== opts.shape) continue
    const id = shortBlockId(item.id)
    let relevance = technical.test(id) ? 2 : 0
    if (q) {
      const simple = item.name.replace("色染色", "色")
      const terms = [id, item.name, simple, simple.replaceAll("色", ""), item.shape, aliases[item.shape]]
      if (item.shape === "slab") terms.push(simple.replace("台阶", "半砖"))
      if (item.shape === "fence") terms.push(simple.replace("栅栏", "栏杆"), simple.replace("栅栏", "围栏"))
      if (id.endsWith("_bars")) terms.push("护栏 围栏 栅栏")
      const text = terms.join(" ")
      if (!query.every((t) => text.includes(t))) continue
      if (q === id || q === item.name) relevance = -10
      else if (terms.includes(q)) relevance = -5
    }
    const dist = target ? toOklab(item.color).reduce((d, k, i) => d + (target[i] - k) ** 2, 0) : 0
    // 视觉护栏在 Java 中既可能是木栅栏，也可能是细铁栏杆。
    const preferred = item.shape === opts.preferShape || (opts.preferShape === "fence" && id.endsWith("_bars"))
    const rank = dist + relevance + (opts.preferShape && !preferred ? 4 : 0)
    scored.push({ item, rank })
  }
  return scored.sort((a, b) => a.rank - b.rank || a.item.id.localeCompare(b.item.id)).map((v) => v.item)
}
