import type { Fills, Material, Palette } from "astra-canvas"

const metal = (name: string, color: string): Material => ({ name, color, pattern: "metal", texture: 0.09 })

export const alloy: Palette = {
  ink: metal("墨线", "#0a0b10"),
  soot: metal("孔底", "#151419"),
  carbon: metal("积碳", "#242329"),
  graphite: metal("石墨", "#37363c"),
  iron: metal("铸铁", "#48484d"),
  oxide: metal("氧化膜", "#5e5d63"),
  pewter: metal("毛坯", "#76757a"),
  honed: metal("珩磨面", "#908e92"),
  satin: metal("拉丝面", "#aaa7aa"),
  nickel: metal("镀镍", "#c4c1c2"),
  silver: metal("银钢", "#dfdbdd"),
  chrome: metal("铬边", "#f4eef0"),
  flash: metal("高光", "#fffdfc"),
  beacon: { name: "油道灯", color: "#a6ffed", glow: 0.86, texture: 0 },
  emerald: { name: "绿蚀", color: "#066558", texture: 0 },
  mint: { name: "能流", color: "#17ebbf", glow: 0.62, texture: 0 },
  spark: { name: "弧焰", color: "#9cfff0", glow: 0.75, texture: 0 },
}
const shades = [
  "ink",
  "soot",
  "carbon",
  "graphite",
  "iron",
  "oxide",
  "pewter",
  "honed",
  "satin",
  "nickel",
  "silver",
  "chrome",
  "flash",
]
export const shade = (level: number) => shades[Math.max(0, Math.min(shades.length - 1, Math.round(level)))]

// 在真实曲面上按法线排出反光带和暗部。最外圈留一条暗线，
// 一道宽的上光与一条窄的反光把拉丝钢、铸铁和橡胶区分开。
export const gaussian = (t: number) => Math.exp(-t * t)
export function polished(a: number, b: number, bias = 0): string {
  const r = Math.sqrt(a * a + b * b) || 1
  const s = a / r
  if (Math.abs(s) > 0.987) return bias > 1 ? "iron" : "soot"
  const reflection =
    3.25 +
    3.2 * (1 - s * s) +
    6.5 * gaussian((s + 0.385) / 0.25) +
    4.1 * gaussian((s - 0.72) / 0.092) -
    3.3 * gaussian((s - 0.36) / 0.19) -
    1.6 * gaussian((s + 0.81) / 0.065)
  return shade(bias + reflection)
}

export const turning: Fills = {
  spindle: {
    name: "轴颈反光",
    preview: "silver",
    apply: ({ local: [, y, z], params: p }) => polished(z - (p.z ?? 0), y - (p.y ?? 0), p.bias ?? 0),
  },
  mantle: {
    name: "裙部反光",
    preview: "nickel",
    apply: ({ local: [x, y], params: p }) => polished(x - (p.x ?? 0), y - (p.y ?? 0), p.bias ?? 0),
  },
}
