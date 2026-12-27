import type { Material, Palette } from "astra-canvas"
import { sat } from "../survey.ts"

export const palette: Palette = {}
export const blocks: Record<string, string> = {}

function tone(key: string, name: string, color: string, block: string, more: Partial<Material> = {}) {
  palette[key] = { name, color: "#" + color, texture: 0.12, ...more }
  blocks[key] = "minecraft:" + block
  return key
}

function row(id: string, name: string, rgb: string, java: string, style: Partial<Material> = {}) {
  const names = java.split(" ")
  return rgb.split(" ").map((color, i) => tone(id + i, name + (i + 1), color, names[i] ?? names.at(-1)!, style))
}

export function swatch(keys: string[], f: number) {
  return keys[Math.min(keys.length - 1, Math.floor(sat(f) * keys.length))]
}

// 洞壁的底色偏蓝紫，亮的年层逐渐转为青白。透明材料只用在已有背衬的地方。
export const layers = row(
  "layer",
  "冰芯",
  "08132c 0b1b3d 10244e 113163 153d77 164885 155997 146da6 1582b8 1b98c7 31add6 4ec5e2 77d9ef 9cecf9 c0f6ff e2fcff",
  "obsidian blue_terracotta blue_terracotta blue_concrete lapis_block lapis_block lapis_block cyan_concrete light_blue_concrete light_blue_concrete blue_ice blue_ice blue_ice packed_ice packed_ice snow_block",
  { pattern: "water", texture: 0.085 },
)
export const frost = row(
  "rime",
  "霜脊",
  "70adcd a4c9e9 c7e6fa d7f0ff ebf8ff f7fbff",
  "blue_ice blue_ice packed_ice packed_ice snow_block snow_block",
)
export const silt = row(
  "silt",
  "冰碛砾",
  "172337 233553 334966 496481 607e9b",
  "deepslate deepslate polished_basalt tuff andesite",
  { texture: 0.4 },
)
export const firn = row(
  "buckler",
  "风积雪纹",
  "295077 336597 4585b3 66a4ce 7dc9e6 a8dff1 d1eefa e6f7fe",
  "lapis_block cyan_concrete blue_ice blue_ice blue_ice packed_ice packed_ice snow_block",
  { pattern: "water" },
)
export const vein = tone("phosphor", "磷光冰脉", "aefffa", "sea_lantern", { glow: 0.83 })
export const halo = tone("foxfire", "蓝光冰脉", "68e6ff", "verdant_froglight", { glow: 0.58 })

export const shards = [
  row(
    "prism",
    "六棱冰晶",
    "095288 087caf 0dacc8 36d3dd 6edfdc 99fff3 c3fffa f5ffff",
    "cyan_concrete light_blue_concrete prismarine_bricks diamond_block diamond_block packed_ice sea_lantern sea_lantern",
    { pattern: "glass", glow: 0.19 },
  ),
  row(
    "iris",
    "紫水晶",
    "1f2263 35388c 5552b5 7371d1 9892ed b6b0ff e2d9ff fff3ff",
    "blue_concrete blue_concrete lapis_block amethyst_block amethyst_block blue_ice pearlescent_froglight pearlescent_froglight",
    { pattern: "glass", glow: 0.16 },
  ),
  row(
    "lance",
    "冰笋",
    "0d3262 134a87 1367b6 168acd 35afea 84dcff bdebff edffff",
    "lapis_block lapis_block light_blue_concrete light_blue_concrete blue_ice blue_ice packed_ice sea_lantern",
    { pattern: "glass", glow: 0.15 },
  ),
]
export const facets = [
  tone("facet", "碧水晶面", "1ef1e4", "cyan_stained_glass", { pattern: "glass", opacity: 0.53 }),
  tone("facetV", "紫水晶面", "a88bff", "purple_stained_glass", { pattern: "glass", opacity: 0.5 }),
  tone("facetB", "蓝水晶面", "67cfff", "light_blue_stained_glass", { pattern: "glass", opacity: 0.55 }),
]
export const glaze = tone("glaze", "镜冰", "4fa6dc", "light_blue_stained_glass", {
  pattern: "water",
  texture: 0.025,
  opacity: 0.2,
})
export const skim = tone("skim", "薄冰", "88ddf0", "glass", { pattern: "water", texture: 0.025, opacity: 0.1 })
export const echo = row(
  "echo",
  "冰底斑影",
  "081934 0a2a4b 103c63 0e5479 0e7196 138db0 4ac6d9 90f6fd",
  "blue_terracotta blue_concrete lapis_block cyan_concrete light_blue_concrete prismarine_bricks diamond_block sea_lantern",
  { pattern: "water", texture: 0.05 },
)
export const sunset = row(
  "sunset",
  "暖光倒影",
  "612c4d 933748 c54c44 de7041 f9ac60 ffe692",
  "red_terracotta red_terracotta orange_terracotta waxed_copper_block orange_concrete ochre_froglight",
  { pattern: "water", texture: 0.03, glow: 0.18 },
)

export const soil = row(
  "soil",
  "暖地",
  "283a35 3f663a 579238 7db245 9acf48",
  "mud moss_block moss_block moss_block grass_block",
  { pattern: "leaf", texture: 0.28 },
)
export const leaves = row(
  "blade",
  "叶脉",
  "13524e 19745d 2ca065 74bf52 b7d953",
  "dark_prismarine waxed_oxidized_copper moss_block azalea_leaves lime_concrete",
  { pattern: "leaf" },
)
export const petals = row(
  "petal",
  "暖瓣",
  "b22446 e52d46 ff483d ff6536 ff8739 ffae46 ffd670 ffeeaa",
  "red_terracotta red_concrete red_wool orange_concrete orange_wool yellow_concrete gold_block ochre_froglight",
  { glow: 0.28 },
)
export const flowers = row(
  "bud",
  "冰隙花",
  "fff7c8 ffb830 fe713b f6444b ff97b3 93cc61",
  "oxeye_daisy dandelion orange_tulip poppy pink_tulip fern",
  { shape: "flower", pattern: "leaf", glow: 0.11 },
)
tone("flame", "灯芯", "ffaf32", "shroomlight", { glow: 0.98 })
tone("cream", "暖瓷灯", "fff3ba", "ochre_froglight", { glow: 0.89 })
tone("fibre", "导热纤维", "ff7431", "waxed_copper_bulb[lit=true]", { glow: 0.59 })
tone("bronze", "红铜", "ad5835", "waxed_copper_block", { pattern: "metal" })
tone("brass", "黄铜", "f4b352", "gold_block", { pattern: "metal" })
tone("pearl", "搪瓷", "ffeacf", "smooth_quartz", { pattern: "tile" })
tone("gunmetal", "枪灰", "243045", "polished_deepslate", { pattern: "metal" })
tone("titanium", "钛", "728493", "polished_andesite", { pattern: "metal" })
tone("teak", "柚木", "ad7357", "spruce_planks", { pattern: "plank" })
tone("birch", "桦木", "dfa867", "stripped_oak_wood", { pattern: "plank" })
tone("rail", "铜架", "946246", "waxed_exposed_copper_bars", { shape: "fence", pattern: "metal" })
tone("dial", "光学传感器", "94fff1", "sea_lantern", { glow: 0.9 })
tone("night", "暗光探头", "25324e", "lodestone", { pattern: "metal" })
tone("lens", "石英镜", "fa7a2b", "orange_stained_glass", { pattern: "glass", opacity: 0.48 })
