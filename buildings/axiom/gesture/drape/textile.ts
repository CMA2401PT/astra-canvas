import type { Fill, Palette } from "astra-canvas"

export const textile: Palette = {
  abyss: { name: "袖里", color: "#050a10", texture: 0.02 },
  ink: { name: "缎黑", color: "#0a1117", texture: 0.03 },
  blueInk: { name: "蓝墨", color: "#111920", texture: 0.03 },
  night: { name: "墨青", color: "#1a242c", texture: 0.04 },
  charcoal: { name: "炭灰", color: "#2b353e", texture: 0.03 },
  steel: { name: "青钢", color: "#454e57", texture: 0.03 },
  lead: { name: "铅灰", color: "#697079", texture: 0.03 },
  pewter: { name: "锡灰", color: "#91959d", texture: 0.03 },
  ash: { name: "银灰", color: "#b7b6bc", texture: 0.03 },
  silver: { name: "素银", color: "#dcdadc", texture: 0.025 },
  frost: { name: "霜白", color: "#f7f4f0", texture: 0.02, glow: 0.065 },
  mint: { name: "碧玉", color: "#4af5ce", texture: 0, glow: 0.78 },
}

const preview = ["ink", "blueInk", "night", "charcoal", "steel", "lead", "pewter", "ash", "silver"]

// 两根斜向经纬线交织成不同密度的网点。各片的经纬都以腕心对齐。
function weave(level: number): Fill {
  return {
    name: "斜纹网点·" + level,
    preview: preview[level],
    apply({ local: [x, , z], params, part, distance }) {
      // 薄褶只保留离布面最近的一圈格子，弯折处略留重叠。
      if (part.kind === "face" && distance > 0.572) return
      const u = Math.floor(x),
        v = Math.floor(z)
      const p = ((u + v + 3003) % 6) - 3,
        q = ((u - v + 3003) % 6) - 3
      const d = p * p + q * q
      // 袖口附近的银光渐次沉到袖底，避开悬空的汽缸。
      const bias = Math.min(0, x + 80) * 0.22 - Math.min(29, Math.max(0, x - 28) * 0.5)
      const fade = params.trailing ? Math.min(1, Math.max(0, (z - 82 + bias) / 144)) : 0
      const tone = Math.max(0, Math.round(level * (1 - fade)))
      switch (tone) {
        case 0:
          return d === 0 ? "night" : "ink"
        case 1:
          return d === 0 ? "steel" : d === 2 ? "night" : "ink"
        case 2:
          return d === 0 ? "pewter" : d === 2 ? "charcoal" : "blueInk"
        case 3:
          return d === 0 ? "silver" : d === 2 ? "steel" : "night"
        case 4:
          return d === 0 ? "ash" : d === 2 ? "pewter" : d === 4 ? "steel" : "blueInk"
        case 5:
          return d <= 2 ? "silver" : d === 4 ? "lead" : d === 8 ? "steel" : "ink"
        case 6:
          return d <= 2 ? "frost" : d === 4 ? "ash" : d === 8 ? "lead" : "charcoal"
        case 7:
          return d <= 2 ? "frost" : d <= 8 ? "ash" : "steel"
        default:
          return d <= 4 ? "frost" : d <= 8 ? "silver" : "pewter"
      }
    },
  }
}

export const screen = Object.fromEntries(preview.map((_, i) => ["tone" + i, weave(i)]))
