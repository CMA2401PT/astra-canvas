import type { BuildContext, Building, MeshForm, Options, Palette, Point, Profile } from "astra-canvas"

export const stone: Palette = {
  pearl: { name: "晨曦石", color: "#f3e5ca", pattern: "tile", texture: 0.12 },
  alabaster: { name: "雪花石", color: "#fff3e0" },
  shadow: { name: "石阴", color: "#a4adba", pattern: "brick", texture: 0.1 },
  ink: { name: "星夜黑曜石", color: "#27273f", pattern: "tile", texture: 0.15 },
  slate: { name: "青黛岩", color: "#47516b", pattern: "brick", texture: 0.12 },
  lapis: { name: "夜海", color: "#172741" },
  azure: { name: "孔雀蓝釉", color: "#175472", pattern: "tile" },
  jade: { name: "青铜", color: "#399888", pattern: "metal" },
  pine: { name: "孔雀石", color: "#145159", pattern: "metal" },
  copper: { name: "赤铜", color: "#cb744c", pattern: "metal" },
  bronze: { name: "褐铜", color: "#804138", pattern: "metal" },
  brass: { name: "黄铜", color: "#c48942", pattern: "metal" },
  gold: { name: "鎏金", color: "#ffc85b", pattern: "metal" },
  sun: { name: "日芒", color: "#fff2ab", glow: 0.95 },
  moon: { name: "霜光", color: "#bcffff", glow: 0.9 },
  sea: { name: "星池", color: "#178ac3", pattern: "water", opacity: 0.83 },
  foam: { name: "溅玉", color: "#6de1f7", pattern: "water", opacity: 0.8 },
  glass: { name: "海蓝琉璃", color: "#31b7d1", pattern: "glass", opacity: 0.75 },
  garnet: { name: "石榴琉璃", color: "#d25245", pattern: "glass", opacity: 0.8 },
  basalt: { name: "玄武岩", color: "#354352", texture: 0.26 },
  cliff: { name: "青灰岩", color: "#637581", texture: 0.24 },
  granite: { name: "霜花岗岩", color: "#99a8ac", texture: 0.32 },
  moss: { name: "深岩苔", color: "#386359", texture: 0.31 },
  meadow: { name: "苔草", color: "#759461", texture: 0.38 },
  lake: { name: "星镜湖", color: "#16648b", pattern: "water", texture: 0.055, opacity: 0.82 },
  shoal: { name: "翡翠浅滩", color: "#278e98", pattern: "water", texture: 0.1, opacity: 0.8 },
}

const daylight = { ashlar: "pearl", bevel: "shadow", tile: "jade", shade: "pine", lamp: "moon" }
const starlight = { ashlar: "ink", bevel: "slate", tile: "copper", shade: "bronze", lamp: "sun" }
export const finish = (night: number) => night ? starlight : daylight

// 量过变换后的足印，再把最低面贴到台面。负 Y 的悬炉改用顶面，原点仍沿用构件的轴心。
export function mount(
  ctx: BuildContext, id: string, asset: Building, at: Point, params: Record<string, number>,
  options: { seed?: number; rotate?: number; scale?: Point; hanging?: boolean } = {},
) {
  const { seed, rotate, scale, hanging } = options
  const opts: Options = { params, seed, transform: { rotate, scale } }
  const box = ctx.measure(asset, opts)
  const [x, y, z] = at
  const translate: Point = [x, y - (hanging ? box.max : box.min)[1], z]
  return ctx.place(id, asset, { params, seed, transform: { rotate, scale, translate } })
}

// 将闭合的径高剖面绕 Y 轴车一周。剖面逆时针，首尾在环的内侧，可做回折、挑檐与空心灯杯。
export function revolve(profile: Profile, sides = 32): MeshForm {
  const points: Point[] = [], triangles: MeshForm["triangles"] = []
  const n = profile.length
  for (let i = 0; i < sides; i++) {
    const theta = 2 * Math.PI * i / sides
    for (let j = 0; j < n; j++) {
      const [r, y] = profile[j]
      points.push([Math.sin(theta) * r, y, Math.cos(theta) * r])
      const a = i * n, b = ((i + 1) % sides) * n, k = (j + 1) % n
      triangles.push([a + j, b + j, a + k], [a + k, b + j, b + k])
    }
  }
  return { kind: "face", solid: true, points, triangles }
}
