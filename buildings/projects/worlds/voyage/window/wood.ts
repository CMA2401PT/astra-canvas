import type { Fill, Group, Material, Part, Point } from "astra-canvas"

function wood(name: string, color: string): Material {
  return { name, color, pattern: "plank", texture: 0.4 }
}
function copper(name: string, color: string, glow = 0): Material {
  return { name, color, pattern: "metal", texture: 0.28, glow }
}
function cloth(name: string, color: string): Material {
  return { name, color, pattern: "grain", texture: 0.38 }
}

export const palette = {
  pitch: wood("焦油木", "#35232b"),
  oak: wood("山胡桃", "#69392a"),
  cedar: wood("雪谷杉", "#9e5735"),
  elm: wood("细榆", "#b87246"),
  honey: wood("暖枫", "#de975b"),
  edge: wood("向阳的窗沿", "#f7c786"),
  beam: wood("旧木桁", "#4a2b26"),
  joint: copper("乌铜铆钉", "#493033"),
  bronze: copper("旧青铜", "#8a4524"),
  brass: copper("锤纹黄铜", "#d1813b"),
  gilt: copper("金边", "#ffc46a", 0.23),
  bloom: copper("风铃铜绿", "#50a7a0"),
  marine: copper("深水铜锈", "#27494b"),
  shade: copper("脊瓦暗纹", "#21414b"),
  patina: copper("海蓝脊瓦", "#437478"),
  ice: copper("檐瓦天光", "#79aeaa"),
  sail: cloth("阳帆的金绢", "#f7c86b"),
  silk: cloth("白金绢", "#ffebbc"),
  seam: cloth("帆骨下的褶皱", "#d78b3a"),
  rope: cloth("苎麻缆", "#af784a"),
  coal: cloth("陶炉脚", "#383541"),
  lapis: cloth("藏蓝封面", "#2e516a"),
  pine: cloth("落雪松针", "#28604f"),
  buds: cloth("铅绿嫩枝", "#65995a"),
  leaf: cloth("受光松梢", "#a3bd65"),
  clay: cloth("陶盆", "#9d4331"),
  wool: cloth("苏木帘影", "#741828"),
  rouge: cloth("茜红布", "#b62530"),
  scarlet: cloth("绒边", "#ed4a34"),
  vanilla: cloth("旧羊毛毯", "#f8d79f"),
  linen: cloth("棉麻茶巾", "#d8a472"),
  glaze: { name: "白瓷杯", color: "#fff0ce", pattern: "grain", texture: 0.12 },
  cobalt: { name: "青瓷杯", color: "#71c4c4", pattern: "grain", texture: 0.12 },
  tea: { name: "茶汤", color: "#71301c" },
  sill: { ...wood("向阳窗沿", "#d1854a"), shape: "slab" },
  giltWire: { ...copper("细铜线", "#eeb254", 0.25), shape: "fence" },
  tassel: { ...cloth("红线穗", "#d43620"), shape: "fence" },
  amber: { name: "壁炉余炭", color: "#f7842e", glow: 0.8 },
  ochre: { name: "廊灯", color: "#ffb746", glow: 0.82 },
  candle: { name: "船灯", color: "#fff0a8", glow: 1 },
  warmGlass: { name: "火光玻璃", color: "#ffab43", opacity: 0.82, glow: 0.74 },
  seed: { name: "掌中日", color: "#ffb020", glow: 1 },
  blue: { name: "窗外蓝星", color: "#33abff", glow: 1 },
  sirius: { name: "蓝星的芯", color: "#d5faff", glow: 1 },
  sun: { name: "窗外日轮", color: "#fff5cd", glow: 1 },
} satisfies Record<string, Material>

type Finish = keyof typeof palette

// 小于一格的金工沿用连续几何。只在擦到格子的形体中，挑出足以表现刻线的格心。
// 普通的接触采样会让薄釉、茶水和杯身同时抢占整只杯子。
function metalwork(finish: Finish): Fill {
  return {
    name: "细件 · " + palette[finish].name, preview: finish,
    apply({ local, distance, part }) {
      if (part.kind === "box") {
        if (part.size.every((w, i) => Math.abs(local[i] - part.center[i]) <= w / 2)) return finish
      } else if (part.kind === "line") {
        const fineWire = finish === "giltWire" || finish === "tassel"
        if (distance <= Math.max(fineWire ? 0.19 : 0, part.radius ?? 0)) return finish
      } else if (part.kind === "cylinder") {
        const dy = local[1] - part.center[1]
        const r = part.radius + (dy / part.height + 0.5) * ((part.topRadius ?? part.radius) - part.radius)
        if (Math.abs(dy) <= part.height / 2 && Math.hypot(local[0] - part.center[0], local[2] - part.center[2]) <= r) return finish
      } else if (part.kind === "ellipsoid") {
        if (part.radii.reduce((r, size, i) => r + ((local[i] - part.center[i]) / size) ** 2, 0) <= 1) return finish
      }
    },
  }
}
export const fine = Object.fromEntries(
  (Object.keys(palette) as Finish[]).map(k => ["fine-" + k, metalwork(k)]),
)
export const curve = (n: number, at: (t: number) => Point): Point[] =>
  Array.from({ length: n + 1 }, (_, i) => at(i / n))
export const tau = 2 * Math.PI

// box 指两端都占用的整数格，其他函数使用连续坐标。组名同时隔开局部 ID。
export class Timber {
  readonly parts: Part[] = []
  readonly prefix: string
  constructor(prefix = "") {
    this.prefix = prefix
  }
  add(part: Part) {
    const detail =
      (part.kind === "line" && part.radius && part.radius < 0.45) ||
      (part.kind === "box" && Math.min(...part.size) < 1) ||
      (part.kind === "cylinder" && (part.height < 1 || part.radius < 0.5)) ||
      (part.kind === "ellipsoid" && Math.min(...part.radii) < 0.5)
    const id = this.prefix + part.id
    if (detail && part.fill) this.parts.push({ ...part, id, fill: "fine-" + part.fill, sampling: "touch" })
    else this.parts.push({ ...part, id })
  }
  branch(id: string, name: string) {
    const child = new Timber(this.prefix + id + "-")
    const group: Group = { kind: "group", id, name, children: child.parts }
    this.add(group)
    return child
  }
  box(id: string, fill: Finish, [x, y, z]: Point, [u, v, w]: Point = [x, y, z]) {
    this.block(id, fill, [(x + u + 1) / 2, (y + v + 1) / 2, (z + w + 1) / 2],
      [Math.abs(u - x) + 1, Math.abs(v - y) + 1, Math.abs(w - z) + 1])
  }
  block(id: string, fill: Finish, center: Point, size: Point) {
    this.add({ id, fill, kind: "box", center, size })
  }
  // 零半径线穿过的格子全部保留，细于半格的装饰另按格心采样。
  line(id: string, fill: Finish, points: Point[], radius = 0) {
    this.add({ id, fill, kind: "line", radius, points })
  }
  disk(id: string, fill: Finish, center: Point, radius: number, height: number, topRadius = radius) {
    this.add({ id, fill, kind: "cylinder", center, radius, height, topRadius })
  }
  orb(id: string, fill: Finish, center: Point, radii: Point) {
    this.add({ id, fill, kind: "ellipsoid", center, radii })
  }
}
