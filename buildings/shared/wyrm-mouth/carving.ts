import { type Node, type Palette, type Point, type Sample } from "astra-canvas"

export const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, Math.round(n)))

export const carving: Palette = {
  verdigris: { name: "铜绿", color: "#45846b", java: "minecraft:prismarine" },
  slate: { name: "青黛", color: "#394b4d", java: "minecraft:deepslate_tiles" },
  moss: { name: "苔痕", color: "#607048", java: "minecraft:mossy_stone_bricks" },
  stone: { name: "青石", color: "#747872", java: "minecraft:andesite" },
  teal: { name: "苍鳞", color: "#259b98", java: "minecraft:waxed_oxidized_copper" },
  deep: { name: "幽碧", color: "#224540", java: "minecraft:dark_prismarine" },
  aqua: { name: "鳞光", color: "#8bdfe4", java: "minecraft:diamond_block" },
  bark: { name: "木纹", color: "#714938", java: "minecraft:oak_wood" },
  oak: { name: "木心", color: "#a97546", java: "minecraft:stripped_oak_wood" },
  trunk: { name: "枝骨", color: "#382119", java: "minecraft:dark_oak_wood" },
  mane: { name: "朱鬃", color: "#8e271d", java: "minecraft:red_terracotta" },
  amber: { name: "赤金", color: "#cb652c", java: "minecraft:waxed_cut_copper" },
  ivory: { name: "象牙", color: "#fff6de", java: "minecraft:bone_block" },
  gold: { name: "赤金尖", color: "#fdcf4f", java: "minecraft:gold_block" },
  black: { name: "墨色", color: "#110f1b", java: "minecraft:black_concrete" },
  pearl: { name: "明珠", color: "#d3fffa", glow: 0.65, java: "minecraft:sea_lantern" },
  sun: { name: "眼灯", color: "#ffe195", glow: 0.7, java: "minecraft:ochre_froglight" },
}
export const scaleTone = [
  { skin: "stone", edge: "slate", shine: "moss", hair: "verdigris", bone: "ivory" },
  { skin: "teal", edge: "deep", shine: "aqua", hair: "mane", bone: "gold" },
  { skin: "bark", edge: "trunk", shine: "oak", hair: "oak", bone: "ivory" },
]
// 用沿折线的距离收尖，短角也保持至少一格厚。
export function horn(id: string, points: Point[], radius: number, tone: number, type = 0): Node {
  const path = points.map(([x, y, z]) => [x + 0.5, y + 0.5, z + 0.5] as Point)
  let length = 0
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1],
      b = path[i]
    length += Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])
  }
  return {
    kind: "line",
    id,
    points: path,
    radius: Math.max(1.24, radius),
    fill: "taper",
    params: { radius, length, tone, type },
  }
}
export const taper = {
  name: "雕角与流须",
  preview: "ivory",
  apply({ params: p, distance, along }: Sample) {
    const t = along / p.length,
      material = scaleTone[p.tone]
    if (distance > Math.max(1.18, p.radius * (1 - t * 0.88))) return
    if (p.type === 1) return t > 0.9 ? "gold" : material.hair
    if (p.type === 2) return t > 0.82 ? "amber" : "gold"
    if (p.type === 3) return t > 0.8 ? material.bone : material.skin
    return t < 0.14 ? material.edge : t < 0.23 || t > 0.8 ? "gold" : material.bone
  },
}

// 沿脊线等距取点，按路程控制鳞甲和龙尾收分。
export function path(points: Point[], step: number) {
  const out: Point[] = []
  let gap = 0
  let last = points[0]
  for (let i = 1; i < points.length; i++) {
    const start = points[i - 2] ?? points[0],
      a = points[i - 1],
      b = points[i],
      end = points[i + 1] ?? b
    for (let n = 1; n <= 28; n++) {
      const t = n / 28
      const curve = (j: number) =>
        a[j] +
        0.5 *
          t *
          (b[j] -
            start[j] +
            t * (2 * start[j] - 5 * a[j] + 4 * b[j] - end[j] + t * (3 * (a[j] - b[j]) + end[j] - start[j])))
      const next: Point = [curve(0), curve(1), curve(2)]
      const dx = next[0] - last[0],
        dy = next[1] - last[1],
        dz = next[2] - last[2]
      const length = Math.hypot(dx, dy, dz)
      for (; gap < length; gap += step)
        out.push([
          last[0] + (dx * gap) / length,
          last[1] + (dy * gap) / length,
          last[2] + (dz * gap) / length,
        ])
      gap -= length
      last = next
    }
  }
  return out
}
export const girth = (r: number, t: number) => r * (0.85 - 0.71 * t ** 2)
export function scales({ params: p, local, part, distance: d, along }: Sample) {
  if (part.kind !== "line") return
  const at = Math.min(part.points.length - 1, Math.round(along / p.step))
  const t = at / (part.points.length - 1)
  const r = girth(p.r, t)
  if (d > r) return
  const m = scaleTone[p.tone]
  const h = (local[1] - part.points[at][1]) / r
  const wave = (along / p.r) * 3.6 + Math.sin(h * 9) * 0.17
  if (h < -0.52) return wave % 1 < 0.27 ? m.edge : "ivory"
  if (h > 0.77 && t < 0.86) return wave % 1 < 0.25 ? "gold" : m.hair
  if (d < r - 0.88) return m.skin
  if (Math.abs(wave - Math.round(wave)) < 0.08) return m.edge
  return Math.floor(h * 6 + wave) % 3 === 0 ? m.shine : m.skin
}
