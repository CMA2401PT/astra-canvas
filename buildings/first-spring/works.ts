import type { Material, Part, Point, Sampling, Transform } from "astra-canvas"

// 白釉外壳、石墨骨架与黄铜扣件贯穿所有室外设备。
type Entry = [string, string, string, Partial<Material>?]
export const finishes: Record<string, Entry> = {
  silk: ["珠釉", "fff8df", "smooth_quartz"],
  chalk: ["冷白瓷", "e8f1f4", "white_concrete"],
  bone: ["哑光搪瓷", "dacfb8", "smooth_sandstone"],
  steel: ["镀铝钢", "9eb1bd", "iron_block"],
  blueSteel: ["钛蓝钢", "627792", "polished_andesite"],
  dark: ["玄武玻璃钢", "314055", "deepslate_tiles"],
  carbon: ["碳纤维", "171f35", "gray_concrete"],
  onyx: ["消光板", "111728", "black_concrete"],
  amber: ["金色陶瓷", "f9c45f", "gold_block"],
  gilt: ["钛金", "d29945", "yellow_terracotta"],
  brass: ["黄铜", "af6741", "waxed_copper_block"],
  pipe: ["去程铜管", "f56921", "orange_concrete", { glow: 0.27 }],
  lightPipe: ["热流", "ff902a", "ochre_froglight", { glow: 0.51 }],
  fire: ["管底反光", "c7391b", "red_terracotta"],
  stripe: ["警示漆", "f44b2c", "red_concrete"],
  red: ["方位灯", "ff352c", "redstone_block", { glow: 0.8 }],
  cream: ["暖色灯带", "fff398", "pearlescent_froglight", { glow: 0.72 }],
  noon: ["白炽灯", "fffbd8", "sea_lantern", { glow: 0.85 }],
  teal: ["陶青", "2b9394", "waxed_oxidized_copper"],
  cyan: ["冰蓝光带", "56ffff", "sea_lantern", { glow: 0.75 }],
  aqua: ["天青玻璃", "79dfe6", "light_blue_stained_glass", { opacity: 0.46, pattern: "glass" }],
  glass: ["温室玻璃", "c1f3f7", "glass", { opacity: 0.22, pattern: "glass" }],
  screen: ["反射玻璃", "2c566e", "cyan_stained_glass", { opacity: 0.79, pattern: "glass" }],
  wood: ["落叶松板", "b17041", "spruce_planks", { pattern: "plank", texture: 0.33 }],
  plank: ["榉木步道", "dfa869", "oak_planks", { pattern: "plank", texture: 0.3 }],
  birch: ["冻原桦木", "eed19d", "birch_planks", { pattern: "plank", texture: 0.29 }],
  trim: ["古铜", "744135", "dark_oak_planks"],
  fence: ["青铜栏杆", "714b36", "oak_fence", { shape: "fence" }],
  wire: ["拉丝栏杆", "8b9ca7", "iron_bars", { shape: "fence" }],
  goldRail: ["铜栏杆", "dea951", "oak_fence", { shape: "fence" }],
  snow: ["覆雪", "edf5ff", "snow_block", { texture: 0.1 }],
  whiteCap: ["浅雪", "f5fcff", "snow[layers=4]", { shape: "slab" }],
  fern: ["细叶藤", "3c7934", "oak_leaves", { pattern: "leaf" }],
  leaf: ["嫩叶", "88af34", "azalea_leaves", { pattern: "leaf" }],
  sod: ["细草地", "78a13f", "moss_block", { pattern: "leaf" }],
  rose: ["蔷薇", "ef5689", "cherry_leaves", { pattern: "leaf" }],
  pink: ["晚樱", "ffabc2", "pink_wool", { pattern: "leaf" }],
  petals: ["芍药", "ff755f", "poppy", { shape: "flower" }],
  daisies: ["雏菊", "fff1b8", "oxeye_daisy", { shape: "flower" }],
  poppy: ["冰岛虞美人", "ffb916", "dandelion", { shape: "flower" }],
  basalt: ["礁石", "585965", "basalt", { texture: 0.5 }],
  stone: ["青岩", "87878e", "andesite", { texture: 0.48 }],
  water: ["暖池", "51dccb", "water", { opacity: 0.78, pattern: "water" }],
  bed: ["翠玉", "38b5ab", "prismarine_bricks", { pattern: "tile" }],
}
export function range(...ids: string[]) {
  return Object.fromEntries(
    ids.map((id) => {
      const [name, color, , details] = finishes[id]
      return [id, { name, color: "#" + color, pattern: "metal", texture: 0.2, ...details } as Material]
    }),
  )
}

export class Detail {
  list: Part[] = []
  box(id: string, fill: string, center: Point, size: Point, transform?: Transform) {
    this.list.push({ id, kind: "box", fill, center, size, transform })
  }
  rect(id: string, fill: string, x: number, y: number, z: number, u: number, v: number, w: number) {
    this.box(id, fill, [(x + u) / 2, (y + v) / 2, (z + w) / 2], [u - x, v - y, w - z])
  }
  post(
    id: string,
    fill: string,
    x: number,
    y: number,
    z: number,
    radius: number,
    height: number,
    topRadius?: number,
    transform?: Transform,
  ) {
    this.list.push({
      id,
      kind: "cylinder",
      center: [x, y + height / 2, z],
      radius,
      height,
      topRadius,
      fill,
      transform,
    })
  }
  tube(id: string, fill: string, points: Point[], radius = 0, sampling: Sampling = "center", smooth = false) {
    this.list.push({ id, kind: "line", points, fill, radius, sampling, smooth })
  }
  sphere(id: string, fill: string, center: Point, radii: Point, transform?: Transform) {
    this.list.push({ id, kind: "ellipsoid", center, radii, fill, transform })
  }
  circle(id: string, fill: string, center: Point, radius: number, tube: number, transform?: Transform) {
    this.list.push({ id, kind: "ring", center, radius, tube, fill, transform })
  }
  add(id: string, details: Detail, transform?: Transform, name?: string) {
    this.list.push({ id, kind: "group", children: details.list, transform, name })
  }
}

// 普通 group 不引入独立命名空间。让所有构件的地址携带所属总成。
export function assembly(id: string, parts: Part[], transform?: Transform, name?: string): Part {
  const scoped = parts.map((p) =>
    p.kind === "group" ? assembly(id + "-" + p.id, p.children, p.transform, p.name) : { ...p, id: id + "-" + p.id },
  )
  return { id, kind: "group", name, children: scoped, transform }
}
