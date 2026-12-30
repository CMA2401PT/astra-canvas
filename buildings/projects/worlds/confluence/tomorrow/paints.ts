import type { Material, Palette } from "astra-canvas"

type Pigment = [string, string, Partial<Material>?]
const clay = { pattern: "tile", texture: 0.13 } as const
const metal = { pattern: "metal", texture: 0.16 } as const
const timber = { pattern: "plank", texture: 0.26 } as const
const foliage = { pattern: "leaf", texture: 0.31 } as const
const mineral = { pattern: "grain", texture: 0.39 } as const

const samples: Record<string, Pigment> = {
  ivory: ["杏瓷", "fff1d5", clay],
  white: ["珍珠白釉", "fffdf6", clay],
  shell: ["贝壳粉", "ecdac9", clay],
  frost: ["月白", "e0e8fa", clay],
  shade: ["台底青灰", "a5a9b8", clay],
  stone: ["浅灰石灰岩", "cac8c4", mineral],
  rim: ["砂金线脚", "dfac69", metal],
  gold: ["亮金叶脉", "ffbf55", { ...metal, glow: 0.13 }],
  brass: ["熟铜", "ba733a", metal],
  copper: ["紫铜", "915139", metal],
  dusk: ["暮紫", "5a5179", metal],
  iris: ["蓝琉璃", "526390", metal],
  night: ["靛青釉", "253258", metal],
  seam: ["柱间隙", "17203b", metal],
  sea: ["孔雀釉", "318985", metal],
  mint: ["青碧", "70cbbe", metal],
  clear: ["透光玻璃", "c5eff3", { pattern: "glass", opacity: 0.19 }],
  glass: ["海蓝玻璃", "57b1c9", { pattern: "glass", opacity: 0.46 }],
  aqua: ["绿松石玻璃", "7bded1", { pattern: "glass", opacity: 0.36 }],
  peach: ["玫瑰窗", "ffc9a0", { pattern: "glass", opacity: 0.36 }],
  lamp: ["晨光", "fff2b1", { glow: 0.82 }],
  honey: ["琥珀灯", "ffce62", { glow: 0.84 }],
  ember: ["夕照", "ff8b29", { glow: 0.67 }],
  flame: ["灯芯", "fffbe2", { glow: 1 }],
  ice: ["月光", "c6fff5", { glow: 0.79 }],
  beam: ["细木", "864f33", timber],
  walnut: ["胡桃", "633737", timber],
  ochre: ["橡木", "bd763d", timber],
  maple: ["枫木", "e6ae69", timber],
  silk: ["书页", "f9d99b", timber],
  foil: ["书签", "dd7f40", timber],
  leather: ["皮面", "9d4133", timber],
  pages: ["手抄本", "b57744", timber],
  tile: ["铺面", "ead5b1", clay],
  inlay: ["赤陶", "d39371", clay],
  post: ["扶栏", "f4deb3", { shape: "fence" }],
  cane: ["金细杆", "d18c46", { shape: "fence" }],
  stool: ["长椅坐面", "bc7433", { shape: "slab" }],
  bark: ["树干", "593c39", mineral],
  limb: ["枝节", "93634b", mineral],
  shadow: ["浓荫", "244c3e", foliage],
  pine: ["柏枝", "366343", foliage],
  leaf: ["夏叶", "5e8f37", foliage],
  newLeaf: ["嫩叶", "a3c53d", foliage],
  fern: ["垂叶", "7caa30", foliage],
  blush: ["桃花", "ffafcb", foliage],
  dawn: ["朝樱", "ffd3e2", foliage],
  mauve: ["花影", "be76a4", foliage],
  violet: ["紫藤", "b78dde", foliage],
  lilac: ["淡丁香", "dac1f3", foliage],
  plum: ["垂紫", "9367aa", foliage],
  daisy: ["雏菊", "fff8cb", { ...foliage, shape: "flower" }],
  aster: ["紫菀", "d785fe", { ...foliage, shape: "flower" }],
  tulip: ["红郁金香", "fb4667", { ...foliage, shape: "flower" }],
  sun: ["金盏", "ffca32", { ...foliage, shape: "flower" }],
  mussel: ["潮湿暗礁", "3a434f", mineral],
  cliff: ["岩脊", "818591", mineral],
  rock: ["片岩", "5c6370", mineral],
  limestone: ["灰白岩", "b5b2ae", mineral],
  beach: ["浅滩石", "e6d4b3", mineral],
  moss: ["青苔", "548252", foliage],
  grass: ["草甸", "77a34e", foliage],
  meadow: ["晴坡", "96bb57", foliage],
  shallow: ["浅潭", "62d9d0", { pattern: "water", texture: 0.18 }],
  pool: ["湖心", "238ba3", { pattern: "water", texture: 0.18 }],
  mist: ["飞白", "e7ffff", { pattern: "water", texture: 0.16, opacity: 0.87 }],
  falls: ["流泉", "98ddd9", { pattern: "water", texture: 0.16, opacity: 0.78 }],
  rapids: ["泉影", "5cc5c7", { pattern: "water", texture: 0.16, opacity: 0.87 }],
}

export function paint(...lists: string[]): Palette {
  const result: Palette = {}
  for (const id of lists.join(" ").trim().split(/\s+/)) {
    const [name, rgb, style] = samples[id]
    result[id] = { name, color: "#" + rgb, ...style }
  }
  return result
}

export const ceramic = "ivory white shell frost shade stone rim gold brass copper"
export const indigo = "dusk iris night seam sea mint"
export const lights = "lamp honey ember flame ice"
export const library = "beam walnut ochre maple silk foil leather pages tile inlay post cane stool"
export const garden =
  "shadow pine leaf newLeaf fern blush dawn mauve violet lilac plum daisy aster tulip sun moss grass meadow"
