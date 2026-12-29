import { defineBuilding, type Fills, type Part, type Palette } from "astra-canvas"
import { colors, box, limit } from "../../../lib/harbor-style.ts"

const shades = ["bayIvory", "bayFrost", "bayLinen", "bayTea", "bayZinc", "bayJade"]
const mirrors = [
  ["bayMarine", "bayBlue", "bayMist"],
  ["bayBlue", "bayMist", "baySky"],
  ["bayLead", "bayPool", "bayTurq"],
  ["bayMarine", "bayBlue", "bayPool"],
]
const palette: Palette = {
  ...colors(
    "bayIvory",
    "bayLinen",
    "bayTea",
    "bayFrost",
    "bayZinc",
    "bayLead",
    "bayMarine",
    "bayBlue",
    "bayMist",
    "baySky",
    "bayPool",
    "bayTurq",
    "bayJade",
    "bayAmber",
    "bayCoral",
  ),
  bayRose: { name: "绛铜", color: "#7e4d45", texture: 0.12, pattern: "metal" },
}
const fills: Fills = {
  facade: {
    name: "挂板与深窗",
    preview: "bayMist",
    apply({ local: [x, y, z], part, params, random }) {
      if (part.kind !== "box") return
      const dx = part.size[0] / 2 - Math.abs(x),
        dz = part.size[2] / 2 - Math.abs(z)
      const inset = Math.min(dx, dz),
        h = Math.floor(y - part.center[1] + part.size[1] / 2)
      const q = Math.floor((dx < dz ? z : x) + Math.max(part.size[0], part.size[2]) * 0.5)
      const corner = Math.max(dx, dz) < 1.1
      const slab = h % params.pitch === 0 || h === part.size[1] - 1
      const rib = corner || q % params.module === 0
      if (inset < 1) {
        if (slab || (params.style === 1 && rib)) return shades[params.tone]
        if (params.style === 2 && (corner || (h > 4 && q % 6 === 0)))
          return params.tone === 3 ? "bayRose" : "bayJade"
        if (params.style === 0 && h % params.pitch === 1 && !rib) return "bayZinc"
        return
      }
      if (h === part.size[1] - 2) return "bayZinc"
      if (inset >= 2) return
      if (slab || rib) return "bayLead"
      if (random() < 0.035) return "bayAmber"
      const band = 0.45 * Math.sin(q * 0.83 + params.tint) + 0.35 * Math.cos(h * 0.12) + 0.2 * random()
      return mirrors[params.tint][band < -0.35 ? 0 : band > 0.54 ? 2 : 1]
    },
  },
}
// 层数、开间、材料都可以单独指定。负值让实例种子挑选配色与立面型式。
export default defineBuilding({
  name: "帆影办公楼",
  seed: 13,
  palette,
  fills,
  params: { width: 24, depth: 22, floors: 18, pitch: 4, tone: -1, style: -1, setbacks: 1 },
  build({ params: p, random }) {
    const w = limit(p.width, 14, 52),
      d = limit(p.depth, 14, 52),
      floors = limit(p.floors, 3, 36),
      pitch = limit(p.pitch, 3, 6)
    const tone = p.tone < 0 ? Math.floor(random(1) * shades.length) : limit(p.tone, 0, shades.length - 1)
    const style = p.style < 0 ? Math.floor(random(2) * 3) : limit(p.style, 0, 2)
    const tint = Math.floor(random(3) * mirrors.length)
    const facade = { tone, style, tint, pitch, module: random(4) < 0.48 ? 4 : 5 }
    const h = floors * pitch + 1
    const setback = floors > 7 ? limit(p.setbacks, 0, Math.min(2, Math.floor((Math.min(w, d) - 10) / 4))) : 0
    const parts: Part[] = []
    let base = 0
    for (let i = 0; i <= setback; i++) {
      const top = i === setback ? h : (floors - (setback - i) * 3) * pitch + 1
      parts.push(box("tier-" + i, [0, (base + top) / 2, 0], [w - 4 * i, top - base, d - 4 * i], "facade", facade))
      base = top
    }
    const capW = w - 4 * setback,
      capD = d - 4 * setback
    parts.push(
      box("penthouse", [0, h + 1.5, 0], [capW - 6, 3, capD - 6], random(6) > 0.45 ? "bayTurq" : "bayZinc"),
      box("canopy", [0, h + 3.5, 0], [capW - 4, 1, capD - 4], shades[tone]),
      box("hvac", [-1, h + 4.5, 0], [4, 1, 3], "silver"),
    )
    if (floors >= 16)
      parts.push(
        box("radio", [2.5, h + 7, 1.5], [1, 6, 1], "bayFrost"),
        box("beacon", [2.5, h + 10.5, 1.5], [1, 1, 1], "bayCoral"),
      )
    return parts
  },
})
